import express from "express";
import compression from "compression";
import { createServer as createViteServer } from "vite";
import path from "path";
import dotenv from 'dotenv';
import { fileURLToPath } from "url";
import fs from "fs/promises";
import crypto from "crypto";
import sharp from "sharp";
import { Request, Response } from 'express';

// Load .env in local development so `process.env` matches hosted environments


// --- FIXED: Ensure .env is loaded correctly relative to this file ---
// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({
  path: path.resolve(process.cwd(), '.env')
});

// Import AI service functions (server-side only)
import { generateSEOInsights, generateBlogContent, generateBlogImage, generateSEOFallback, generateContentFallback, generateImageFallback, generateTrendingTopics, generateTrendingTopicsFallback, generateFacebookPost, type TrendingTopicsResult, type FacebookPost } from './src/services/Ai';
import { generateSitemap } from './src/services/sitemap';

/**
 * DATABASE SETUP
 * We use MySQL for the database.
 * This stores our generated blogs so they persist across sessions.
 */
import { insertBlog, getAllBlogs, getBlogById, getBlogBySlug, deleteBlogById, updateBlogById, warmBlogCache, insertSchedule, getAllSchedules, getBlogsAdminPage, getSchedulesAdminPage, getScheduleById, updateScheduleById, deleteScheduleById, publishDueSchedules, incrementBlogLikes, insertFeedback, getAllFeedback, insertCrawlerSet, getCrawlerSets, deleteCrawlerSet, insertFacebookPost, getFacebookPosts, insertFacebookSchedule, getFacebookSchedules, updateFacebookScheduleById, deleteFacebookScheduleById, publishDueFacebookSchedules, purgePublishedSchedules, purgePublishedFacebookSchedules, slugify, DB_PATH } from './src/db';
console.log('Using MySQL DB at:', DB_PATH);

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

const UPLOADS_ROOT = path.resolve(process.cwd(), "public", "uploads");
const BLOG_UPLOADS_DIR = path.join(UPLOADS_ROOT, "blogs");
const SCHEDULE_UPLOADS_DIR = path.join(UPLOADS_ROOT, "schedules");
const UPLOADS_PUBLIC_PREFIX = "/uploads/";
const BLOG_UPLOADS_PREFIX = "/uploads/blogs/";
const SCHEDULE_UPLOADS_PREFIX = "/uploads/schedules/";

async function ensureUploadsDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

async function ensureAllUploadsDirs() {
  await ensureUploadsDir(BLOG_UPLOADS_DIR);
  await ensureUploadsDir(SCHEDULE_UPLOADS_DIR);
}

function looksLikeBase64(payload: string) {
  if (!payload) return false;
  if (payload.startsWith("data:image/")) return true;
  if (payload.startsWith("http://") || payload.startsWith("https://")) return false;
  if (payload.startsWith(UPLOADS_PUBLIC_PREFIX)) return false;
  if (payload.startsWith("images/") || payload.startsWith("/images/")) return false;
  const trimmed = payload.trim();
  if (trimmed.length < 200) return false;
  return /^[A-Za-z0-9+/=\s]+$/.test(trimmed);
}

function extractBase64Payload(payload: string) {
  if (!payload) return null;
  if (payload.startsWith("data:image/")) {
    const match = payload.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
    if (!match) return null;
    return { mime: match[1], data: match[2] };
  }
  if (looksLikeBase64(payload)) {
    return { mime: "image/jpeg", data: payload.trim() };
  }
  return null;
}

function buildBaseUrl(req: any) {
  const protoHeader = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const proto = protoHeader || req.protocol || 'http';
  const host = req.get('host');
  return `${proto}://${host}`;
}

function buildBlogLink(req: any, idOrSlug?: number | string) {
  const base = buildBaseUrl(req);
  return idOrSlug ? `${base}/post/${idOrSlug}` : base;
}

function normalizeFacebookPostInput(raw: any, fallback?: FacebookPost | null): FacebookPost | null {
  if (!raw || typeof raw !== 'object') return fallback ?? null;
  const text = typeof raw.text === 'string' ? raw.text.trim() : (fallback?.text || '');
  const hashtags = Array.isArray(raw.hashtags)
    ? raw.hashtags.map((t: any) => String(t || '').trim()).filter(Boolean)
    : (fallback?.hashtags || []);
  const link = typeof raw.link === 'string' && raw.link.trim() ? raw.link.trim() : (fallback?.link || '');
  const imageUrl = typeof raw.imageUrl === 'string' && raw.imageUrl.trim() ? raw.imageUrl.trim() : fallback?.imageUrl;
  const pageName = typeof raw.pageName === 'string' && raw.pageName.trim() ? raw.pageName.trim() : fallback?.pageName;
  const uniqueTags = Array.from(new Set<string>(hashtags));
  if (!text && !link && uniqueTags.length === 0) return fallback ?? null;
  return { text, hashtags: uniqueTags, link, imageUrl, pageName };
}

function applyFacebookLink(post: FacebookPost | null, link: string, imageUrl?: string | null): FacebookPost | null {
  if (!post) return null;
  const text = post.text || '';
  const hasLink = text.includes(link);
  const updatedText = hasLink ? text : `${text.trim()}\n\nRead the full post: ${link}`.trim();
  return {
    ...post,
    link,
    text: updatedText,
    imageUrl: imageUrl || post.imageUrl,
  };
}

function getAppBaseUrlFromEnv() {
  const envUrl = String(process.env.APP_URL || '').trim();
  if (envUrl) return envUrl.replace(/\/+$/, '');
  const port = process.env.PORT || '3000';
  return `http://localhost:${port}`;
}

function resolveFacebookImageUrl(imageUrl: string | null | undefined, baseUrl: string) {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('data:image/')) return null;
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  const prefix = imageUrl.startsWith('/') ? '' : '/';
  return `${baseUrl}${prefix}${imageUrl}`;
}

function buildFacebookMessage(text: string, hashtags?: string[]) {
  const tagLine = Array.isArray(hashtags) && hashtags.length > 0 ? `\n\n${hashtags.join(' ')}` : '';
  return `${text || ''}${tagLine}`.trim();
}

function parseFacebookError(input: string) {
  try {
    return JSON.parse(input);
  } catch {
    return null;
  }
}

function isFacebookImageError(errText: string) {
  if (!errText) return false;
  const parsed = parseFacebookError(errText);
  const error = parsed?.error;
  const message = String(error?.message || errText || '').toLowerCase();
  const code = Number(error?.code);
  const subcode = Number(error?.error_subcode);
  return (
    message.includes('missing or invalid image') ||
    message.includes('image required') ||
    code === 324 ||
    subcode === 2069019
  );
}

async function postFacebookPage(
  post: FacebookPost,
  baseUrl: string
): Promise<void> {
  const pageId = process.env.FB_PAGE_ID;
  const accessToken = process.env.FB_PAGE_ACCESS_TOKEN;
  if (!pageId || !accessToken) {
    throw new Error('Facebook page credentials not configured');
  }

  const message = buildFacebookMessage(post.text || '', post.hashtags || []);
  const link = post.link || '';
  const imageUrl = resolveFacebookImageUrl(post.imageUrl || null, baseUrl);

  if (imageUrl) {
    const params = new URLSearchParams({
      access_token: accessToken,
      url: imageUrl,
      caption: link && !message.includes(link) ? `${message}\n\n${link}` : message,
    });
    const res = await fetch(`https://graph.facebook.com/v19.0/${pageId}/photos`, {
      method: 'POST',
      body: params,
    });
    if (res.ok) return;
    const errText = await res.text();
    if (!isFacebookImageError(errText)) {
      throw new Error(errText || 'Facebook photo post failed');
    }
    console.warn('Facebook photo upload failed; posting without image:', errText);
  }

  const params = new URLSearchParams({
    access_token: accessToken,
    message,
    ...(link ? { link } : {}),
  });
  const res = await fetch(`https://graph.facebook.com/v19.0/${pageId}/feed`, {
    method: 'POST',
    body: params,
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || 'Facebook feed post failed');
  }
}

async function storeFacebookPostImage(
  post: FacebookPost | null,
  label: string,
  kind: "blog" | "schedule"
): Promise<FacebookPost | null> {
  if (!post) return null;
  const image = typeof post.imageUrl === "string" ? post.imageUrl : "";
  if (!image) return post;
  try {
    const stored = await storeImageFromBase64(image, `fb-${label || "post"}`, kind);
    return { ...post, imageUrl: stored };
  } catch (err) {
    console.warn("Facebook image processing failed; keeping original:", err);
  return post;
}
}

function formatTrendingTopicsNarrative(result: TrendingTopicsResult) {
  const topics = Array.isArray(result?.topics) ? result.topics : [];
  const lines: string[] = [];
  const count = topics.length || 0;
  lines.push(`Here are ${count} trending topics I found${count ? ":" : "."}`);
  topics.forEach((item, idx) => {
    lines.push(`${idx + 1}. Original topic: ${item.topic}`);
    lines.push(`Rephrased: ${item.variants.join(" | ")}`);
    if (item.source) {
      lines.push(`Source: ${item.source}`);
    }
  });
  if (result?.summary) {
    lines.push(`Summary: ${result.summary}`);
  }
  return lines.join("\n");
}

