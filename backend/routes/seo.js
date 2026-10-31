const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

const SITE = (process.env.FRONTEND_URL || 'https://kre8.ng').replace(/\/$/, '');
const API_BASE = (process.env.PUBLIC_API_URL || process.env.BACKEND_PUBLIC_URL || 'https://kre8-backend.onrender.com').replace(
  /\/$/,
  ''
);

const AMP = String.fromCharCode(38) + 'amp;';
const LT = String.fromCharCode(38) + 'lt;';
const GT = String.fromCharCode(38) + 'gt;';
const QUOT = String.fromCharCode(38) + 'quot;';
const APOS = String.fromCharCode(38) + '#39;';

function xmlEscape(s) {
  return String(s || '')
    .replace(/&/g, AMP)
    .replace(/</g, LT)
    .replace(/>/g, GT)
    .replace(/"/g, QUOT)
    .replace(/'/g, APOS);
}

/** loc + optional lastmod only (Google ignores changefreq/priority). */
function urlEntry(loc, lastmod) {
  let out = '  <url>\n    <loc>' + xmlEscape(loc) + '</loc>\n';
  if (lastmod) {
    const d = lastmod instanceof Date ? lastmod : new Date(lastmod);
    if (!Number.isNaN(d.getTime())) {
      out += '    <lastmod>' + d.toISOString().slice(0, 10) + '</lastmod>\n';
    }
  }
  out += '  </url>\n';
  return out;
}

function sitemapEntry(loc, lastmod) {
  let out = '  <sitemap>\n    <loc>' + xmlEscape(loc) + '</loc>\n';
  if (lastmod) {
    const d = lastmod instanceof Date ? lastmod : new Date(lastmod);
    if (!Number.isNaN(d.getTime())) {
      out += '    <lastmod>' + d.toISOString().slice(0, 10) + '</lastmod>\n';
    }
  }
  out += '  </sitemap>\n';
  return out;
}

function sendXml(res, body, maxAgeSec) {
  res.set('Content-Type', 'application/xml; charset=utf-8');
  res.set('Cache-Control', 'public, max-age=' + String(maxAgeSec || 3600));
  // Allow Googlebot / tools to fetch without CORS issues from browser validators
  res.set('Access-Control-Allow-Origin', '*');
  res.send(body);
}

function wrapUrlset(entriesXml) {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entriesXml +
    '</urlset>\n'
  );
}

function wrapSitemapIndex(entriesXml) {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entriesXml +
    '</sitemapindex>\n'
  );
}

function isValidHandle(username) {
  const handle = String(username || '')
    .replace(/^@+/, '')
    .trim();
  if (!handle) return null;
  if (handle.length < 2 || handle.length > 40) return null;
  if (handle.includes('@') || handle.includes('/') || handle.includes(' ')) return null;
  // Prefer simple public handles
  if (!/^[a-zA-Z0-9._-]+$/.test(handle)) return null;
  return handle;
}

function isValidSlug(slug) {
  const s = String(slug || '').trim();
  if (!s || s.length > 120) return null;
  if (s.includes('/') || s.includes('?') || s.includes('#')) return null;
  return s;
}

// --- simple in-memory cache ---
const cache = new Map();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function getCache(key) {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return hit.body;
}

function setCache(key, body) {
  cache.set(key, { at: Date.now(), body });
}

const STATIC_PATHS = [
  '/',
  '/browse-creatives',
  '/blog',
  '/about',
  '/meet-the-team',
  '/founders',
  '/contact',
  '/terms',
  '/privacy',
];

/**
 * GET /api/seo/sitemap.xml — sitemap index pointing at child sitemaps
 */
router.get('/sitemap.xml', (req, res) => {
  const cached = getCache('index');
  if (cached) return sendXml(res, cached, 3600);

  const now = new Date();
  let body = '';
  body += sitemapEntry(API_BASE + '/api/seo/sitemaps/static.xml', now);
  body += sitemapEntry(API_BASE + '/api/seo/sitemaps/blog.xml', now);
  body += sitemapEntry(API_BASE + '/api/seo/sitemaps/profiles.xml', now);
  body += sitemapEntry(API_BASE + '/api/seo/sitemaps/drops.xml', now);

  const xml = wrapSitemapIndex(body);
  setCache('index', xml);
  return sendXml(res, xml, 3600);
});

/**
 * Static public marketing / legal pages only.
 */
router.get('/sitemaps/static.xml', (req, res) => {
  const cached = getCache('static');
  if (cached) return sendXml(res, cached, 86400);

  const today = new Date();
  let entries = '';
  for (const p of STATIC_PATHS) {
    entries += urlEntry(SITE + p, today);
  }
  const xml = wrapUrlset(entries);
  setCache('static', xml);
  return sendXml(res, xml, 86400);
});

/**
 * Published blog articles only.
 */
