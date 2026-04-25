import fs from 'fs/promises';
import path from 'path';
import cron from 'node-cron';
import { getAllBlogs } from './src/db.js';

const BASE_URL = 'https://blogistan.zemz.pro';
const sitemapPath = path.join(process.cwd(), 'public', 'sitemap.xml');

// ─── Core generator ───────────────────────────────────────────────────────────
async function generateSitemap() {
  try {
    const blogs = await getAllBlogs();
    const today = new Date().toISOString().split('T')[0];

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

    const categories = new Set();
    blogs.forEach(blog => {
      if (blog.category) {
        blog.category.split(',').forEach(c => {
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
    console.log(`✅ Sitemap updated — ${blogs.length} posts, ${categories.size} categories`);
    console.log('   Sample URLs:', blogs.slice(0, 3).map(b => `/post/${b.slug || b.id}`));

    // ─── Ping Google so it re-crawls immediately ───────────────────────────
    const pingUrl = `https://www.google.com/ping?sitemap=${encodeURIComponent(`${BASE_URL}/sitemap.xml`)}`;
    const pingRes = await fetch(pingUrl);
    console.log(`📡 Google pinged: ${pingRes.status === 200 ? 'Success ✓' : `Status ${pingRes.status}`}`);

  } catch (error) {
    console.error('❌ Failed to generate sitemap:', error);
    process.exit(1);
  }
}

// ─── Run once immediately on server start ────────────────────────────────────
console.log('🚀 Running sitemap generation on startup...');
generateSitemap();

// ─── Then run every day at 2:00 AM automatically ─────────────────────────────
cron.schedule('0 2 * * *', () => {
  console.log('🕐 Scheduled sitemap update running (daily 2:00 AM)...');
  generateSitemap();
});

console.log('✅ Sitemap cron scheduled — runs daily at 2:00 AM');