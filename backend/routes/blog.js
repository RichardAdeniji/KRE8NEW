const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { randomUUID } = require('crypto');
const multer = require('multer');
const path = require('path');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const { uploadToR2 } = require('../services/storage');

const router = express.Router();
const prisma = new PrismaClient();

const CATEGORIES = [
  'Creator Tips',
  'Hiring',
  'Portfolios',
  'Money',
  'Community',
  'Tools',
];

const coverUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  },
});

function slugify(text) {
  return (
    String(text || '')
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || `post-${Date.now()}`
  );
}

function estimateReadTime(body) {
  const words = String(body || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}

function serialize(post) {
  if (!post) return null;
  const publishedAt = post.publishedAt || post.published_at;
  const createdAt = post.createdAt || post.created_at;
  return {
    id: post.id,
    title: post.title,
    excerpt: post.excerpt || '',
    body: post.body || '',
    category: post.category,
    author: post.author,
    date: (publishedAt || createdAt)
      ? new Date(publishedAt || createdAt).toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '',
    readTime: post.readTime || post.read_time || estimateReadTime(post.body),
    cover: post.cover || null,
    url: post.slug ? `/blog/${post.slug}` : undefined,
    slug: post.slug,
    featured: !!post.featured,
    status: post.status,
    createdAt: createdAt,
    updatedAt: post.updatedAt || post.updated_at,
    publishedAt: publishedAt,
    authorId: post.authorId || post.author_id,
  };
}

function requireStaff(req, res, next) {
  return authenticateToken(req, res, () => isAdmin(req, res, next));
}

function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return next();
  const jwt = require('jsonwebtoken');
  const secret = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';
  jwt.verify(token, secret, (err, user) => {
    if (!err) req.user = user;
    next();
  });
}

function isStaffPayload(user) {
  if (!user) return false;
  return user.role === 'admin' || ['admin', 'super_admin'].includes(user.userType);
}