router.get('/sitemaps/blog.xml', async (req, res) => {
  try {
    const cached = getCache('blog');
    if (cached) return sendXml(res, cached, 3600);

    let entries = '';
    try {
      const posts = await prisma.$queryRaw`
        SELECT slug, "publishedAt", "updatedAt"
        FROM blog_posts
        WHERE status = 'published'
          AND slug IS NOT NULL
          AND TRIM(slug) <> ''
        ORDER BY COALESCE("updatedAt", "publishedAt") DESC NULLS LAST
        LIMIT 5000
      `;
      for (const p of posts || []) {
        const slug = isValidSlug(p.slug);
        if (!slug) continue;
        entries += urlEntry(
          SITE + '/blog/' + encodeURIComponent(slug),
          p.updatedAt || p.publishedAt
        );
      }
    } catch (e) {
      console.warn('sitemap blog_posts:', e.message);
    }

    const xml = wrapUrlset(entries);
    setCache('blog', xml);
    return sendXml(res, xml, 3600);
  } catch (error) {
    console.error('sitemap blog error:', error.message);
    return res.status(500).type('text/plain').send('Sitemap unavailable');
  }
});

/**
 * Public creator profiles: valid username, active account, meaningful public surface.
 * Excludes suspended/banned and empty handles.
 */
router.get('/sitemaps/profiles.xml', async (req, res) => {
  try {
    const cached = getCache('profiles');
    if (cached) return sendXml(res, cached, 3600);

    let entries = '';
    try {
      // Prefer users who look public: username set, not suspended, optional bio/avatar signal
      const users = await prisma.user.findMany({
        where: {
          username: { not: null },
          NOT: [{ username: '' }],
          AND: [
            {
              OR: [{ status: 'active' }, { status: null }],
            },
            {
              OR: [
                { bio: { not: null } },
                { profilePicture: { not: null } },
                { userType: { in: ['creative', 'staff', 'admin', 'super_admin'] } },
              ],
            },
          ],
        },
        select: {
          username: true,
          updatedAt: true,
          bio: true,
          profilePicture: true,
        },
        take: 10000,
        orderBy: { updatedAt: 'desc' },
      });

      const seen = new Set();
      for (const u of users || []) {
        const handle = isValidHandle(u.username);
        if (!handle) continue;
        const key = handle.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);

        // Skip ultra-empty profiles (no bio and no photo) unless they still match userType filter above
        // The OR in the query already keeps creatives; still allow them.
        entries += urlEntry(SITE + '/profile/' + encodeURIComponent(handle), u.updatedAt);
      }
    } catch (e) {
      console.warn('sitemap users:', e.message);
    }

    const xml = wrapUrlset(entries);
    setCache('profiles', xml);
    return sendXml(res, xml, 3600);
  } catch (error) {
    console.error('sitemap profiles error:', error.message);
    return res.status(500).type('text/plain').send('Sitemap unavailable');
  }
});

/**
 * Public Drops: live or closed (still publicly viewable landing pages).
 * Excludes draft, scheduled, suspended, removed, missing slug.
 */
router.get('/sitemaps/drops.xml', async (req, res) => {
  try {
    const cached = getCache('drops');
    if (cached) return sendXml(res, cached, 3600);

    let entries = '';
    try {
      const drops = await prisma.drop.findMany({
        where: {
          status: { in: ['live', 'closed'] },
          slug: { not: null },
          NOT: [{ slug: '' }],
        },
        select: {
          slug: true,
          updatedAt: true,
          createdAt: true,
          publishedAt: true,
        },
        take: 20000,
        orderBy: { updatedAt: 'desc' },
      });

      const seen = new Set();
      for (const d of drops || []) {
        const slug = isValidSlug(d.slug);
        if (!slug) continue;
        if (seen.has(slug)) continue;
        seen.add(slug);
        entries += urlEntry(
          SITE + '/drops/' + encodeURIComponent(slug),
          d.updatedAt || d.publishedAt || d.createdAt
        );
      }
    } catch (e) {
      console.warn('sitemap drops:', e.message);
    }

    const xml = wrapUrlset(entries);
    setCache('drops', xml);
    return sendXml(res, xml, 3600);
  } catch (error) {
    console.error('sitemap drops error:', error.message);
    return res.status(500).type('text/plain').send('Sitemap unavailable');
  }
});

/** Debug/stats — not for Google */
router.get('/sitemap-stats', async (req, res) => {
  try {
    let blog = 0;
    let profiles = 0;
    let drops = 0;
    try {
      const rows = await prisma.$queryRaw`
        SELECT COUNT(*)::int AS c FROM blog_posts
        WHERE status = 'published' AND slug IS NOT NULL AND TRIM(slug) <> ''
      `;
      blog = rows?.[0]?.c || 0;
    } catch (_) {}
    try {
      profiles = await prisma.user.count({
        where: {
          username: { not: null },
          NOT: [{ username: '' }],
          OR: [{ status: 'active' }, { status: null }],
        },
      });
    } catch (_) {}
    try {
      drops = await prisma.drop.count({
        where: { status: { in: ['live', 'closed'] }, slug: { not: null } },
      });
    } catch (_) {}

    res.json({
      success: true,
      site: SITE,
      staticPages: STATIC_PATHS.length,
      blogPosts: blog,
      profileCandidates: profiles,
      publicDrops: drops,
      indexUrl: API_BASE + '/api/seo/sitemap.xml',
      children: {
        static: API_BASE + '/api/seo/sitemaps/static.xml',
        blog: API_BASE + '/api/seo/sitemaps/blog.xml',
        profiles: API_BASE + '/api/seo/sitemaps/profiles.xml',
        drops: API_BASE + '/api/seo/sitemaps/drops.xml',
      },
    });
  } catch (e) {
    res.status(500).json({ success: false, message: 'stats unavailable' });
  }
});

module.exports = router;
