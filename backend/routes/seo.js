const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

const SITE = (process.env.FRONTEND_URL || 'https://kre8.ng').replace(/\/$/, '');

function xmlEscape(s) {
  return String(s || '')
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

function urlEntry(loc, lastmod, changefreq, priority) {
  let out = '  <url>\n    <loc>' + xmlEscape(loc) + '</loc>\n';
  if (lastmod) {
    const d = lastmod instanceof Date ? lastmod : new Date(lastmod);
    if (!Number.isNaN(d.getTime())) {
      out += '    <lastmod>' + d.toISOString().slice(0, 10) + '</lastmod>\n';
    }
  }
  if (changefreq) out += '    <changefreq>' + changefreq + '</changefreq>\n';
  if (priority != null) out += '    <priority>' + priority + '</priority>\n';
  out += '  </url>\n';
  return out;
}

/**
 * GET /api/seo/sitemap.xml
 * Public. Published blog posts, public profiles with usernames, live drops.
 */
router.get('/sitemap.xml', async (req, res) => {
  try {
    let body = '<?xml version="1.0" encoding="UTF-8"?>\n';
    body += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

    body += urlEntry(SITE + '/', new Date(), 'weekly', '1.0');
    body += urlEntry(SITE + '/blog', new Date(), 'weekly', '0.85');
    body += urlEntry(SITE + '/browse-creatives', new Date(), 'daily', '0.9');
    body += urlEntry(SITE + '/gigs', new Date(), 'daily', '0.8');
    body += urlEntry(SITE + '/about', null, 'monthly', '0.7');
    body += urlEntry(SITE + '/founders', null, 'monthly', '0.6');
    body += urlEntry(SITE + '/contact', null, 'monthly', '0.6');
    body += urlEntry(SITE + '/terms', null, 'yearly', '0.4');
    body += urlEntry(SITE + '/privacy', null, 'yearly', '0.4');

    try {
      const posts = await prisma.$queryRaw`
        SELECT slug, "publishedAt", "updatedAt"
        FROM blog_posts
        WHERE status = 'published' AND slug IS NOT NULL
        ORDER BY "publishedAt" DESC NULLS LAST
        LIMIT 500
      `;
      for (const p of posts || []) {
        if (!p.slug) continue;
        body += urlEntry(
          SITE + '/blog/' + encodeURIComponent(p.slug),
          p.updatedAt || p.publishedAt,
          'monthly',
          '0.7'
        );
      }
    } catch (e) {
      console.warn('sitemap blog_posts:', e.message);
    }

    try {
      const users = await prisma.user.findMany({
        where: {
          username: { not: null },
          NOT: { username: '' },
        },
        select: { username: true, updatedAt: true },
        take: 2000,
        orderBy: { updatedAt: 'desc' },
      });
      for (const u of users || []) {
        const handle = String(u.username || '')
          .replace(/^@+/, '')
          .trim();
        if (!handle || handle.includes('@')) continue;
        body += urlEntry(
          SITE + '/p/' + encodeURIComponent(handle),
          u.updatedAt,
          'weekly',
          '0.6'
        );
      }
    } catch (e) {
      console.warn('sitemap users:', e.message);
    }

    try {
      const drops = await prisma.drop.findMany({
        where: {
          status: { in: ['live', 'published', 'active'] },
          slug: { not: null },
        },
        select: { slug: true, updatedAt: true, createdAt: true },
        take: 1000,
        orderBy: { updatedAt: 'desc' },
      });
      for (const d of drops || []) {
        if (!d.slug) continue;
        body += urlEntry(
          SITE + '/drops/' + encodeURIComponent(d.slug),
          d.updatedAt || d.createdAt,
          'daily',
          '0.75'
        );
      }
    } catch (e) {
      // Drop model/status values may differ — skip rather than fail whole sitemap
      console.warn('sitemap drops:', e.message);
    }

    body += '</urlset>\n';

    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.set('Cache-Control', 'public, max-age=3600');
    res.send(body);
  } catch (error) {
    console.error('sitemap error:', error);
    res.status(500).type('text/plain').send('Sitemap unavailable');
  }
});

module.exports = router;
