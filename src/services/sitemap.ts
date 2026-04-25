/**
 * src/services/sitemap.ts
 *
 * Generates /public/sitemap.xml from the database.
 * - Called by server.ts on every blog insert/update via generateSitemap()
 * - Also runs once on startup and then daily at 2:00 AM via node-cron
 * - Pings Google after every successful write
 */

import fs from 'fs/promises';
import path from 'path';
import cron from 'node-cron';
import { getAllBlogs } from '../db';

const BASE_URL = 'https://blogistan.zemz.pro';
const sitemapPath = path.join(process.cwd(), 'public', 'sitemap.xml');

const staticPages = [
  { url: '',               changefreq: 'daily',   priority: '1.0' },
  { url: '/about',         changefreq: 'weekly',  priority: '0.8' },
  { url: '/all',           changefreq: 'daily',   priority: '0.9' },
  { url: '/contact',       changefreq: 'weekly',  priority: '0.8' },
  { url: '/privacy',       changefreq: 'monthly', priority: '0.5' },
  { url: '/disclaimer',    changefreq: 'monthly', priority: '0.5' },
  { url: '/feedback',      changefreq: 'weekly',  priority: '0.8' },
  { url: '/authors',       changefreq: 'weekly',  priority: '0.8' },
  { url: '/author/zain',   changefreq: 'weekly',  priority: '0.7' },
  { url: '/author/zahid',  changefreq: 'weekly',  priority: '0.7' },
];

// ─── Core generator (exported — called by server.ts on blog insert/update) ───
export async function generateSitemap(): Promise<void> {
  try {
    const blogs = await getAllBlogs();
    const today = new Date().toISOString().split('T')[0];

    const staticEntries = staticPages.map(page => `  <url>
    <loc>${BASE_URL}${page.url}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('\n');

    const postEntries = blogs.slice(0, 50).map(blog => {
      const lastmod = blog.created_at
        ? new Date(blog.created_at).toISOString().split('T')[0]
        : today;
      const identifier = blog.slug || blog.id;
      return `  <url>
    <loc>${BASE_URL}/post/${identifier}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
    }).join('\n');

    const categories = new Set<string>();
    blogs.forEach(blog => {
      if (blog.category) {
        blog.category.split(',').forEach((c: string) => {
          const cat = c.trim().toUpperCase();
          if (cat) categories.add(cat);
        });
      }
    });

    const categoryEntries = Array.from(categories).map(cat => `  <url>
    <loc>${BASE_URL}/category/${encodeURIComponent(cat.toLowerCase())}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>`).join('\n');

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticEntries}
${categoryEntries}
${postEntries}
</urlset>`;

    await fs.writeFile(sitemapPath, sitemap);
    console.log(`✅ Sitemap updated with ${blogs.length} posts and ${categories.size} categories.`);

    // Notify search engines via IndexNow (Google ping was retired in 2023)
    try {
      const INDEXNOW_KEY = 'd32738f3fc674d1887306ac99765c5b6';
      const sitemapUrl = encodeURIComponent(BASE_URL + '/sitemap.xml');
      const indexNowUrl = `https://api.indexnow.org/indexnow?url=${sitemapUrl}&key=${INDEXNOW_KEY}`;
      const pingRes = await fetch(indexNowUrl);
      console.log(`📡 IndexNow pinged: ${pingRes.ok ? 'Success ✓' : 'Status ' + pingRes.status}`);
    } catch (pingErr) {
      console.warn('⚠️  IndexNow ping failed (sitemap still saved):', pingErr);
    }

  } catch (error) {
    console.error('❌ Failed to generate sitemap:', error);
  }
}

// ─── Run once on startup ──────────────────────────────────────────────────────
generateSitemap();

// ─── Run every day at 2:00 AM ─────────────────────────────────────────────────
cron.schedule('0 2 * * *', () => {
  console.log('🕐 Scheduled sitemap update running (daily 2:00 AM)...');
  generateSitemap();
});

console.log('✅ Sitemap cron scheduled — runs daily at 2:00 AM');