import fs from 'fs/promises';
import path from 'path';
import { getAllBlogs, close } from '../src/db';

const BASE_URL = 'https://blogistan.zemz.pro/blog_website';

const providedBlogs = [
  { id: 28, created_at: '2026-03-22 10:04:10' },
  { id: 29, created_at: '2026-03-23 09:35:39' },
  { id: 30, created_at: '2026-03-26 09:13:02' },
  { id: 31, created_at: '2026-03-27 10:42:04' },
  { id: 32, created_at: '2026-03-28 08:25:16' },
  { id: 33, created_at: '2026-03-28 08:52:39' },
  { id: 34, created_at: '2026-03-28 15:26:43' },
  { id: 35, created_at: '2026-03-29 10:40:10' },
  { id: 36, created_at: '2026-03-30 09:55:17' },
  { id: 37, created_at: '2026-03-31 07:26:59' },
  { id: 39, created_at: '2026-04-02 10:38:08' },
  { id: 41, created_at: '2026-04-02 10:52:08' },
  { id: 43, created_at: '2026-04-02 14:27:23' },
  { id: 44, created_at: '2026-04-04 09:25:14' },
  { id: 45, created_at: '2026-04-05 10:51:13' },
  { id: 46, created_at: '2026-04-09 13:00:09' },
  { id: 47, created_at: '2026-04-10 11:45:11' },
  { id: 48, created_at: '2026-04-13 07:00:03' },
  { id: 51, created_at: '2026-04-17 08:53:00' },
];

async function generateSitemapManual(blogs: any[]) {
  const sitemapPath = path.join(process.cwd(), 'public', 'sitemap.xml');
  const staticPages = [
    { url: '', changefreq: 'daily', priority: '1.0' },
    { url: '/about', changefreq: 'weekly', priority: '0.8' },
    { url: '/contact', changefreq: 'weekly', priority: '0.8' },
    { url: '/privacy', changefreq: 'monthly', priority: '0.5' },
    { url: '/disclaimer', changefreq: 'monthly', priority: '0.5' },
    { url: '/feedback', changefreq: 'weekly', priority: '0.8' },
    { url: '/all', changefreq: 'daily', priority: '0.9' },
  ];
  const today = new Date().toISOString().split('T')[0];
  const staticEntries = staticPages.map(page => `  <url>
    <loc>${BASE_URL}${page.url}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('\n');
  const postEntries = blogs.map(blog => {
    const lastmod = blog.created_at ? blog.created_at.slice(0, 10) : today;
    return `  <url>
    <loc>${BASE_URL}/post/${blog.id}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
  }).join('\n');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticEntries}
${postEntries}
</urlset>`;
  await fs.writeFile(sitemapPath, sitemap);
  console.log(`✅ Sitemap updated with ${blogs.length} posts from provided data.`);
}

async function main() {
  console.log('Attempting to fetch blogs from MySQL database...');
  try {
    const blogs = await getAllBlogs();
    await generateSitemapManual(blogs);
    console.log('Successfully updated sitemap from MySQL DB.');
  } catch (err) {
    console.warn('DB Connection failed. Using provided data fallback instead.');
    await generateSitemapManual(providedBlogs);
  } finally {
    await close();
  }
}

main().catch(err => {
  console.error('Fatal error in sitemap generation:', err);
  process.exit(1);
});