function getUploadTarget(kind: "blog" | "schedule") {
  if (kind === "schedule") {
    return { dir: SCHEDULE_UPLOADS_DIR, prefix: SCHEDULE_UPLOADS_PREFIX };
  }
  return { dir: BLOG_UPLOADS_DIR, prefix: BLOG_UPLOADS_PREFIX };
}

function resolveUploadsFilePath(imageUrl?: string | null) {
  if (!imageUrl || typeof imageUrl !== "string") return null;
  if (!imageUrl.startsWith(UPLOADS_PUBLIC_PREFIX)) return null;
  const normalized = imageUrl.startsWith("/") ? imageUrl.slice(1) : imageUrl;
  const fsPath = path.resolve(process.cwd(), "public", normalized);
  const root = path.resolve(UPLOADS_ROOT);
  if (!fsPath.startsWith(root)) return null;
  return fsPath;
}

async function deleteImageIfLocal(imageUrl?: string | null) {
  const fsPath = resolveUploadsFilePath(imageUrl);
  if (!fsPath) return;
  try {
    await fs.unlink(fsPath);
  } catch (err: any) {
    if (err?.code !== "ENOENT") {
      console.warn("Failed to delete image:", fsPath, err);
    }
  }
}

async function copyScheduleImageToBlog(imageUrl?: string | null) {
  if (!imageUrl || typeof imageUrl !== "string") return imageUrl;
  const extracted = extractBase64Payload(imageUrl);
  if (extracted) {
    return await storeImageFromBase64(imageUrl, "schedule-publish", "blog");
  }
  if (imageUrl.startsWith(BLOG_UPLOADS_PREFIX)) return imageUrl;
  if (!imageUrl.startsWith(SCHEDULE_UPLOADS_PREFIX)) return imageUrl;

  await ensureUploadsDir(BLOG_UPLOADS_DIR);
  const sourcePath = resolveUploadsFilePath(imageUrl);
  if (!sourcePath) return imageUrl;
  const filename = `blog-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.webp`;
  const destPath = path.join(BLOG_UPLOADS_DIR, filename);
  try {
    await fs.copyFile(sourcePath, destPath);
    return `${BLOG_UPLOADS_PREFIX}${filename}`;
  } catch (err: any) {
    if (err?.code !== "ENOENT") {
      console.warn("Failed to copy schedule image to blog folder:", err);
    }
    return imageUrl;
  }
}

async function mapScheduleEntryImage(entry: any) {
  try {
    return await copyScheduleImageToBlog(entry?.image_url ?? null);
  } catch (err) {
    console.warn("Schedule image mapping failed, using original image:", err);
    return entry?.image_url ?? null;
  }
}

