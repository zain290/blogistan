import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import type sharpType from "sharp";

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || "127.0.0.1",
  user: process.env.DB_USER || "zain",
  password: process.env.DB_PASSWORD || "samsung1",
  database: process.env.DB_NAME || "blogs",
  port: Number(process.env.DB_PORT || 3306),
  socketPath: process.env.DB_SOCKET || undefined,
  connectTimeout: 10000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
};

const UPLOADS_DIR = path.resolve(process.cwd(), "public", "uploads");
const UPLOADS_PUBLIC_PREFIX = "/uploads/";

async function ensureUploadsDir() {
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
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

async function storeImageFromBase64(input: string, label: string) {
  const extracted = extractBase64Payload(input);
  if (!extracted) return null;

  await ensureUploadsDir();
  const buffer = Buffer.from(extracted.data, "base64");
  if (!buffer.length) return null;

  const sharp = (await import("sharp")).default as typeof sharpType;

  const safeLabel = label.replace(/[^a-zA-Z0-9-_]+/g, "-").slice(0, 24) || "blog";
  const filename = `${safeLabel}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.webp`;
  const outputPath = path.join(UPLOADS_DIR, filename);

  await sharp(buffer)
    .rotate()
    .resize({ width: 1200, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(outputPath);

  return `${UPLOADS_PUBLIC_PREFIX}${filename}`;
}

async function migrateTable(conn: mysql.Connection, table: string) {
  const [rows] = await conn.execute<mysql.RowDataPacket[]>(
    `SELECT id, image_url FROM ${table} WHERE image_url IS NOT NULL AND image_url != ''`
  );

  let migrated = 0;
  let skipped = 0;
  let failed = 0;

  for (const row of rows) {
    const id = Number(row.id);
    const imageUrl = String(row.image_url || "");
    if (!looksLikeBase64(imageUrl)) {
      skipped += 1;
      continue;
    }
    try {
      const stored = await storeImageFromBase64(imageUrl, `${table}-${id}`);
      if (!stored) {
        skipped += 1;
        continue;
      }
      await conn.execute(
        `UPDATE ${table} SET image_url = ? WHERE id = ?`,
        [stored, id]
      );
      migrated += 1;
      if (migrated % 10 === 0) {
        console.log(`[${table}] Migrated ${migrated}/${rows.length}...`);
      }
    } catch (err) {
      failed += 1;
      console.error(`[${table}] Failed for id ${id}:`, err);
    }
  }

  return { migrated, skipped, failed, total: rows.length };
}

async function run() {
  console.log("Starting image migration...");
  await ensureUploadsDir();
  const conn = await mysql.createConnection(dbConfig);
  try {
    const blogResult = await migrateTable(conn, "blogs");
    const scheduleResult = await migrateTable(conn, "blog_schedules");

    console.log("Migration complete.");
    console.log("blogs:", blogResult);
    console.log("blog_schedules:", scheduleResult);
  } finally {
    await conn.end();
  }
}

run().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
