import sqlite3 from 'better-sqlite3';
import fs from 'fs/promises';
import path from 'path';

const __dirname = path.dirname(new URL(import.meta.url).pathname);
const dbPath = path.join(__dirname, 'data', 'blogs.db');
const sitemapPath = path.join(__dirname, 'public', 'sitemap.xml');

const db = sqlite3(dbPath);
const blogs = db.prepare('SELECT id, created_at FROM blogs ORDER BY created_at DESC LIMIT 50').all();
db.close();

const BASE_URL = 'https://blogistan.zemz.pro/blog_website/post/';

const postEntries = blogs.map(blog => `  <url>
    <loc>${BASE_URL}${blog.id}</loc>
    <lastmod>${blog.created_at.slice(0,10)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`).join('\n');

const staticSitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<!-- Static Public Pages -->
<url>
  <loc>https://blogistan.zemz.pro/blog_website/</loc>
  <lastmod>2025-01-01</lastmod>
  <changefreq>daily</changefreq>
  <priority>1.0</priority>
</url>
<url>
  <loc>https://blogistan.zemz.pro/blog_website/about</loc>
  <lastmod>2025-01-01</lastmod>
  <changefreq>weekly</changefreq>
  <priority>0.9</priority>
</url>
<url>
  <loc>https://blogistan.zemz.pro/blog_website/all</loc>
  <lastmod>2025-01-01</lastmod>
  <changefreq>daily</changefreq>
  <priority>0.9</priority>
</url>
<!-- Real Server DB Blogs (${blogs.length} total) -->
${postEntries}
</urlset>`;

await fs.writeFile(sitemapPath, staticSitemap);
console.log(`✅ Updated sitemap with ${blogs.length} REAL blogs from MySQL DB.`);
console.log('Top 5:', blogs.slice(0,5).map(b => `post/${b.id} (${b.created_at.slice(0,10)})`));
