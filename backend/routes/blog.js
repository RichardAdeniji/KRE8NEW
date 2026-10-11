const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, isAdmin } = require('../middleware/auth');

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

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || `post-${Date.now()}`;
}

function estimateReadTime(body) {
  const words = String(body || '').trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}

function serialize(post) {
  if (!post) return null;
  return {
    id: post.id,
    title: post.title,
    excerpt: post.excerpt || '',
    body: post.body || '',
    category: post.category,
    author: post.author,
    date: post.publishedAt
      ? new Date(post.publishedAt).toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : new Date(post.createdAt).toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
    readTime: post.readTime || estimateReadTime(post.body),
    cover: post.cover || null,
    url: post.slug ? `/blog/${post.slug}` : undefined,
    slug: post.slug,
    featured: !!post.featured,
    status: post.status,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    publishedAt: post.publishedAt,
    authorId: post.authorId,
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
  return (
    user.role === 'admin' ||
    ['admin', 'super_admin'].includes(user.userType)
  );
}

// GET /api/blog/posts
router.get('/posts', optionalAuth, async (req, res) => {
  try {
    const staff = isStaffPayload(req.user);
    const statusQ = (req.query.status || '').toLowerCase();
    const all = req.query.all === '1' || req.query.all === 'true';

    const where = {};
    if (staff && all) {
      // no status filter
    } else if (staff && (statusQ === 'draft' || statusQ === 'published')) {
      where.status = statusQ;
    } else {
      where.status = 'published';
    }

    const posts = await prisma.blogPost.findMany({
      where,
      orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }, { createdAt: 'desc' }],
    });

    res.json({ success: true, posts: posts.map(serialize) });
  } catch (error) {
    console.error('List blog posts error:', error);
    res.status(500).json({ success: false, message: 'Failed to load posts' });
  }
});

// GET /api/blog/posts/:idOrSlug
router.get('/posts/:idOrSlug', optionalAuth, async (req, res) => {
  try {
    const key = req.params.idOrSlug;
    const staff = isStaffPayload(req.user);
    const post = await prisma.blogPost.findFirst({
      where: {
        OR: [{ id: key }, { slug: key }],
      },
    });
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

// POST /api/blog/posts  (staff)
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
    const existing = await prisma.blogPost.findUnique({ where: { slug } });
    if (existing) slug = `${slug}-${Date.now().toString(36)}`;

    const authorName =
      String(author || '').trim() ||
      req.user.fullName ||
      req.user.email ||
      'KRE8 Staff';

    const post = await prisma.blogPost.create({
      data: {
        title: String(title).trim(),
        excerpt: String(excerpt || '').trim(),
        body: String(body || ''),
        category: cat,
        cover: cover ? String(cover).trim() : null,
        featured: !!featured,
        status: finalStatus,
        slug,
        author: authorName,
        authorId: req.user.id || req.user.userId || null,
        readTime: readTime || estimateReadTime(body),
        publishedAt: finalStatus === 'published' ? new Date() : null,
      },
    });

    res.status(201).json({ success: true, post: serialize(post) });
  } catch (error) {
    console.error('Create blog post error:', error);
    res.status(500).json({ success: false, message: 'Failed to create post' });
  }
});

// PUT /api/blog/posts/:id  (staff)
router.put('/posts/:id', requireStaff, async (req, res) => {
  try {
    const existing = await prisma.blogPost.findUnique({
      where: { id: req.params.id },
    });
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

    const data = {};
    if (title !== undefined) data.title = String(title).trim();
    if (excerpt !== undefined) data.excerpt = String(excerpt).trim();
    if (body !== undefined) data.body = String(body);
    if (category !== undefined) {
      data.category = CATEGORIES.includes(category) ? category : existing.category;
    }
    if (cover !== undefined) data.cover = cover ? String(cover).trim() : null;
    if (featured !== undefined) data.featured = !!featured;
    if (author !== undefined) data.author = String(author).trim() || existing.author;
    if (readTime !== undefined) data.readTime = String(readTime);
    else if (body !== undefined) data.readTime = estimateReadTime(body);

    if (status === 'published' || status === 'draft') {
      data.status = status;
      if (status === 'published' && !existing.publishedAt) {
        data.publishedAt = new Date();
      }
    }

    const nextStatus = data.status || existing.status;
    const nextExcerpt = data.excerpt !== undefined ? data.excerpt : existing.excerpt;
    if (nextStatus === 'published' && !String(nextExcerpt || '').trim()) {
      return res.status(400).json({
        success: false,
        message: 'Excerpt is required to publish',
      });
    }

    if (customSlug) {
      const newSlug = slugify(customSlug);
      if (newSlug !== existing.slug) {
        const clash = await prisma.blogPost.findUnique({ where: { slug: newSlug } });
        if (clash && clash.id !== existing.id) {
          return res.status(400).json({ success: false, message: 'Slug already in use' });
        }
        data.slug = newSlug;
      }
    }

    const post = await prisma.blogPost.update({
      where: { id: existing.id },
      data,
    });

    res.json({ success: true, post: serialize(post) });
  } catch (error) {
    console.error('Update blog post error:', error);
    res.status(500).json({ success: false, message: 'Failed to update post' });
  }
});

// DELETE /api/blog/posts/:id  (staff)
router.delete('/posts/:id', requireStaff, async (req, res) => {
  try {
    const existing = await prisma.blogPost.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }
    await prisma.blogPost.delete({ where: { id: existing.id } });
    res.json({ success: true, message: 'Post deleted' });
  } catch (error) {
    console.error('Delete blog post error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete post' });
  }
});

module.exports = router;
