import fs from 'fs/promises';
import path from 'path';
import { getAllBlogs, close } from '../src/db';

const BASE_URL = 'https://blogistan.zemz.pro/blog_website';

const providedBlogs = [
  { id: 28, slug: 'how-to-start-a-blog', created_at: '2026-03-22 10:04:10' },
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
    const identifier = blog.slug || blog.id;
    return `  <url>
    <loc>${BASE_URL}/post/${identifier}</loc>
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
  console.log(`✅ Sitemap updated with ${blogs.length} posts.`);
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