async function storeImageFromBase64(input: string, label: string, kind: "blog" | "schedule") {
  if (!input || typeof input !== "string") return input;
  // If already a local upload URL, skip processing
  if (input.startsWith(UPLOADS_PUBLIC_PREFIX)) return input;
  
  const extracted = extractBase64Payload(input);
  if (!extracted) return input;

  const target = getUploadTarget(kind);
  await ensureUploadsDir(target.dir);
  const buffer = Buffer.from(extracted.data, "base64");
  if (!buffer.length) return input;

  const safeLabel = label.replace(/[^a-zA-Z0-9-_]+/g, "-").slice(0, 24) || "blog";
  const filename = `${safeLabel}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.webp`;
  const outputPath = path.join(target.dir, filename);

  await sharp(buffer)
    .rotate()
    .resize({ width: 1200, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(outputPath);

  return `${target.prefix}${filename}`;
}

/**
 * SERVER INITIALIZATION
 * This function sets up the Express server and integrates Vite for frontend development.
 */
async function startServer() {
  const app = express();

  // Compress all responses (gzip/brotli) to fix the 'Minify JavaScript' / massive payload size issues
  app.use(compression());

  // Redirect the old path to the new root
app.get('/blog_website', (req: Request, res: Response) => {
  res.redirect(301, 'https://blogistan.zemz.pro/');
});

// Redirect all sub-paths (like /blog_website/post-1) to the new root
app.get('/blog_website/*', (req: Request, res: Response) => {
  res.redirect(301, 'https://blogistan.zemz.pro/');
});

  // Respect X-Forwarded-* headers when behind a reverse proxy (common in production hosting).
  // This makes req.secure reflect the real client protocol.
  app.set('trust proxy', 1);
  const PORT = parseInt(process.env.PORT || '3000', 10);
  await warmBlogCache();
  try {
    await purgePublishedSchedules();
    await purgePublishedFacebookSchedules();
  } catch (err) {
    console.warn('Failed to purge published schedules:', err);
  }
  setInterval(async () => {
    try {
      // 1. Handle Blog Schedules
      const published = await publishDueSchedules(mapScheduleEntryImage);
      if (published > 0) {
        console.log(`[Scheduler] Moved ${published} blog(s) from queue to main table.`);
        try {
          await generateSitemap();
        } catch (err) {
          console.warn('Failed to update sitemap after publishing:', err);
        }
      }

      // 2. Handle Facebook Schedules independently
      const fbPublished = await publishDueFacebookSchedules(async (entry) => {
        const baseUrl = getAppBaseUrlFromEnv();
        console.log(`[FB Scheduler] Posting to Facebook API: "${entry.title}"`);
        await postFacebookPage(
          {
            text: entry.text,
            hashtags: JSON.parse(entry.hashtags_json || '[]'),
            link: entry.link || '',
            imageUrl: entry.image_url || undefined,
            pageName: entry.page_name || 'Blogistan',
          },
          baseUrl
        );
      });
      if (fbPublished > 0) {
        console.log(`[FB Scheduler] Published ${fbPublished} scheduled Facebook post(s).`);
      }

      // 3. Clean up
      await purgePublishedSchedules();
      await purgePublishedFacebookSchedules();
    } catch (err) {
      console.error('[Interval] Background publishing task failed:', err);
    }
  }, 30_000);

  if (!process.env.GEMINI_API_KEY) {
    console.warn('Warning: GEMINI_API_KEY is not set. Gemini API calls will fail unless running inside AI Studio or another environment that provides credentials.');
  } else {
    console.log('GEMINI_API_KEY detected in environment.');
  }

  // Admin credentials for AI section (HTTP Basic Auth)
  // NOTE: Do NOT fall back to a default password here. Require explicit configuration.
  const ADMIN_USER = process.env.AI_ADMIN_USER;
  const ADMIN_PASS = process.env.AI_ADMIN_PASS;
  const ADMIN_CONFIGURED = Boolean(ADMIN_USER && ADMIN_PASS);
  if (!ADMIN_CONFIGURED) {
    console.error('AI admin credentials not set. Set AI_ADMIN_USER and AI_ADMIN_PASS in your .env. The /ai admin area will be inaccessible until configured.');
  }

  

  // Middleware to parse JSON bodies.
  // We keep a high limit (50mb) so legacy base64 payloads still parse,
  // even though we now store images on disk.
  app.use(express.json({ limit: '50mb' }));

  // Tell search engines not to index API JSON responses, while still allowing
  // Googlebot to fetch them during JS rendering (robots.txt Allow: /api/).
  app.use('/api', (req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  // Route separation: protect the AI-admin UI under /ai, expose public blog at root
  // We'll provide a login page at `/ai/login` that sets a cookie on successful authentication.
  // In dev mode Vite will serve the SPA, but we guard access to `/ai` with a cookie or Basic header.

  // Parse urlencoded bodies for traditional form submissions from the login page
  app.use(express.urlencoded({ extended: true }));

  // Helper to read a cookie value
  function getCookie(req: any, name: string) {
    const header = req.headers.cookie as string | undefined;
    if (!header) return undefined;
    const pairs = header.split(';').map(s => s.trim());
    for (const p of pairs) {
      const [k, ...rest] = p.split('=');
      if (k === name) return rest.join('=');
    }
    return undefined;
  }

  // Accept either a Basic auth header or a cookie named `ai_auth` whose value is base64(user:pass)
  function isAdminAuthed(req: any) {
    if (!ADMIN_CONFIGURED) return false;
    const auth = req.headers.authorization;
    if (auth && auth.startsWith('Basic ')) {
      const b64 = auth.slice('Basic '.length).trim();
      try {
        const decoded = Buffer.from(b64, 'base64').toString('utf8');
        const [u, p] = decoded.split(':');
        if (u === ADMIN_USER && p === ADMIN_PASS) return true;
      } catch (e) { /* ignore */ }
    }
    const cookieVal = getCookie(req, 'ai_auth');
    if (cookieVal) {
      try {
        const decoded = Buffer.from(cookieVal, 'base64').toString('utf8');
        const [u, p] = decoded.split(':');
        if (u === ADMIN_USER && p === ADMIN_PASS) return true;
      } catch (e) { /* ignore */ }
    }
    return false;
  }

  // Serve a simple login page for the admin area. The page posts credentials to /ai/login.
  app.get('/ai/login', (req, res) => {
    if (!ADMIN_CONFIGURED) {
      return res.status(503).send('<h1>Admin not configured</h1><p>Set AI_ADMIN_USER and AI_ADMIN_PASS in your environment.</p>');
    }
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>ForMe Ai Admin Login</title>
  <style>
    :root{--brand:#E8391D;--bg:#FFFCFA;--text:#111111;--muted:#6b7280;--surface:#ffffff;--ring:rgba(232,57,29,0.2)}
    *{box-sizing:border-box}
    body{font-family:'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif;padding:24px;margin:0;background:radial-gradient(circle at top,#fff3ee 0%,var(--bg) 55%);color:var(--text);min-height:100vh;display:grid;place-items:center}
    form{width:100%;max-width:430px;background:rgba(255,255,255,0.9);backdrop-filter:blur(10px);padding:28px;border-radius:22px;border:1px solid rgba(0,0,0,0.06);box-shadow:0 18px 40px rgba(0,0,0,0.08)}
    .brand{display:flex;align-items:center;gap:10px;margin:0 0 20px}
    .mark{width:34px;height:34px;border-radius:50%;background:var(--brand);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;box-shadow:0 4px 10px rgba(232,57,29,0.2)}
    h2{margin:0;font-size:24px;letter-spacing:-0.02em}
    p.sub{margin:0 0 14px;color:var(--muted);font-size:14px}
    label{display:block;font-size:13px;font-weight:600;margin:8px 0;color:#374151}
    input{width:100%;padding:12px;margin-top:6px;border:1px solid #e5e7eb;border-radius:12px;font-size:15px;outline:none;transition:border-color .2s,box-shadow .2s}
    input:focus{border-color:var(--brand);box-shadow:0 0 0 4px var(--ring)}
    button{margin-top:12px;width:100%;padding:12px;border-radius:12px;background:var(--brand);color:#fff;border:0;font-weight:700;cursor:pointer}
    button:hover{filter:brightness(.95)}
    p.error{color:#b91c1c;font-size:13px;margin:10px 0 0}
    p.note{margin-top:12px;color:var(--muted);font-size:12px}
  </style>
</head>
<body>
  <form id="login" method="post" action="/ai/login">
    <div class="brand"><span class="mark">F</span><h2>ForMe Ai</h2></div>
    <p class="sub">Sign in to access protected ForMe Ai routes.</p>
    <label>Email or user<input name="user" required /></label>
    <label>Password<input name="pass" type="password" required /></label>
    <button type="submit">Sign in</button>
    <noscript><p class="note">JavaScript disabled. Form will submit normally.</p></noscript>
  </form>
  <script>
    // Prefer JS submit to receive JSON and redirect without full page reload
    const form = document.getElementById('login');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const body = { user: f.get('user'), pass: f.get('pass') };
      const res = await fetch('/ai/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (res.ok) {
        window.location.href = '/ai/';
      } else {
        const t = await res.text();
        const p = document.createElement('p'); p.className='error'; p.textContent = t || 'Login failed';
        form.appendChild(p);
      }
    });
  </script>
</body>
</html>`;
    res.setHeader('Content-Type', 'text/html');
    return res.send(html);
  });

  // Login POST: accept JSON or form data
  app.post('/ai/login', (req, res) => {
    if (!ADMIN_CONFIGURED) return res.status(503).send('Admin not configured');
    const user = req.body.user || req.body.username || req.body.email;
    const pass = req.body.pass || req.body.password;
    if (!user || !pass) return res.status(400).send('Missing credentials');
    if (user === ADMIN_USER && pass === ADMIN_PASS) {
      const token = Buffer.from(`${user}:${pass}`).toString('base64');
      const maxAgeSeconds = 60 * 60 * 24 * 30;
      const rawSameSite = String(process.env.AI_COOKIE_SAMESITE || 'Lax').trim().toLowerCase();
      const sameSite =
        rawSameSite === 'none' ? 'None' : rawSameSite === 'strict' ? 'Strict' : 'Lax';

      const wantsSecure = String(process.env.AI_COOKIE_SECURE || '').trim().toLowerCase() === 'true';
      const isHttps = Boolean(
        (req as any).secure ||
          String(req.headers['x-forwarded-proto'] || '').toLowerCase().includes('https')
      );

      const cookieParts = [
        `ai_auth=${token}`,
        'Path=/',
        `Max-Age=${maxAgeSeconds}`,
        `SameSite=${sameSite}`,
        'HttpOnly',
      ];

      const cookieDomain = String(process.env.AI_COOKIE_DOMAIN || '').trim();
      if (cookieDomain) cookieParts.push(`Domain=${cookieDomain}`);

      // SameSite=None requires Secure, and Secure cookies require HTTPS.
      if (sameSite === 'None' || wantsSecure || (process.env.NODE_ENV === 'production' && isHttps)) {
        cookieParts.push('Secure');
      }

      res.setHeader('Set-Cookie', cookieParts.join('; '));
      // If request expects HTML, redirect
      const accept = req.headers.accept || '';
      if (accept.includes('text/html')) return res.redirect('/ai/');
      return res.json({ success: true });
    }
    return res.status(401).send('Invalid credentials');
  });

  // Middleware guarding /ai* — allow if cookie or Basic header present, otherwise redirect to login (for GET) or 401
 
app.use('/ai', (req, res, next) => {
  // 1. ALLOW the login page and the login POST action to pass through without auth
  if (req.path === '/login' || req.path === '/ai/login') return next(); 

  // 2. Check if already authenticated
  if (isAdminAuthed(req)) return next();

  // 3. Otherwise, redirect to login
  if (req.method === 'GET') return res.redirect('/ai/login');

  return res.status(401).json({ error: 'Authentication required' });
});

  // Serve uploaded images as public assets
  await ensureAllUploadsDirs();
  console.log(`Uploads directory ready at: ${UPLOADS_ROOT}`);
  app.use(UPLOADS_PUBLIC_PREFIX, express.static(UPLOADS_ROOT, { maxAge: "365d", fallthrough: false }));

  // Serve legacy /blogWebsite and /blog_website paths with redirects to root.
  app.get(/^\/blogWebsite(\/.*)?$/, (req, res) => {
    const rest = req.path.replace(/^\/blogWebsite/, '');
    return res.redirect('/' + rest);
  });
  
  app.get(/^\/blog_website(\/.*)?$/, (req, res) => {
    const rest = req.path.replace(/^\/blog_website/, '');
    return res.redirect('/' + rest);
  });

  /**
   * API: GENERATE BLOG (server-side)
   * Accepts { topic, style } and runs the full generation pipeline using server-side credentials.
   * Falls back to dummy data if API fails or if not authenticated.
   */
app.post('/api/generate', async (req, res) => {
  const { topic, style, specialRequirements } = req.body;
  if (!topic) return res.status(400).json({ error: 'Missing topic' });
  
  let seo;
  let content;
  let imageUrl;
  
  // Flag to check if we can actually use the AI
  const canUseAI = isAdminAuthed(req) && Boolean(
    process.env.GROQ_API_KEY ||
    process.env.REPLICATE_API_TOKEN ||
    process.env.TAVILY_API_KEY ||
    process.env.GEMINI_API_KEY
  );

  try {
    if (canUseAI) {
      seo = await generateSEOInsights(topic);
    } else {
      seo = generateSEOFallback(topic);
    }
  } catch (err) {
    seo = generateSEOFallback(topic);
  }

  try {
    if (canUseAI) {
      content = await generateBlogContent(topic, seo, specialRequirements);
    } else {
      content = generateContentFallback(topic, seo);
    }
  } catch (err) {
    content = generateContentFallback(topic, seo);
  }

  const slug = slugify(topic);
  const link = buildBlogLink(req, slug);

  const [imageResult, fbResult] = await Promise.allSettled([
    canUseAI ? generateBlogImage(topic, content.title, style) : Promise.resolve(generateImageFallback(topic)),
    generateFacebookPost(topic, content, link),
  ]);

  imageUrl = imageResult.status === 'fulfilled' ? imageResult.value : generateImageFallback(topic);
  try {
    imageUrl = await storeImageFromBase64(imageUrl, `gen-${topic || "blog"}`, "blog");
  } catch (err) {
    console.warn("Image processing failed; returning original image data:", err);
  }

  let facebookPost: FacebookPost | null = null;
  if (fbResult.status === 'fulfilled') {
    facebookPost = fbResult.value ? { ...fbResult.value, imageUrl: imageUrl || fbResult.value.imageUrl } : null;
  } else {
    console.warn("Facebook post generation failed; skipping:", fbResult.reason);
  }

  return res.json({ ...content, imageUrl, facebookPost, slug });
});

  /**
   * API: CRAWL TRENDING TOPICS
   * Accepts { urls?: string[] } and returns 3-5 trending topics with rephrased variants.
   */
  app.post('/api/crawl-topics', async (req, res) => {
    const urls = Array.isArray(req.body?.urls) ? req.body.urls : [];
    const canUseAI = isAdminAuthed(req);

    try {
      const result = canUseAI ? await generateTrendingTopics(urls) : generateTrendingTopicsFallback();
      const narrative = formatTrendingTopicsNarrative(result);
      return res.json({ ...result, narrative });
    } catch (err) {
      console.error('Crawler failed:', err);
      const fallback = generateTrendingTopicsFallback();
      const narrative = formatTrendingTopicsNarrative(fallback);
      return res.json({ ...fallback, narrative });
    }
  });

  /**
   * API: SAVE CRAWLER SET
   * Accepts { topics: [{ topic, variants, source? }] }
   */
  app.post('/api/crawler-sets', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const topics = Array.isArray(req.body?.topics) ? req.body.topics : [];
    if (topics.length === 0) {
      return res.status(400).json({ error: 'No topics provided' });
    }
    try {
      const safeTopics = topics.map((t: any) => ({
        topic: String(t?.topic || '').trim(),
        variants: Array.isArray(t?.variants) ? t.variants.map((v: any) => String(v || '').trim()).filter(Boolean).slice(0, 3) : [],
        source: t?.source ? String(t.source).trim() : null,
      })).filter((t: any) => t.topic);
      if (safeTopics.length === 0) {
        return res.status(400).json({ error: 'No valid topics provided' });
      }
      const id = await insertCrawlerSet(safeTopics);
      return res.json({ success: true, id });
    } catch (err) {
      console.error('Failed to save crawler set:', err);
      return res.status(500).json({ error: 'Failed to save crawler set' });
    }
  });

  // API: LIST CRAWLER SETS
  app.get('/api/crawler-sets', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    try {
      const sets = await getCrawlerSets();
      return res.json(sets);
    } catch (err) {
      console.error('Failed to fetch crawler sets:', err);
      return res.status(500).json({ error: 'Failed to fetch crawler sets' });
    }
  });

  // API: DELETE CRAWLER SET
  app.delete('/api/crawler-sets/:id', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid id' });
    try {
      const deleted = await deleteCrawlerSet(id);
      if (!deleted) return res.status(404).json({ error: 'Not found' });
      return res.json({ success: true });
    } catch (err) {
      console.error('Failed to delete crawler set:', err);
      return res.status(500).json({ error: 'Failed to delete crawler set' });
    }
  });

  /**
   * API: GENERATE IMAGE (server-side)
   * Regenerates an image for an existing blog without touching text content.
   * Falls back to placeholder if API fails or if not authenticated.
   */
  app.post('/api/generate-image',async (req, res) => {
    const { topic, title, style } = req.body;
    if (!title || !topic) return res.status(400).json({ error: 'Missing title or topic' });
    try {
      if (isAdminAuthed(req)) {
        let imageUrl = await generateBlogImage(topic, title, style || 'photographic');
        try {
          imageUrl = await storeImageFromBase64(imageUrl, `regen-${title}`, "blog");
        } catch (err) {
          console.warn("Image processing failed; returning original image data:", err);
        }
        return res.json({ imageUrl });
      } else {
        console.warn('Not authenticated, using image fallback');
        let imageUrl = generateImageFallback(topic);
        try {
          imageUrl = await storeImageFromBase64(imageUrl, `fallback-${topic}`, "blog");
        } catch (err) {
          console.warn("Image processing failed; returning original image data:", err);
        }
        return res.json({ imageUrl });
      }
    } catch (err: any) {
      console.warn('Image generation failed, using fallback:', err?.message);
      let imageUrl = generateImageFallback(topic);
      try {
        imageUrl = await storeImageFromBase64(imageUrl, `fallback-${topic}`, "blog");
      } catch (err2) {
        console.warn("Image processing failed; returning original image data:", err2);
      }
      return res.json({ imageUrl });
    }
  });

  // API: SUBMIT FEEDBACK (public)
  app.post('/api/feedback', async (req, res) => {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';

    if (!message) return res.status(400).json({ error: 'Message is required' });
    if (message.length > 2000) return res.status(400).json({ error: 'Message is too long' });
    if (name.length > 120) return res.status(400).json({ error: 'Name is too long' });
    if (email.length > 180) return res.status(400).json({ error: 'Email is too long' });

    try {
      const id = await insertFeedback({
        name: name || null,
        email: email || null,
        message,
      });
      return res.json({ success: true, id });
    } catch (error) {
      console.error('Failed to save feedback:', error);
      return res.status(500).json({ error: 'Failed to save feedback' });
    }
  });

  // API: GET FEEDBACK (admin)
  app.get('/api/feedback', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    try {
      const feedback = await getAllFeedback();
      return res.json(feedback);
    } catch (error) {
      console.error('Failed to read feedback:', error);
      return res.status(500).json({ error: 'Failed to read feedback' });
    }
  });

  /**
   * API: UPLOAD BLOG
   * Saves a generated blog post to the MySQL database.
   */
  app.post("/api/blogs/upload", async (req, res) => {
  if (!isAdminAuthed(req)) {
    return res.status(401).json({ error: 'Authentication required' });
  }
    let { topic, content, seoData, imageUrl, category, sources, facebookPost } = req.body;
    try {
      if (imageUrl) {
        imageUrl = await storeImageFromBase64(String(imageUrl), `blog-${topic || "post"}`, "blog");
      }
      const slug = slugify(topic);
      const link = buildBlogLink(req, slug);
      let normalizedFacebookPost = normalizeFacebookPostInput(facebookPost, null);
      if (normalizedFacebookPost) {
        normalizedFacebookPost = await storeFacebookPostImage(normalizedFacebookPost, topic || "post", "blog");
        normalizedFacebookPost = applyFacebookLink(normalizedFacebookPost, link, imageUrl || null);
      }
      const id = await insertBlog({
        topic,
        slug,
        content,
        seo_data: JSON.stringify(seoData),
        image_url: imageUrl,
        category: category,
        sources_json: sources ? JSON.stringify(sources) : null,
        facebook_post_json: normalizedFacebookPost ? JSON.stringify(normalizedFacebookPost) : null,
      });
      try {
        await generateSitemap();
      } catch (err) {
        console.warn('Failed to update sitemap after blog upload:', err);
      }
      res.json({ success: true, id, slug });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Failed to upload blog" });
    }
  });

  // API: UPLOAD FACEBOOK POST
  app.post('/api/facebook-posts', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const { title, text, hashtags, link, imageUrl, pageName } = req.body;
    if (!title || !text || !Array.isArray(hashtags)) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    try {
      let storedImage = imageUrl;
      if (storedImage) {
        storedImage = await storeImageFromBase64(String(storedImage), `fb-${title || "post"}`, "blog");
      }
      const baseUrl = buildBaseUrl(req);
      await postFacebookPage(
        {
          text,
          hashtags,
          link: link || '',
          imageUrl: storedImage || undefined,
          pageName: pageName || 'Blogistan',
        },
        baseUrl
      );
      const id = await insertFacebookPost({
        title,
        text,
        hashtags_json: JSON.stringify(hashtags),
        link: link || null,
        image_url: storedImage || null,
        page_name: pageName || null,
      });
      return res.json({ success: true, id, imageUrl: storedImage || null });
    } catch (err) {
      console.error('Facebook post upload failed:', err);
      return res.status(500).json({ error: 'Failed to upload Facebook post' });
    }
  });

  // API: CREATE SCHEDULE
  app.post('/api/schedules', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    let { topic, content, seoData, imageUrl, category, scheduledFor, sources, facebookPost } = req.body;
    if (!topic || !content || !seoData || !scheduledFor) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    try {
      if (imageUrl) {
        imageUrl = await storeImageFromBase64(String(imageUrl), `schedule-${topic || "post"}`, "schedule");
      }
      const baseLink = buildBlogLink(req);
      let normalizedFacebookPost = normalizeFacebookPostInput(facebookPost, null);
      if (normalizedFacebookPost) {
        normalizedFacebookPost = await storeFacebookPostImage(normalizedFacebookPost, topic || "post", "schedule");
        normalizedFacebookPost = applyFacebookLink(normalizedFacebookPost, baseLink, imageUrl || null);
      }
      // Convert local datetime-local to UTC for DB storage
      const scheduledForUTC = new Date(scheduledFor).toISOString().slice(0, 19).replace('T', ' ');
      const id = await insertSchedule({
        topic,
        content,
        seo_data: JSON.stringify(seoData),
        image_url: imageUrl,
        category,
        sources_json: sources ? JSON.stringify(sources) : null,
        facebook_post_json: normalizedFacebookPost ? JSON.stringify(normalizedFacebookPost) : null,
        scheduled_for: scheduledForUTC,
        status: 'scheduled',
      });

      // If Facebook post is requested, also create a record in the independent FB schedule table
      if (normalizedFacebookPost) {
        await insertFacebookSchedule({
          title: topic,
          text: normalizedFacebookPost.text,
          hashtags_json: JSON.stringify(normalizedFacebookPost.hashtags || []),
          link: normalizedFacebookPost.link || null,
          image_url: normalizedFacebookPost.imageUrl || null,
          page_name: normalizedFacebookPost.pageName || 'Blogistan',
          scheduled_for: scheduledFor,
          status: 'scheduled',
        });
        console.log(`[Scheduler] Created independent Facebook schedule for: "${topic}"`);
      }

      return res.json({ success: true, id });
    } catch (error) {
      console.error('Schedule create error:', error);
      return res.status(500).json({ error: 'Failed to create schedule' });
    }
  });

  // API: CREATE FACEBOOK SCHEDULE
  app.post('/api/facebook-schedules', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const { title, text, hashtags, link, imageUrl, pageName, scheduledFor } = req.body;
    if (!title || !text || !Array.isArray(hashtags) || !scheduledFor) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    try {
      let storedImage = imageUrl;
      if (storedImage) {
        storedImage = await storeImageFromBase64(String(storedImage), `fb-${title || "post"}`, "schedule");
      }
      const id = await insertFacebookSchedule({
        title,
        text,
        hashtags_json: JSON.stringify(hashtags),
        link: link || null,
        image_url: storedImage || null,
        page_name: pageName || null,
        scheduled_for: scheduledFor,
        status: 'scheduled',
      });
      return res.json({ success: true, id, imageUrl: storedImage || null });
    } catch (err) {
      console.error('Facebook schedule create failed:', err);
      return res.status(500).json({ error: 'Failed to create Facebook schedule' });
    }
  });

  // API: LIST FACEBOOK POSTS
  app.get('/api/facebook-posts', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    try {
      const rawLimit = req.query.limit ? Number(req.query.limit) : undefined;
      const rawOffset = req.query.offset ? Number(req.query.offset) : undefined;
      const limit = Number.isFinite(rawLimit) ? Math.max(0, Math.min(rawLimit as number, 200)) : undefined;
      const offset = Number.isFinite(rawOffset) ? Math.max(0, rawOffset as number) : 0;
      const rows = await getFacebookPosts(limit, offset);
      return res.json(rows);
    } catch (err) {
      console.error('Facebook posts list failed:', err);
      return res.status(500).json({ error: 'Failed to fetch Facebook posts' });
    }
  });

  // API: LIST FACEBOOK SCHEDULES
  app.get('/api/facebook-schedules', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    try {
      const rawLimit = req.query.limit ? Number(req.query.limit) : undefined;
      const rawOffset = req.query.offset ? Number(req.query.offset) : undefined;
      const limit = Number.isFinite(rawLimit) ? Math.max(0, Math.min(rawLimit as number, 200)) : undefined;
      const offset = Number.isFinite(rawOffset) ? Math.max(0, rawOffset as number) : 0;
      const rows = await getFacebookSchedules(limit, offset);
      return res.json(rows);
    } catch (err) {
      console.error('Facebook schedule list failed:', err);
      return res.status(500).json({ error: 'Failed to fetch Facebook schedules' });
    }
  });

  // API: UPDATE FACEBOOK SCHEDULE
  app.put('/api/facebook-schedules/:id', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid id' });
    const { title, text, hashtags, link, imageUrl, pageName, scheduledFor, status } = req.body;
    try {
      let storedImage = imageUrl;
      if (storedImage) {
        storedImage = await storeImageFromBase64(String(storedImage), `fb-${title || "post"}`, "schedule");
      }
      const updated = await updateFacebookScheduleById(id, {
        title,
        text,
        hashtags_json: Array.isArray(hashtags) ? JSON.stringify(hashtags) : undefined,
        link,
        image_url: storedImage,
        page_name: pageName,
        scheduled_for: scheduledFor,
        status,
      });
      if (!updated) return res.status(404).json({ error: 'Not found' });
      return res.json({ success: true, imageUrl: storedImage || null });
    } catch (err) {
      console.error('Facebook schedule update failed:', err);
      return res.status(500).json({ error: 'Failed to update Facebook schedule' });
    }
  });

  // API: DELETE FACEBOOK SCHEDULE
  app.delete('/api/facebook-schedules/:id', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid id' });
    try {
      const deleted = await deleteFacebookScheduleById(id);
      if (!deleted) return res.status(404).json({ error: 'Not found' });
      return res.json({ success: true });
    } catch (err) {
      console.error('Facebook schedule delete failed:', err);
      return res.status(500).json({ error: 'Failed to delete Facebook schedule' });
    }
  });

  // API: LIST SCHEDULES
  app.get('/api/schedules', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    try {
      const rawLimit = req.query.limit ? Number(req.query.limit) : undefined;
      const rawOffset = req.query.offset ? Number(req.query.offset) : undefined;
      const limit = Number.isFinite(rawLimit) ? Math.max(0, Math.min(rawLimit as number, 200)) : undefined;
      const offset = Number.isFinite(rawOffset) ? Math.max(0, rawOffset as number) : 0;
      if (limit !== undefined) {
        const rows = await getSchedulesAdminPage(limit, offset);
        return res.json(rows);
      }
      const schedules = await getAllSchedules();
      return res.json(schedules);
    } catch (error) {
      console.error('Schedule list error:', error);
      if (error instanceof Error) {
        console.error('Schedule list stack:', error.stack);
      }
      return res.status(500).json({ error: 'Failed to fetch schedules' });
    }
  });

  // API: UPDATE SCHEDULE
  app.put('/api/schedules/:id', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid id' });
    let { topic, content, seoData, imageUrl, category, scheduledFor, status, sources, facebookPost } = req.body;
    try {
      if (imageUrl) {
        imageUrl = await storeImageFromBase64(String(imageUrl), `schedule-${topic || "post"}`, "schedule");
      }
      const baseLink = buildBlogLink(req);
      let normalizedFacebookPost = normalizeFacebookPostInput(facebookPost, null);
      if (normalizedFacebookPost) {
        normalizedFacebookPost = await storeFacebookPostImage(normalizedFacebookPost, topic || "post", "schedule");
        normalizedFacebookPost = applyFacebookLink(normalizedFacebookPost, baseLink, imageUrl || null);
      }
      const updated = await updateScheduleById(id, {
        topic,
        content,
        seo_data: seoData ? JSON.stringify(seoData) : undefined,
        image_url: imageUrl,
        category,
        sources_json: sources ? JSON.stringify(sources) : undefined,
        facebook_post_json: normalizedFacebookPost ? JSON.stringify(normalizedFacebookPost) : undefined,
        scheduled_for: scheduledFor,
        status,
      });
      if (!updated) return res.status(404).json({ error: 'Not found' });
      return res.json({ success: true, imageUrl });
    } catch (error) {
      console.error('Schedule update error:', error);
      return res.status(500).json({ error: 'Failed to update schedule' });
    }
  });

  // API: GET SINGLE SCHEDULE
  app.get('/api/schedules/:id', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    try {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid id' });
      const schedule = await getScheduleById(id);
      if (!schedule) return res.status(404).json({ error: 'Not found' });
      return res.json(schedule);
    } catch (error) {
      console.error('Schedule read error:', error);
      return res.status(500).json({ error: 'Failed to fetch schedule' });
    }
  });

  // API: DELETE SCHEDULE
  app.delete('/api/schedules/:id', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid id' });
    try {
      const schedule = await getScheduleById(id);
      const deleted = await deleteScheduleById(id);
      if (!deleted) return res.status(404).json({ error: 'Not found' });
      if (schedule?.image_url) {
        await deleteImageIfLocal(schedule.image_url);
      }
      return res.json({ success: true });
    } catch (error) {
      console.error('Schedule delete error:', error);
      return res.status(500).json({ error: 'Failed to delete schedule' });
    }
  });

  /**
   * API: GET BLOGS
   * Retrieves all saved blogs from the database.
   */
  app.get("/api/blogs", async (req, res) => {
    try {
      const rawLimit = req.query.limit ? Number(req.query.limit) : undefined;
      const rawOffset = req.query.offset ? Number(req.query.offset) : undefined;
      const limit = Number.isFinite(rawLimit) ? Math.max(0, Math.min(rawLimit as number, 200)) : undefined;
      const offset = Number.isFinite(rawOffset) ? Math.max(0, rawOffset as number) : 0;
      const compact = String(req.query.compact || '') === '1';
      const fields = String(req.query.fields || '');

      if (fields === 'adminList' && limit !== undefined) {
        const rows = await getBlogsAdminPage(limit, offset);
        return res.json(rows);
      }

      await publishDueSchedules(mapScheduleEntryImage);
      const blogs = await getAllBlogs();
      const sliced = limit !== undefined ? blogs.slice(offset, offset + limit) : blogs.slice(offset);

      if (fields === 'card') {
        const cardRows = sliced.map((b: any) => ({
          id: b.id,
          topic: b.topic,
          category: b.category,
          image_url: b.image_url,
          created_at: b.created_at,
          likes: b.likes ?? 0,
        }));
        return res.json(cardRows);
      }

      if (fields === 'adminList') {
        const listRows = sliced.map((b: any) => ({
          id: b.id,
          topic: b.topic,
          category: b.category,
          image_url: b.image_url,
          created_at: b.created_at,
          likes: b.likes ?? 0,
        }));
        return res.json(listRows);
      }

      if (compact) {
        const toExcerpt = (text?: string | null, words: number = 40) => {
          if (!text) return '';
          const parts = text.split(/\s+/);
          if (parts.length <= words) return text;
          return parts.slice(0, words).join(' ') + '...';
        };
        const compactRows = sliced.map((b: any) => ({
          id: b.id,
          slug: b.slug,
          topic: b.topic,
          content: toExcerpt(b.content, 80),
          seo_data: b.seo_data,
          category: b.category,
          image_url: b.image_url,
          created_at: b.created_at,
          likes: b.likes ?? 0,
        }));
        return res.json(compactRows);
      }

      res.json(sliced);
    } catch (error) {
      console.error('Failed to read blogs:', error);
      res.status(500).json({ error: 'Failed to read blogs' });
    }
  });

  // API: GET SINGLE BLOG
  app.get('/api/blogs/:id', async (req, res) => {
    try {
      const idOrSlug = req.params.id;
      const idNum = Number(idOrSlug);
      let blog;
      if (!Number.isNaN(idNum)) {
        blog = await getBlogById(idNum);
      } else {
        blog = await getBlogBySlug(idOrSlug);
      }
      
      if (!blog) return res.status(404).json({ error: 'Not found' });
      res.json(blog);
    } catch (error) {
      console.error('Failed to read blog:', error);
      res.status(500).json({ error: 'Failed to read blog' });
    }
  });

  // API: GET BLOG + RELATED BUNDLE (single call for PostPage)
  app.get('/api/blogs/:id/bundle', async (req, res) => {
    try {
      const idOrSlug = req.params.id;
      const idNum = Number(idOrSlug);
      await publishDueSchedules(mapScheduleEntryImage);
      const blogs = await getAllBlogs();
      
      let post;
      if (!Number.isNaN(idNum)) {
        post = blogs.find((b: any) => Number(b.id) === idNum) || null;
      } else {
        post = blogs.find((b: any) => b.slug === idOrSlug) || null;
      }

      if (!post) return res.status(404).json({ error: 'Not found' });

      const listMode = String(req.query.lists || '');
      const toExcerpt = (text?: string | null, words: number = 40) => {
        if (!text) return '';
        const parts = text.split(/\s+/);
        if (parts.length <= words) return text;
        return parts.slice(0, words).join(' ') + '...';
      };
      const toCard = (b: any) => ({
        id: b.id,
        slug: b.slug,
        topic: b.topic,
        category: b.category,
        image_url: b.image_url,
        created_at: b.created_at,
        likes: b.likes ?? 0,
        excerpt: toExcerpt(b.content, 24),
      });

      const latest = blogs.slice(0, 3);
      const readNext = blogs.filter((b: any) => b.id !== post.id).slice(0, 3);
      const selectedCategories = post.category
        ? post.category.split(',').map((c: string) => c.trim().toUpperCase()).filter(Boolean)
        : [];
      const related = blogs
        .filter((b: any) => b.id !== post.id)
        .filter((b: any) => {
          if (!b.category) return false;
          const cats = b.category.split(',').map((c: string) => c.trim().toUpperCase()).filter(Boolean);
          return cats.some((c: string) => selectedCategories.includes(c));
        })
        .slice(0, 3);

      if (listMode === 'card') {
        return res.json({
          post,
          latest: latest.map(toCard),
          related: related.map(toCard),
          readNext: readNext.map(toCard),
        });
      }

      return res.json({ post, latest, related, readNext });
    } catch (error) {
      console.error('Failed to read blog bundle:', error);
      res.status(500).json({ error: 'Failed to read blog bundle' });
    }
  });


  /**
   * API: GET AUTHOR PROFILE + POSTS
   * Public endpoint. Returns author metadata and all posts attributed to that author.
   * Route: GET /api/author/:slug  (slug = "zain" | "zahid")
   */
  app.get('/api/author/:slug', async (req, res) => {
    try {
      const slug = String(req.params.slug || '').toLowerCase().trim();
      const AUTHORS_META = [
        {
          id: 0,
          name: 'Zain',
          role: 'Technical Reviewer',
          slug: 'zain',
          bio: 'Zain is a digital strategist and technical lead at Blogistan, specialising in SEO architecture, AI-driven content systems, and web performance. He reviews every post for factual precision and technical depth.',
          linkedin: 'https://www.linkedin.com/in/zain-mustafa-zahid-440198251',
          facebook: 'https://www.facebook.com/profile.php?id=61575472993394',
          avatar: '/images/favicon.png',
        },
        {
          id: 1,
          name: 'Zahid',
          role: 'Writer',
          slug: 'zahid',
          bio: 'Zahid is the lead content creator at Blogistan, crafting in-depth, research-backed articles across technology, business, education, and culture. His writing blends journalistic rigour with accessible storytelling.',
          linkedin: 'https://www.linkedin.com/in/zain-mustafa-zahid-440198251',
          facebook: 'https://www.facebook.com/profile.php?id=61575472993394',
          avatar: '/images/favicon.png',
        },
      ];
      const author = AUTHORS_META.find(a => a.slug === slug);
      if (!author) return res.status(404).json({ error: 'Author not found' });

      const toExcerpt = (text, words = 30) => {
        if (!text) return '';
        const parts = text.split(/\s+/);
        return parts.length <= words ? text : parts.slice(0, words).join(' ') + '...';
      };

      const allBlogs = await getAllBlogs();
      const authorPosts = allBlogs
        .filter((b) => {
          const aid = (b.author_id === null || b.author_id === undefined) ? 1 : Number(b.author_id);
          return aid === author.id;
        })
        .map((b) => ({
          id: b.id,
          slug: b.slug,
          topic: b.topic,
          category: b.category,
          image_url: b.image_url,
          created_at: b.created_at,
          likes: b.likes ?? 0,
          excerpt: toExcerpt(b.content, 30),
        }));

      return res.json({ author, posts: authorPosts });
    } catch (error) {
      console.error('Author fetch error:', error);
      return res.status(500).json({ error: 'Failed to fetch author data' });
    }
  });

  // API: DELETE BLOG
  app.delete('/api/blogs/:id', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    try {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid id' });
      const blog = await getBlogById(id);
      if (!blog) return res.status(404).json({ error: 'Not found' });
      const scheduleId = blog.schedule_id ? Number(blog.schedule_id) : null;
      const schedule = scheduleId ? await getScheduleById(scheduleId) : null;
      const deleted = await deleteBlogById(id);
      if (!deleted) return res.status(404).json({ error: 'Not found' });
      if (scheduleId) {
        await deleteScheduleById(scheduleId);
      }
      await deleteImageIfLocal(blog.image_url || null);
      if (schedule?.image_url) {
        await deleteImageIfLocal(schedule.image_url);
      }
      try {
        await generateSitemap();
      } catch (err) {
        console.warn('Failed to update sitemap after blog deletion:', err);
      }
      return res.json({ success: true });
    } catch (error) {
      console.error('Failed to delete blog:', error);
      return res.status(500).json({ error: 'Failed to delete blog' });
    }
  });

  // API: UPDATE BLOG
  app.put('/api/blogs/:id', async (req, res) => {
    if (!isAdminAuthed(req)) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    try {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid id' });
      let { topic, content, seoData, imageUrl, category, sources, facebookPost, slug } = req.body;
      if (!topic || !content || !seoData) {
        return res.status(400).json({ error: 'Missing required fields' });
      }
      if (imageUrl) {
        imageUrl = await storeImageFromBase64(String(imageUrl), `blog-${topic || "post"}`, "blog");
      }
      const finalSlug = slug || slugify(topic);
      const link = buildBlogLink(req, finalSlug);
      let normalizedFacebookPost = normalizeFacebookPostInput(facebookPost, null);
      if (normalizedFacebookPost) {
        normalizedFacebookPost = await storeFacebookPostImage(normalizedFacebookPost, topic || "post", "blog");
        normalizedFacebookPost = applyFacebookLink(normalizedFacebookPost, link, imageUrl || null);
      }
      const updated = await updateBlogById(id, {
        topic,
        slug,
        content,
        seo_data: JSON.stringify(seoData),
        image_url: imageUrl,
        category,
        sources_json: sources ? JSON.stringify(sources) : null,
        facebook_post_json: normalizedFacebookPost ? JSON.stringify(normalizedFacebookPost) : null,
      });
      if (!updated) return res.status(404).json({ error: 'Not found' });
      try {
        await generateSitemap();
      } catch (err) {
        console.warn('Failed to update sitemap after blog update:', err);
      }
      return res.json({ success: true, imageUrl });
    } catch (error) {
      console.error('Failed to update blog:', error);
      return res.status(500).json({ error: 'Failed to update blog' });
    }
  });

  // API: LIKE BLOG
  app.post('/api/blogs/:id/like', async (req, res) => {
    try {
      const idOrSlug = req.params.id;
      const idNum = Number(idOrSlug);
      let blogId: number | undefined;

      if (!Number.isNaN(idNum)) {
        blogId = idNum;
      } else {
        const blog = await getBlogBySlug(idOrSlug);
        blogId = blog?.id;
      }

      if (blogId === undefined) return res.status(404).json({ error: 'Not found' });
      const likes = await incrementBlogLikes(blogId, 1);
      if (likes === null) return res.status(404).json({ error: 'Not found' });
      return res.json({ success: true, likes });
    } catch (error) {
      console.error('Failed to like blog:', error);
      return res.status(500).json({ error: 'Failed to like blog' });
    }
  });

  // API: UNLIKE BLOG
  app.post('/api/blogs/:id/unlike', async (req, res) => {
    try {
      const idOrSlug = req.params.id;
      const idNum = Number(idOrSlug);
      let blogId: number | undefined;

      if (!Number.isNaN(idNum)) {
        blogId = idNum;
      } else {
        const blog = await getBlogBySlug(idOrSlug);
        blogId = blog?.id;
      }

      if (blogId === undefined) return res.status(404).json({ error: 'Not found' });
      const likes = await incrementBlogLikes(blogId, -1);
      if (likes === null) return res.status(404).json({ error: 'Not found' });
      return res.json({ success: true, likes });
    } catch (error) {
      console.error('Failed to unlike blog:', error);
      return res.status(500).json({ error: 'Failed to unlike blog' });
    }
  });

  /**
   * ─── SEO HTML INJECTION ─────────────────────────────────────────────────────
   * Inject per-page title, description, canonical, OG, Twitter Card, and
   * JSON-LD into the raw HTML template. This ensures Googlebot sees unique
   * metadata on EVERY page even before JavaScript executes — fixing the
   * "Duplicate without user-selected canonical" indexing issue.
   *
   * Works in BOTH dev and production modes.
   */
  const BASE_SITE_URL = 'https://blogistan.zemz.pro';

  interface SeoMeta {
    title: string;
    description: string;
    canonical: string;
    ogType?: string;
    ogImage?: string;
    jsonLd?: object[];
  }

  function escHtml(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function seoExcerpt(text: string, words = 30): string {
    const clean = text.replace(/[#*`>_~[\]]/g, '').replace(/\n+/g, ' ').trim();
    const parts = clean.split(/\s+/).slice(0, words);
    return parts.join(' ') + (clean.split(/\s+/).length > words ? '…' : '');
  }

  function injectSeoMeta(html: string, meta: SeoMeta): string {
    const safeTitle = escHtml(meta.title);
    const safeDesc = escHtml(meta.description);
    const ogType = meta.ogType || 'website';
    const ogImage = meta.ogImage || `${BASE_SITE_URL}/images/favicon.png`;

    // Replace <title>
    html = html.replace(/<title>[^<]*<\/title>/i, `<title>${safeTitle}</title>`);

    // Replace meta description
    html = html.replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`
    );

    // Replace OG tags
    html = html.replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:type" content="${ogType}" />`);
    html = html.replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${safeTitle}" />`);
    html = html.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${safeDesc}" />`);
    html = html.replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${meta.canonical}" />`);
    html = html.replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${ogImage}" />`);

    // Replace Twitter Card tags
    html = html.replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${safeTitle}" />`);
    html = html.replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${safeDesc}" />`);
    html = html.replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${ogImage}" />`);

    // Strip existing canonical and inject new one + JSON-LD
    html = html.replace(/<link\s+rel="canonical"[^>]*\/?>/gi, '');
    const canonicalTag = `<link rel="canonical" href="${meta.canonical}" />`;

    let jsonLdTags = '';
    if (meta.jsonLd && meta.jsonLd.length > 0) {
      meta.jsonLd.forEach(item => {
        jsonLdTags += `\n    <script type="application/ld+json">${JSON.stringify(item)}</script>`;
      });
    }

    html = html.replace('</head>', `  ${canonicalTag}${jsonLdTags}\n</head>`);
    return html;
  }

  // Static page SEO meta — matches the client-side useSeoHead calls
  const STATIC_PAGE_SEO: Record<string, { title: string; description: string }> = {
    '/':           { title: 'Blogistan — Educational Tech & Global Trends', description: 'Blogistan is your go-to source for educational technology, AI insights, and global trends. Expert articles by Zahid, reviewed by Zain.' },
    '/about':      { title: 'About Us — Blogistan', description: 'Learn about Blogistan, our mission, team, and the story behind the stories. AI-powered insights refined by humans.' },
    '/all':        { title: 'All Posts — Blogistan', description: 'Browse all articles on Blogistan. Filter by category to find tech, education, trends, sports and more.' },
    '/contact':    { title: 'Contact Us — Blogistan', description: 'Get in touch with the Blogistan team. We would love to hear from you.' },
    '/privacy':    { title: 'Privacy Policy — Blogistan', description: 'Read the Blogistan privacy policy. We prioritize your privacy and do not require registration or store personal data.' },
    '/disclaimer': { title: 'Disclaimer — Blogistan', description: 'Read the disclaimer for Blogistan. Information is provided for general informational and educational purposes only.' },
    '/feedback':   { title: 'Feedback — Blogistan', description: 'Share your feedback, suggestions, or bug reports with the Blogistan team. We review every message.' },
    '/authors':    { title: 'Meet the Authors — Blogistan', description: 'Meet Zain and Zahid, the authors behind Blogistan. Every post is written by Zahid and technically reviewed by Zain.' },
  };

  const AUTHOR_SEO: Record<string, { title: string; description: string }> = {
    'zain':  { title: 'Zain — Author at Blogistan', description: 'Zain is a digital strategist and technical lead at Blogistan, specialising in SEO architecture, AI-driven content systems, and web performance.' },
    'zahid': { title: 'Zahid — Author at Blogistan', description: 'Zahid is the lead content creator at Blogistan, crafting in-depth, research-backed articles across technology, business, education, and culture.' },
  };

  function buildPostSeoMeta(blog: any): SeoMeta {
    const identifier = blog.slug || String(blog.id);
    const canonical = `${BASE_SITE_URL}/post/${identifier}`;
    const title = `${blog.topic} — Blogistan`;
    const description = blog.content ? seoExcerpt(blog.content, 30) : blog.topic;
    const rawImage = blog.image_url || '';
    const ogImage = rawImage.startsWith('http') ? rawImage : rawImage ? `${BASE_SITE_URL}${rawImage.startsWith('/') ? '' : '/'}${rawImage}` : `${BASE_SITE_URL}/images/favicon.png`;
    const authorId = blog.author_id === null || blog.author_id === undefined ? 1 : Number(blog.author_id);
    const authorName = authorId === 0 ? 'Zain' : 'Zahid';
    const authorUrl = `${BASE_SITE_URL}/author/${authorId === 0 ? 'zain' : 'zahid'}`;

    return {
      title,
      description,
      canonical,
      ogType: 'article',
      ogImage,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: blog.topic,
          description,
          image: ogImage,
          datePublished: new Date(blog.created_at).toISOString(),
          dateModified: new Date(blog.created_at).toISOString(),
          url: canonical,
          mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
          author: { '@type': 'Person', name: authorName, url: authorUrl },
          publisher: {
            '@type': 'Organization',
            name: 'Blogistan',
            url: BASE_SITE_URL,
            logo: { '@type': 'ImageObject', url: `${BASE_SITE_URL}/images/favicon.png` },
          },
          ...(blog.category ? { keywords: blog.category.split(',').map((c: string) => c.trim()).join(', ') } : {}),
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Blogistan', item: BASE_SITE_URL },
            { '@type': 'ListItem', position: 2, name: blog.topic, item: canonical },
          ],
        },
      ],
    };
  }

  // ─── VITE / PRODUCTION SETUP ──────────────────────────────────────────────
  const distPath = path.resolve(process.cwd(), 'dist');
  let vite: Awaited<ReturnType<typeof createViteServer>> | null = null;
  let indexHtmlTemplate = '';

  const hasDist = await fs.stat(path.join(distPath, 'index.html')).then(() => true).catch(() => false);
  const isDev = process.env.NODE_ENV === 'development' || (process.env.NODE_ENV !== 'production' && !hasDist);

  if (isDev) {
    console.log('[Server] Running in DEVELOPMENT mode (Vite HMR enabled)');
    vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom', // 'custom' so we control HTML serving ourselves
    });
  } else {
    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.includes('/assets/')) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=3600');
        }
      }
    }));
    try {
      indexHtmlTemplate = await fs.readFile(path.join(distPath, 'index.html'), 'utf8');
    } catch (e) {
      console.warn('[SEO] Could not read dist/index.html:', e);
    }
  }

  /** Get the base HTML template — via Vite transform in dev, from dist in prod */
  async function getHtmlTemplate(url: string): Promise<string> {
    if (vite) {
      const rawHtml = await fs.readFile(path.resolve(process.cwd(), 'index.html'), 'utf-8');
      return vite.transformIndexHtml(url, rawHtml);
    }
    return indexHtmlTemplate;
  }

  /** Send HTML with proper headers */
  function sendSeoHtml(res: any, html: string, canonical?: string) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (canonical) {
      res.setHeader('Link', `<${canonical}>; rel="canonical"`);
    }
    res.send(html);
  }

  // ── Admin routes ────────────────────────────────────────────────────────────
  app.get(/^\/ai(\/.*)?$/, async (req: Request, res: Response) => {
    if (req.path === '/login' || req.path === '/ai/login') return; // handled above
    if (!isAdminAuthed(req)) return res.redirect('/ai/login');
    const html = await getHtmlTemplate(req.url);
    sendSeoHtml(res, html);
  });

  // ── Post pages: fetch blog, inject unique title/desc/OG/schema ─────────────
  app.get('/post/:slug', async (req: Request, res: Response) => {
    try {
      const slug = req.params.slug;
      const blogs = await getAllBlogs();
      const blog = blogs.find((b: any) => b.slug === slug) || null;
      let html = await getHtmlTemplate(req.url);

      if (blog) {
        const seoMeta = buildPostSeoMeta(blog);
        html = injectSeoMeta(html, seoMeta);
        
        // Build bundle to prevent CSR waterfall
        const toExcerpt = (text?: string | null, words: number = 40) => {
          if (!text) return '';
          const parts = text.split(/\\s+/);
          if (parts.length <= words) return text;
          return parts.slice(0, words).join(' ') + '...';
        };
        const toCard = (b: any) => ({
          id: b.id,
          slug: b.slug,
          topic: b.topic,
          category: b.category,
          image_url: b.image_url,
          created_at: b.created_at,
          likes: b.likes ?? 0,
          excerpt: toExcerpt(b.content, 24),
        });

        const latest = blogs.slice(0, 3).map(toCard);
        const readNext = blogs.filter((b: any) => b.id !== blog.id).slice(0, 3).map(toCard);
        const selectedCategories = blog.category
          ? blog.category.split(',').map((c: string) => c.trim().toUpperCase()).filter(Boolean)
          : [];
        const related = blogs
          .filter((b: any) => b.id !== blog.id)
          .filter((b: any) => {
            if (!b.category) return false;
            const cats = b.category.split(',').map((c: string) => c.trim().toUpperCase()).filter(Boolean);
            return cats.some((c: string) => selectedCategories.includes(c));
          })
          .slice(0, 3)
          .map(toCard);

        const initialBundle = {
          post: blog,
          latest,
          related,
          readNext
        };
        
        const initialDataScript = `<script>window.__INITIAL_POST_BUNDLE__ = ${JSON.stringify(initialBundle).replace(/</g, '\\u003c')};</script>`;
        html = html.replace('</body>', `  ${initialDataScript}\n</body>`);

        if (blog.image_url) {
          let lcpImage = blog.image_url;
          if (!lcpImage.startsWith('http') && !lcpImage.startsWith('/')) {
              lcpImage = '/' + lcpImage;
          }
          const preloadTag = `<link rel="preload" as="image" href="${lcpImage}" fetchpriority="high" />`;
          html = html.replace('</head>', `  ${preloadTag}\n</head>`);
          
          const skeletonHtml = `
<div id="ssr-skeleton" style="position: fixed; inset: 0; z-index: 99999; background: #ffffff; display: flex; flex-direction: column; overflow: hidden; transition: opacity 0.4s ease;">
  <div style="width: min(1200px, calc(100% - 24px)); height: 70px; margin: 16px auto 0 auto; border-radius: 25px; background: #f5f5f5; border: 1px solid #eaeaea;"></div>
  <div style="width: min(800px, calc(100% - 24px)); margin: 40px auto 0 auto; display: flex; flex-direction: column; gap: 20px; align-items: center;">
    <div style="width: 100%; aspect-ratio: 16/9; border-radius: 24px; overflow: hidden; background: #f5f5f5; position: relative;">
      <img src="${lcpImage}" style="width: 100%; height: 100%; object-fit: cover;" fetchpriority="high" decoding="sync" alt="" />
    </div>
    <div style="width: 80%; height: 40px; border-radius: 8px; background: #f5f5f5; margin-top: 20px;"></div>
    <div style="width: 100%; height: 20px; border-radius: 4px; background: #f5f5f5;"></div>
    <div style="width: 90%; height: 20px; border-radius: 4px; background: #f5f5f5;"></div>
    <div style="width: 95%; height: 20px; border-radius: 4px; background: #f5f5f5;"></div>
  </div>
</div>
          `;
          html = html.replace('<div id="root"></div>', `<div id="root"></div>\n${skeletonHtml}`);
        }

        sendSeoHtml(res, html, seoMeta.canonical);
      } else {
        const canonical = `${BASE_SITE_URL}/post/${slug}`;
        html = injectSeoMeta(html, {
          title: 'Post Not Found — Blogistan',
          description: 'The article you are looking for could not be found on Blogistan.',
          canonical,
        });
        sendSeoHtml(res, html, canonical);
      }
    } catch (err) {
      console.error('[SEO] Post page error:', err);
      const html = await getHtmlTemplate(req.url);
      sendSeoHtml(res, html);
    }
  });

  // ── Author pages ────────────────────────────────────────────────────────────
  app.get('/author/:slug', async (req: Request, res: Response) => {
    const slug = req.params.slug;
    const canonical = `${BASE_SITE_URL}/author/${slug}`;
    const authorSeo = AUTHOR_SEO[slug];
    let html = await getHtmlTemplate(req.url);
    html = injectSeoMeta(html, {
      title: authorSeo?.title || `${slug} — Blogistan`,
      description: authorSeo?.description || `Author profile on Blogistan.`,
      canonical,
      ogType: 'profile',
    });
    sendSeoHtml(res, html, canonical);
  });

  // ── Category pages ──────────────────────────────────────────────────────────
  app.get('/category/:cat', async (req: Request, res: Response) => {
    const cat = req.params.cat;
    const canonical = `${BASE_SITE_URL}/category/${encodeURIComponent(cat)}`;
    let html = await getHtmlTemplate(req.url);
    html = injectSeoMeta(html, {
      title: `${decodeURIComponent(cat)} Articles — Blogistan`,
      description: `Browse all ${decodeURIComponent(cat)} articles on Blogistan. Expert insights on the latest trends and developments.`,
      canonical,
    });
    sendSeoHtml(res, html, canonical);
  });

  // ── Static pages ────────────────────────────────────────────────────────────
  app.get(/^\/(about|all|contact|privacy|disclaimer|feedback|authors)$/, async (req: Request, res: Response) => {
    const canonical = `${BASE_SITE_URL}${req.path}`;
    const pageSeo = STATIC_PAGE_SEO[req.path];
    let html = await getHtmlTemplate(req.url);
    html = injectSeoMeta(html, {
      title: pageSeo?.title || `Blogistan`,
      description: pageSeo?.description || 'Blogistan — Educational Tech & Global Trends',
      canonical,
    });
    sendSeoHtml(res, html, canonical);
  });

  // ── Homepage ────────────────────────────────────────────────────────────────
  app.get('/', async (req: Request, res: Response) => {
    const canonical = `${BASE_SITE_URL}/`;
    const pageSeo = STATIC_PAGE_SEO['/'];
    let html = await getHtmlTemplate(req.url);
    
    // Inject initial data to prevent network waterfall
    let initialDataScript = '';
    let preloadTag = '';
    let skeletonHtml = '';
    try {
      const allBlogs = await getAllBlogs();
      const latestBlogs = allBlogs.slice(0, 8).map((b: any) => ({
        id: b.id,
        topic: b.topic,
        category: b.category,
        image_url: b.image_url,
        created_at: b.created_at,
        likes: b.likes ?? 0,
      }));
      
      initialDataScript = `<script>window.__INITIAL_BLOGS__ = ${JSON.stringify(latestBlogs).replace(/</g, '\\u003c')};</script>`;
      
      if (latestBlogs.length > 0 && latestBlogs[0].image_url) {
        let lcpImage = latestBlogs[0].image_url;
        if (!lcpImage.startsWith('http') && !lcpImage.startsWith('/')) {
            lcpImage = '/' + lcpImage;
        }
        preloadTag = `<link rel="preload" as="image" href="${lcpImage}" fetchpriority="high" />`;
        
        skeletonHtml = `
<div id="ssr-skeleton" style="position: fixed; inset: 0; z-index: 99999; background: #ffffff; display: flex; flex-direction: column; overflow: hidden; transition: opacity 0.4s ease;">
  <div style="width: min(1200px, calc(100% - 24px)); height: 70px; margin: 16px auto 0 auto; border-radius: 25px; background: #f5f5f5; border: 1px solid #eaeaea;"></div>
  <div style="width: min(1200px, calc(100% - 24px)); margin: 40px auto 0 auto; display: flex; gap: 40px;">
    <div style="flex: 2; width: 100%;">
      <div style="width: 100%; aspect-ratio: 4/3; border-radius: 24px; overflow: hidden; background: #f5f5f5;">
        <img src="${lcpImage}" style="width: 100%; height: 100%; object-fit: cover;" fetchpriority="high" decoding="sync" alt="" />
      </div>
    </div>
    <div style="flex: 1; display: none;" id="ssr-sidebar">
      <div style="width: 100%; height: 250px; border-radius: 24px; background: #f5f5f5;"></div>
    </div>
  </div>
  <style>
    @media (min-width: 1024px) { #ssr-sidebar { display: block !important; } }
  </style>
</div>
        `;
      }
    } catch (e) {
      console.error('[SEO] Error injecting initial blogs:', e);
    }
    
    html = injectSeoMeta(html, {
      title: pageSeo!.title,
      description: pageSeo!.description,
      canonical,
    });
    
    if (preloadTag) html = html.replace('</head>', `  ${preloadTag}\n</head>`);
    if (initialDataScript) html = html.replace('</body>', `  ${initialDataScript}\n</body>`);
    if (skeletonHtml) html = html.replace('<div id="root"></div>', `<div id="root"></div>\n${skeletonHtml}`);
    
    sendSeoHtml(res, html, canonical);
  });

  // ── Fallback: Vite HMR in dev, or generic canonical in prod ─────────────
  if (vite) {
    app.use(vite.middlewares);
  } else {
    app.get('*', async (req: Request, res: Response) => {
      const canonical = `${BASE_SITE_URL}${req.path}`;
      let html = await getHtmlTemplate(req.url);
      html = injectSeoMeta(html, {
        title: 'Blogistan — Educational Tech & Global Trends',
        description: 'Blogistan is your go-to source for educational technology, AI insights, and global trends.',
        canonical,
      });
      sendSeoHtml(res, html, canonical);
    });
  }

  // Start the server on the specified port.
  // Using 0.0.0.0 ensures it's accessible within containers and local networks.
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`To run locally with Laravel Herd or Node:`);
    console.log(`1. Ensure Node.js is installed.`);
    console.log(`2. Run 'npm install' to install dependencies.`);
    console.log(`3. Run 'npm run dev' to start the application.`);
  });
}

startServer();
console.log("GEMINI_API_KEY loaded:", !!process.env.GEMINI_API_KEY);