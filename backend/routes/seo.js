const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

const SITE = (process.env.FRONTEND_URL || 'https://kre8.ng').replace(/\/$/, '');

// Build entities without embedding literal &...; sequences that get stripped in transit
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
 * Public pages + published blog posts, public profiles, live drops.
 */
router.get('/sitemap.xml', async (req, res) => {
  try {
    let body = '<?xml version="1.0" encoding="UTF-8"?>\n';
    body += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

    const today = new Date();

    body += urlEntry(SITE + '/', today, 'weekly', '1.0');
    body += urlEntry(SITE + '/browse-creatives', today, 'daily', '0.95');
    body += urlEntry(SITE + '/blog', today, 'weekly', '0.85');
    body += urlEntry(SITE + '/about', today, 'monthly', '0.75');
    body += urlEntry(SITE + '/meet-the-team', today, 'monthly', '0.65');
    body += urlEntry(SITE + '/founders', today, 'monthly', '0.6');
    body += urlEntry(SITE + '/contact', today, 'monthly', '0.65');
    body += urlEntry(SITE + '/terms', null, 'yearly', '0.35');
    body += urlEntry(SITE + '/privacy', null, 'yearly', '0.35');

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
          OR: [{ status: 'active' }, { status: null }],
        },
        select: { username: true, updatedAt: true },
        take: 2000,
        orderBy: { updatedAt: 'desc' },
      });
      for (const u of users || []) {
        const handle = String(u.username || '')
          .replace(/^@+/, '')
          .trim();
        if (!handle || handle.includes('@') || handle.includes('/')) continue;
        body += urlEntry(
          SITE + '/profile/' + encodeURIComponent(handle),
          u.updatedAt,
          'weekly',
          '0.65'
        );
      }
    } catch (e) {
      console.warn('sitemap users:', e.message);
    }

    try {
      const drops = await prisma.drop.findMany({
        where: {
          status: { in: ['live', 'published', 'active', 'closed'] },
          slug: { not: null },
        },
        select: { slug: true, updatedAt: true, createdAt: true },
        take: 2000,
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