// POST /api/blog/upload-cover — staff only, local image → R2
router.post(
  '/upload-cover',
  requireStaff,
  (req, res, next) => {
    coverUpload.single('cover')(req, res, (err) => {
      if (err) {
        const msg =
          err.code === 'LIMIT_FILE_SIZE'
            ? 'Image must be under 5MB'
            : err.message || 'Upload failed';
        return res.status(400).json({ success: false, message: msg });
      }
      next();
    });
  },
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No image file provided' });
      }

      const ext =
        path.extname(req.file.originalname || '').toLowerCase() ||
        (req.file.mimetype === 'image/png'
          ? '.png'
          : req.file.mimetype === 'image/webp'
            ? '.webp'
            : req.file.mimetype === 'image/gif'
              ? '.gif'
              : '.jpg');

      const key = `blog-covers/${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
      const publicUrl = await uploadToR2(req.file.buffer, key, req.file.mimetype);

      res.json({ success: true, url: publicUrl });
    } catch (error) {
      console.error('Blog cover upload error:', error);
      res.status(500).json({ success: false, message: 'Failed to upload cover image' });
    }
  }
);

// GET /api/blog/posts
router.get('/posts', optionalAuth, async (req, res) => {
  try {
    const staff = isStaffPayload(req.user);
    const statusQ = (req.query.status || '').toLowerCase();
    const all = req.query.all === '1' || req.query.all === 'true';

    let rows;
    if (staff && all) {
      rows = await prisma.$queryRaw`
        SELECT * FROM blog_posts
        ORDER BY featured DESC, "publishedAt" DESC NULLS LAST, "createdAt" DESC
      `;
    } else if (staff && (statusQ === 'draft' || statusQ === 'published')) {
      rows = await prisma.$queryRaw`
        SELECT * FROM blog_posts
        WHERE status = ${statusQ}
        ORDER BY featured DESC, "publishedAt" DESC NULLS LAST, "createdAt" DESC
      `;
    } else {
      rows = await prisma.$queryRaw`
        SELECT * FROM blog_posts
        WHERE status = 'published'
        ORDER BY featured DESC, "publishedAt" DESC NULLS LAST, "createdAt" DESC
      `;
    }

    res.json({ success: true, posts: (rows || []).map(serialize) });
  } catch (error) {
    console.error('List blog posts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load posts. Ensure blog_posts migration has been applied.',
    });
  }
});

// GET /api/blog/posts/:idOrSlug
router.get('/posts/:idOrSlug', optionalAuth, async (req, res) => {
  try {
    const key = req.params.idOrSlug;
    const staff = isStaffPayload(req.user);
    const rows = await prisma.$queryRaw`
      SELECT * FROM blog_posts WHERE id = ${key} OR slug = ${key} LIMIT 1
    `;
    const post = rows && rows[0];
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }
    if (post.status !== 'published' && !staff) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }
    res.json({ success: true, post: serialize(post) });
  } catch (error) {
    console.error('Get blog post error:', error);
    res.status(500).json({ success: false, message: 'Failed to load post' });
  }
});

// POST /api/blog/posts
router.post('/posts', requireStaff, async (req, res) => {
  try {
    const {
      title,
      excerpt,
      body,
      category,
      cover,
      featured,
      status,
      readTime,
      author,
      slug: customSlug,
    } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }

    const finalStatus = status === 'published' ? 'published' : 'draft';
    if (finalStatus === 'published' && !String(excerpt || '').trim()) {
      return res.status(400).json({
        success: false,
        message: 'Excerpt is required to publish',
      });
    }

    const cat = CATEGORIES.includes(category) ? category : 'Community';
    let slug = slugify(customSlug || title);
    const clash = await prisma.$queryRaw`SELECT id FROM blog_posts WHERE slug = ${slug} LIMIT 1`;
    if (clash && clash.length) slug = `${slug}-${Date.now().toString(36)}`;

    const authorName =
      String(author || '').trim() ||
      req.user.fullName ||
      req.user.email ||
      'KRE8 Staff';

    const id = randomUUID();
    const now = new Date();
    const publishedAt = finalStatus === 'published' ? now : null;
    const rt = readTime || estimateReadTime(body);
    const coverVal = cover ? String(cover).trim() : null;
    const authorId = req.user.id || req.user.userId || null;

    await prisma.$executeRaw`
      INSERT INTO blog_posts (
        id, title, excerpt, body, category, author, "authorId", slug, cover,
        featured, status, "readTime", "publishedAt", "createdAt", "updatedAt"
      ) VALUES (
        ${id}, ${String(title).trim()}, ${String(excerpt || '').trim()}, ${String(body || '')},
        ${cat}, ${authorName}, ${authorId}, ${slug}, ${coverVal},
        ${!!featured}, ${finalStatus}, ${rt}, ${publishedAt}, ${now}, ${now}
      )
    `;

    const rows = await prisma.$queryRaw`SELECT * FROM blog_posts WHERE id = ${id} LIMIT 1`;
    res.status(201).json({ success: true, post: serialize(rows[0]) });
  } catch (error) {
    console.error('Create blog post error:', error);
    res.status(500).json({ success: false, message: 'Failed to create post' });
  }
});

// PUT /api/blog/posts/:id
router.put('/posts/:id', requireStaff, async (req, res) => {
  try {
    const id = req.params.id;
    const existingRows = await prisma.$queryRaw`SELECT * FROM blog_posts WHERE id = ${id} LIMIT 1`;
    const existing = existingRows && existingRows[0];
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const {
      title,
      excerpt,
      body,
      category,
      cover,
      featured,
      status,
      readTime,
      author,
      slug: customSlug,
    } = req.body || {};

    const nextTitle = title !== undefined ? String(title).trim() : existing.title;
    const nextExcerpt =
      excerpt !== undefined ? String(excerpt).trim() : existing.excerpt || '';
    const nextBody = body !== undefined ? String(body) : existing.body || '';
    const nextCategory =
      category !== undefined && CATEGORIES.includes(category)
        ? category
        : existing.category;
    const nextCover =
      cover !== undefined ? (cover ? String(cover).trim() : null) : existing.cover;
    const nextFeatured = featured !== undefined ? !!featured : !!existing.featured;
    const nextAuthor =
      author !== undefined
        ? String(author).trim() || existing.author
        : existing.author;
    const nextStatus =
      status === 'published' || status === 'draft' ? status : existing.status;
    const nextReadTime =
      readTime !== undefined
        ? String(readTime)
        : body !== undefined
          ? estimateReadTime(body)
          : existing.readTime || existing.read_time;

    if (nextStatus === 'published' && !String(nextExcerpt || '').trim()) {
      return res.status(400).json({
        success: false,
        message: 'Excerpt is required to publish',
      });
    }

    let nextSlug = existing.slug;
    if (customSlug) {
      const candidate = slugify(customSlug);
      if (candidate !== existing.slug) {
        const clash = await prisma.$queryRaw`
          SELECT id FROM blog_posts WHERE slug = ${candidate} AND id <> ${id} LIMIT 1
        `;
        if (clash && clash.length) {
          return res.status(400).json({ success: false, message: 'Slug already in use' });
        }
        nextSlug = candidate;
      }
    }

    let nextPublishedAt = existing.publishedAt || existing.published_at || null;
    if (nextStatus === 'published' && !nextPublishedAt) {
      nextPublishedAt = new Date();
    }

    const now = new Date();
    await prisma.$executeRaw`
      UPDATE blog_posts SET
        title = ${nextTitle},
        excerpt = ${nextExcerpt},
        body = ${nextBody},
        category = ${nextCategory},
        cover = ${nextCover},
        featured = ${nextFeatured},
        status = ${nextStatus},
        author = ${nextAuthor},
        slug = ${nextSlug},
        "readTime" = ${nextReadTime},
        "publishedAt" = ${nextPublishedAt},
        "updatedAt" = ${now}
      WHERE id = ${id}
    `;

    const rows = await prisma.$queryRaw`SELECT * FROM blog_posts WHERE id = ${id} LIMIT 1`;
    res.json({ success: true, post: serialize(rows[0]) });
  } catch (error) {
    console.error('Update blog post error:', error);
    res.status(500).json({ success: false, message: 'Failed to update post' });
  }
});

// DELETE /api/blog/posts/:id
router.delete('/posts/:id', requireStaff, async (req, res) => {
  try {
    const id = req.params.id;
    const existingRows = await prisma.$queryRaw`SELECT id FROM blog_posts WHERE id = ${id} LIMIT 1`;
    if (!existingRows || !existingRows.length) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }
    await prisma.$executeRaw`DELETE FROM blog_posts WHERE id = ${id}`;
    res.json({ success: true, message: 'Post deleted' });
  } catch (error) {
    console.error('Delete blog post error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete post' });
  }
});

module.exports = router;
