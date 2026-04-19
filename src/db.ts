import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

// MySQL connection configuration (env-driven for local/production parity)
const dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  user: process.env.DB_USER || 'zain',
  password: process.env.DB_PASSWORD || 'samsung1',
  database: process.env.DB_NAME || 'blogs',
  port: Number(process.env.DB_PORT || 3306),
  socketPath: process.platform !== 'win32' ? (process.env.DB_SOCKET || undefined) : undefined,
  connectTimeout: 10000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
};

type BlogRow = {
  id?: number;
  schedule_id?: number | null;
  topic: string;
  slug?: string | null;
  content: string;
  seo_data: string;
  image_url?: string | null;
  category?: string | null;
  sources_json?: string | null;
  facebook_post_json?: string | null;
  likes?: number;
  created_at?: string;
};
type ScheduleRow = {
  id?: number;
  topic: string;
  slug?: string | null;
  content: string;
  seo_data: string;
  image_url?: string | null;
  category?: string | null;
  sources_json?: string | null;
  facebook_post_json?: string | null;
  likes?: number;
  scheduled_for: string;
  status?: 'scheduled' | 'published' | 'canceled';
  created_at?: string;
};
type FeedbackRow = {
  id?: number;
  name?: string | null;
  email?: string | null;
  message: string;
  created_at?: string;
};
type CrawlerSetRow = {
  id?: number;
  created_at?: string;
};
type CrawlerTopicRow = {
  id?: number;
  set_id: number;
  topic: string;
  variants_json: string;
  source?: string | null;
  created_at?: string;
};
type FacebookPostRow = {
  id?: number;
  title: string;
  text: string;
  hashtags_json: string;
  link?: string | null;
  image_url?: string | null;
  page_name?: string | null;
  created_at?: string;
};
type FacebookScheduleRow = {
  id?: number;
  title: string;
  text: string;
  hashtags_json: string;
  link?: string | null;
  image_url?: string | null;
  page_name?: string | null;
  scheduled_for: string;
  status?: 'scheduled' | 'published' | 'canceled';
  created_at?: string;
};

// Pool for MySQL connections
let pool: mysql.Pool | null = null;

function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      ...dbConfig,
      waitForConnections: true,
      connectionLimit: Number(process.env.DB_POOL_SIZE || 10),
      queueLimit: 0,
      multipleStatements: false,
    });
  }
  return pool;
}

export function slugify(text: string) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')     // Replace spaces with -
    .replace(/[^\w-]+/g, '')  // Remove all non-word chars
    .replace(/--+/g, '-')     // Replace multiple - with single -
    .replace(/^-+/, '')       // Trim - from start of text
    .replace(/-+$/, '');      // Trim - from end of text
}

async function initDatabase() {
  const pool = getPool();
  
  // Create the blogs table if it doesn't exist
  // Note: Using LONGTEXT for image_url to support base64 image data from Gemini AI
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS blogs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      schedule_id INT NULL,
      topic TEXT NOT NULL,
      slug TEXT NULL,
      content TEXT NOT NULL,
      seo_data TEXT NOT NULL,
      image_url LONGTEXT,
      category TEXT,
      sources_json LONGTEXT,
      facebook_post_json LONGTEXT,
      likes INT NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
    \`);

    await pool.execute(\`
    CREATE TABLE IF NOT EXISTS blog_schedules (
      id INT AUTO_INCREMENT PRIMARY KEY,
      topic TEXT NOT NULL,
      slug TEXT NULL,
      content TEXT NOT NULL,
      seo_data TEXT NOT NULL,
      image_url LONGTEXT,
      category TEXT,
      sources_json LONGTEXT,
      facebook_post_json LONGTEXT,
      likes INT NOT NULL DEFAULT 0,
      scheduled_for DATETIME NOT NULL,
      status ENUM('scheduled','published','canceled') NOT NULL DEFAULT 'scheduled',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_schedule_slug (slug)
    )
  `);

  try {
    await pool.execute(`ALTER TABLE blogs MODIFY COLUMN slug TEXT NULL`);
    console.log('Updated slug column to TEXT in blogs');
  } catch (e: any) {
    console.log('Slug column update skipped for blogs:', e.message);
  }

  try {
    await pool.execute(`ALTER TABLE blog_schedules MODIFY COLUMN slug TEXT NULL`);
    console.log('Updated slug column to TEXT in blog_schedules');
  } catch (e: any) {
    console.log('Slug column update skipped for blog_schedules:', e.message);
  }

  // Migration: Populate slugs for existing blogs if they are null
  try {
    const [rows] = await pool.execute<mysql.RowDataPacket[]>('SELECT id, topic FROM blogs WHERE slug IS NULL');
    for (const row of rows) {
      const slug = slugify(row.topic);
      await pool.execute('UPDATE blogs SET slug = ? WHERE id = ?', [slug, row.id]);
    }
    if (rows.length > 0) console.log(`Populated slugs for ${rows.length} existing blogs`);
  } catch (e: any) {
    console.warn('Failed to populate missing slugs for blogs:', e.message);
  }

  // Migration: Populate slugs for existing schedules if they are null
  try {
    const [rows] = await pool.execute<mysql.RowDataPacket[]>('SELECT id, topic FROM blog_schedules WHERE slug IS NULL');
    for (const row of rows) {
      const slug = slugify(row.topic);
      await pool.execute('UPDATE blog_schedules SET slug = ? WHERE id = ?', [slug, row.id]);
    }
    if (rows.length > 0) console.log(`Populated slugs for ${rows.length} existing schedules`);
  } catch (e: any) {
    console.warn('Failed to populate missing slugs for blog_schedules:', e.message);
  }

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS feedback_messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name TEXT,
      email TEXT,
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS crawler_topic_sets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS crawler_topics (
      id INT AUTO_INCREMENT PRIMARY KEY,
      set_id INT NOT NULL,
      topic TEXT NOT NULL,
      variants_json LONGTEXT NOT NULL,
      source TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_crawler_set_id (set_id),
      CONSTRAINT fk_crawler_set FOREIGN KEY (set_id)
        REFERENCES crawler_topic_sets(id)
        ON DELETE CASCADE
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS facebook_posts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title TEXT NOT NULL,
      text LONGTEXT NOT NULL,
      hashtags_json LONGTEXT NOT NULL,
      link TEXT,
      image_url LONGTEXT,
      page_name TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS facebook_post_schedules (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title TEXT NOT NULL,
      text LONGTEXT NOT NULL,
      hashtags_json LONGTEXT NOT NULL,
      link TEXT,
      image_url LONGTEXT,
      page_name TEXT,
      scheduled_for DATETIME NOT NULL,
      status ENUM('scheduled','published','canceled') NOT NULL DEFAULT 'scheduled',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  // Also try to alter the column if it exists with old type (TEXT) - handles existing tables
  try {
    await pool.execute(`ALTER TABLE blogs MODIFY image_url LONGTEXT`);
    console.log('Updated image_url column to LONGTEXT');
  } catch (e: any) {
    // Ignore error if column is already LONGTEXT or table doesn't exist yet
    if (e.code !== 'ER_BAD_FIELD_ERROR' && !e.message?.includes('LONGTEXT')) {
      console.log('Column update skipped (may already be LONGTEXT):', e.message);
    }
  }

  try {
    await pool.execute(`ALTER TABLE blogs ADD COLUMN likes INT NOT NULL DEFAULT 0`);
    console.log('Added likes column to blogs');
  } catch (e: any) {
    if (e.code !== 'ER_DUP_FIELDNAME') {
      console.log('Likes column update skipped:', e.message);
    }
  }

  try {
    await pool.execute(`ALTER TABLE blogs ADD COLUMN sources_json LONGTEXT`);
    console.log('Added sources_json column to blogs');
  } catch (e: any) {
    if (e.code !== 'ER_DUP_FIELDNAME') {
      console.log('sources_json column update skipped:', e.message);
    }
  }

  try {
    await pool.execute(`ALTER TABLE blogs ADD COLUMN facebook_post_json LONGTEXT`);
    console.log('Added facebook_post_json column to blogs');
  } catch (e: any) {
    if (e.code !== 'ER_DUP_FIELDNAME') {
      console.log('facebook_post_json column update skipped:', e.message);
    }
  }

  try {
    await pool.execute(`ALTER TABLE blogs ADD COLUMN schedule_id INT NULL`);
    console.log('Added schedule_id column to blogs');
  } catch (e: any) {
    if (e.code !== 'ER_DUP_FIELDNAME') {
      console.log('schedule_id column update skipped:', e.message);
    }
  }

  try {
    await pool.execute(`ALTER TABLE blog_schedules ADD COLUMN likes INT NOT NULL DEFAULT 0`);
    console.log('Added likes column to blog_schedules');
  } catch (e: any) {
    if (e.code !== 'ER_DUP_FIELDNAME') {
      console.log('Schedule likes column update skipped:', e.message);
    }
  }

  try {
    await pool.execute(`ALTER TABLE blog_schedules ADD COLUMN sources_json LONGTEXT`);
    console.log('Added sources_json column to blog_schedules');
  } catch (e: any) {
    if (e.code !== 'ER_DUP_FIELDNAME') {
      console.log('sources_json column update skipped:', e.message);
    }
  }

  try {
    await pool.execute(`ALTER TABLE blog_schedules ADD COLUMN facebook_post_json LONGTEXT`);
    console.log('Added facebook_post_json column to blog_schedules');
  } catch (e: any) {
    if (e.code !== 'ER_DUP_FIELDNAME') {
      console.log('facebook_post_json column update skipped:', e.message);
    }
  }
  
  console.log('MySQL database initialized');
}

// Initialize database on module load
initDatabase().catch(err => {
  console.error('Failed to initialize MySQL database:', err);
});

// Cache for blogs
let blogsCache: BlogRow[] | null = null;
let blogByIdCache: Map<number, BlogRow> | null = null;

function buildIdMap(rows: BlogRow[]) {
  const map = new Map<number, BlogRow>();
  for (const row of rows) {
    if (typeof row.id === 'number') {
      map.set(row.id, row);
    }
  }
  return map;
}

async function hydrateCacheFromDatabase() {
  if (blogsCache && blogByIdCache) return;
  
  const pool = getPool();
  const [rows] = await pool.execute<mysql.RowDataPacket[]>('SELECT * FROM blogs ORDER BY created_at DESC');
  blogsCache = rows as BlogRow[];
  blogByIdCache = buildIdMap(rows as BlogRow[]);
}

export async function warmBlogCache() {
  await hydrateCacheFromDatabase();
}

export async function getAllBlogs() {
  await hydrateCacheFromDatabase();
  return blogsCache!;
}

export async function getBlogsAdminPage(limit: number, offset: number = 0) {
  const pool = getPool();
  const safeLimit = Math.max(0, Math.min(Math.trunc(limit), 200));
  const safeOffset = Math.max(0, Math.trunc(offset));
  const [rows] = await pool.execute<mysql.RowDataPacket[]>(
    `SELECT id, slug, topic, category, image_url, created_at, likes, facebook_post_json
     FROM blogs
     ORDER BY created_at DESC
     LIMIT ${safeLimit} OFFSET ${safeOffset}`
  );
  return rows as BlogRow[];
}

export async function getBlogById(id: number) {
  await hydrateCacheFromDatabase();
  const fromCache = blogByIdCache!.get(id);
  if (fromCache) return fromCache;
  return null;
}

export async function getBlogBySlug(slug: string) {
  await hydrateCacheFromDatabase();
  if (blogsCache) {
    return blogsCache.find(b => b.slug === slug) || null;
  }
  return null;
}

export async function insertBlog(row: BlogRow) {
  const pool = getPool();
  const slug = row.slug || slugify(row.topic);
  const [result] = await pool.execute<mysql.ResultSetHeader>(
    'INSERT INTO blogs (topic, slug, content, seo_data, image_url, category, sources_json, facebook_post_json, likes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [row.topic, slug, row.content, row.seo_data, row.image_url || null, row.category || null, row.sources_json || null, row.facebook_post_json || null, row.likes ?? 0]
  );
  
  const insertedId = Number(result.insertId);

  // Keep memory cache in sync after insert
  if (blogsCache && blogByIdCache) {
    const [rows] = await pool.execute<mysql.RowDataPacket[]>('SELECT * FROM blogs WHERE id = ?', [insertedId]);
    if (rows.length > 0) {
      const insertedRow = rows[0] as BlogRow;
      blogsCache.unshift(insertedRow);
      blogByIdCache.set(insertedId, insertedRow);
    }
  }

  return insertedId;
}

export async function deleteBlogById(id: number) {
  const pool = getPool();
  const [result] = await pool.execute<mysql.ResultSetHeader>('DELETE FROM blogs WHERE id = ?', [id]);

  if (blogsCache && blogByIdCache) {
    blogsCache = blogsCache.filter((row) => row.id !== id);
    blogByIdCache.delete(id);
  }

  return result.affectedRows > 0;
}

export async function updateBlogById(id: number, row: BlogRow) {
  const pool = getPool();
  const slug = row.slug || slugify(row.topic);
  const [result] = await pool.execute<mysql.ResultSetHeader>(
    'UPDATE blogs SET topic = ?, slug = ?, content = ?, seo_data = ?, image_url = ?, category = ?, sources_json = ?, facebook_post_json = ?, likes = COALESCE(?, likes) WHERE id = ?',
    [row.topic, slug, row.content, row.seo_data, row.image_url || null, row.category || null, row.sources_json || null, row.facebook_post_json || null, row.likes ?? null, id]
  );

  if (blogsCache && blogByIdCache) {
    const [rows] = await pool.execute<mysql.RowDataPacket[]>('SELECT * FROM blogs WHERE id = ?', [id]);
    if (rows.length > 0) {
      const updatedRow = rows[0] as BlogRow;
      blogsCache = blogsCache.map((r) => (r.id === id ? updatedRow : r));
      blogByIdCache.set(id, updatedRow);
    }
  }

  return result.affectedRows > 0;
}

export async function insertSchedule(row: ScheduleRow) {
  const pool = getPool();
  const slug = row.slug || slugify(row.topic);
  const [result] = await pool.execute<mysql.ResultSetHeader>(
    'INSERT INTO blog_schedules (topic, slug, content, seo_data, image_url, category, sources_json, facebook_post_json, likes, scheduled_for, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [row.topic, slug, row.content, row.seo_data, row.image_url || null, row.category || null, row.sources_json || null, row.facebook_post_json || null, row.likes ?? 0, row.scheduled_for, row.status || 'scheduled']
  );
  return Number(result.insertId);
}

export async function insertFeedback(row: FeedbackRow) {
  const pool = getPool();
  const [result] = await pool.execute<mysql.ResultSetHeader>(
    'INSERT INTO feedback_messages (name, email, message) VALUES (?, ?, ?)',
    [row.name || null, row.email || null, row.message]
  );
  return Number(result.insertId);
}

export async function getAllFeedback() {
  const pool = getPool();
  const [rows] = await pool.execute<mysql.RowDataPacket[]>(
    'SELECT * FROM feedback_messages ORDER BY created_at DESC'
  );
  return rows as FeedbackRow[];
}

export async function insertCrawlerSet(topics: Array<{ topic: string; variants: string[]; source?: string | null }>) {
  const pool = getPool();
  const [setResult] = await pool.execute<mysql.ResultSetHeader>(
    'INSERT INTO crawler_topic_sets () VALUES ()'
  );
  const setId = Number(setResult.insertId);

  if (topics.length > 0) {
    const values: any[] = [];
    const placeholders = topics
      .map(() => '(?, ?, ?, ?)')
      .join(',');
    for (const item of topics) {
      values.push(setId);
      values.push(item.topic);
      values.push(JSON.stringify(item.variants || []));
      values.push(item.source || null);
    }
    await pool.execute(
      `INSERT INTO crawler_topics (set_id, topic, variants_json, source) VALUES ${placeholders}`,
      values
    );
  }

  return setId;
}

export async function getCrawlerSets() {
  const pool = getPool();
  const [setRows] = await pool.execute<mysql.RowDataPacket[]>(
    'SELECT id, created_at FROM crawler_topic_sets ORDER BY created_at DESC'
  );
  const sets = setRows as CrawlerSetRow[];
  if (sets.length === 0) return [];

  const ids = sets.map((s) => s.id).filter((id): id is number => typeof id === 'number');
  const placeholders = ids.map(() => '?').join(',');
  const [topicRows] = await pool.execute<mysql.RowDataPacket[]>(
    `SELECT id, set_id, topic, variants_json, source, created_at
     FROM crawler_topics
     WHERE set_id IN (${placeholders})
     ORDER BY id ASC`,
    ids
  );
  const topics = topicRows as CrawlerTopicRow[];
  const bySet = new Map<number, CrawlerTopicRow[]>();
  for (const topic of topics) {
    if (!bySet.has(topic.set_id)) bySet.set(topic.set_id, []);
    bySet.get(topic.set_id)!.push(topic);
  }
  return sets.map((set) => ({
    id: set.id!,
    created_at: set.created_at,
    topics: (bySet.get(set.id!) || []).map((t) => ({
      id: t.id!,
      topic: t.topic,
      variants: JSON.parse(t.variants_json || '[]'),
      source: t.source || null,
    })),
  }));
}

export async function deleteCrawlerSet(id: number) {
  const pool = getPool();
  const [result] = await pool.execute<mysql.ResultSetHeader>(
    'DELETE FROM crawler_topic_sets WHERE id = ?',
    [id]
  );
  return result.affectedRows > 0;
}

export async function insertFacebookPost(row: FacebookPostRow) {
  const pool = getPool();
  const [result] = await pool.execute<mysql.ResultSetHeader>(
    'INSERT INTO facebook_posts (title, text, hashtags_json, link, image_url, page_name) VALUES (?, ?, ?, ?, ?, ?)',
    [row.title, row.text, row.hashtags_json, row.link || null, row.image_url || null, row.page_name || null]
  );
  return Number(result.insertId);
}

export async function getFacebookPosts(limit?: number, offset: number = 0) {
  const pool = getPool();
  const safeOffset = Math.max(0, Math.trunc(offset));
  if (typeof limit === 'number') {
    const safeLimit = Math.max(0, Math.min(Math.trunc(limit), 200));
    const [rows] = await pool.execute<mysql.RowDataPacket[]>(
      `SELECT * FROM facebook_posts ORDER BY created_at DESC LIMIT ${safeLimit} OFFSET ${safeOffset}`
    );
    return rows as FacebookPostRow[];
  }
  const [rows] = await pool.execute<mysql.RowDataPacket[]>(
    'SELECT * FROM facebook_posts ORDER BY created_at DESC'
  );
  return rows as FacebookPostRow[];
}

export async function getFacebookSchedules(limit?: number, offset: number = 0) {
  const pool = getPool();
  const safeOffset = Math.max(0, Math.trunc(offset));
  if (typeof limit === 'number') {
    const safeLimit = Math.max(0, Math.min(Math.trunc(limit), 200));
    const [rows] = await pool.execute<mysql.RowDataPacket[]>(
      `SELECT * FROM facebook_post_schedules WHERE status IN ('scheduled','published') ORDER BY scheduled_for DESC LIMIT ${safeLimit} OFFSET ${safeOffset}`
    );
    return rows as FacebookScheduleRow[];
  }
  const [rows] = await pool.execute<mysql.RowDataPacket[]>(
    "SELECT * FROM facebook_post_schedules WHERE status IN ('scheduled','published') ORDER BY scheduled_for DESC"
  );
  return rows as FacebookScheduleRow[];
}

export async function insertFacebookSchedule(row: FacebookScheduleRow) {
  const pool = getPool();
  const [result] = await pool.execute<mysql.ResultSetHeader>(
    'INSERT INTO facebook_post_schedules (title, text, hashtags_json, link, image_url, page_name, scheduled_for, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [row.title, row.text, row.hashtags_json, row.link || null, row.image_url || null, row.page_name || null, row.scheduled_for, row.status || 'scheduled']
  );
  return Number(result.insertId);
}

export async function updateFacebookScheduleById(id: number, row: Partial<FacebookScheduleRow>) {
  const pool = getPool();
  const fields: string[] = [];
  const values: any[] = [];
  const add = (key: keyof FacebookScheduleRow, value: any) => {
    if (value === undefined) return;
    fields.push(`${key} = ?`);
    values.push(value);
  };
  add('title', row.title);
  add('text', row.text);
  add('hashtags_json', row.hashtags_json);
  add('link', row.link);
  add('image_url', row.image_url);
  add('page_name', row.page_name);
  add('scheduled_for', row.scheduled_for);
  add('status', row.status);
  if (fields.length === 0) return false;
  values.push(id);
  const [result] = await pool.execute<mysql.ResultSetHeader>(
    `UPDATE facebook_post_schedules SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
  return result.affectedRows > 0;
}

export async function deleteFacebookScheduleById(id: number) {
  const pool = getPool();
  const [result] = await pool.execute<mysql.ResultSetHeader>('DELETE FROM facebook_post_schedules WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

export async function publishDueFacebookSchedules(
  onPublish?: (entry: FacebookScheduleRow) => Promise<void>
) {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute<mysql.RowDataPacket[]>(
      "SELECT * FROM facebook_post_schedules WHERE status = 'scheduled' AND (scheduled_for <= NOW() OR scheduled_for <= UTC_TIMESTAMP()) ORDER BY scheduled_for ASC FOR UPDATE"
    );
    const due = rows as FacebookScheduleRow[];
    if (due.length > 0) {
      console.log(`[FB Scheduler] Found ${due.length} due Facebook schedules.`);
    }
    for (const entry of due) {
      console.log(`[FB Scheduler] Publishing Facebook post: "${entry.title}"`);
      if (onPublish) {
        try {
          await onPublish(entry);
        } catch (err) {
          console.warn('Facebook schedule publish failed, leaving scheduled row:', err);
          continue;
        }
      }
      await conn.execute(
        'INSERT INTO facebook_posts (title, text, hashtags_json, link, image_url, page_name) VALUES (?, ?, ?, ?, ?, ?)',
        [entry.title, entry.text, entry.hashtags_json, entry.link || null, entry.image_url || null, entry.page_name || null]
      );
      await conn.execute("DELETE FROM facebook_post_schedules WHERE id = ?", [entry.id!]);
    }
    await conn.commit();
    return due.length;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function purgePublishedFacebookSchedules() {
  const pool = getPool();
  await pool.execute("DELETE FROM facebook_post_schedules WHERE status = 'published'");
}

export async function getAllSchedules() {
  const pool = getPool();
  const [rows] = await pool.execute<mysql.RowDataPacket[]>(
    "SELECT * FROM blog_schedules WHERE status IN ('scheduled','published') ORDER BY scheduled_for DESC"
  );
  return rows as ScheduleRow[];
}

export async function getSchedulesAdminPage(limit: number, offset: number = 0) {
  const pool = getPool();
  const safeLimit = Math.max(0, Math.min(Math.trunc(limit), 200));
  const safeOffset = Math.max(0, Math.trunc(offset));
  const [rows] = await pool.execute<mysql.RowDataPacket[]>(
    `SELECT id, slug, topic, category, scheduled_for, status, created_at
     FROM blog_schedules
     WHERE status IN ('scheduled','published')
     ORDER BY scheduled_for DESC
     LIMIT ${safeLimit} OFFSET ${safeOffset}`
  );
  return rows as ScheduleRow[];
}

export async function getScheduleById(id: number) {
  const pool = getPool();
  const [rows] = await pool.execute<mysql.RowDataPacket[]>(
    'SELECT * FROM blog_schedules WHERE id = ?',
    [id]
  );
  if (rows.length === 0) return null;
  return rows[0] as ScheduleRow;
}

export async function updateScheduleById(id: number, row: Partial<ScheduleRow>) {
  const pool = getPool();
  const fields: string[] = [];
  const values: any[] = [];
  const add = (key: keyof ScheduleRow, value: any) => {
    if (value === undefined) return;
    fields.push(`${key} = ?`);
    values.push(value);
  };
  add('topic', row.topic);
  if (row.topic) {
    add('slug', row.slug || slugify(row.topic));
  } else if (row.slug) {
    add('slug', row.slug);
  }
  add('content', row.content);
  add('seo_data', row.seo_data);
  add('image_url', row.image_url);
  add('category', row.category);
  add('sources_json', row.sources_json);
  add('facebook_post_json', row.facebook_post_json);
  add('likes', row.likes);
  add('scheduled_for', row.scheduled_for);
  add('status', row.status);
  if (fields.length === 0) return false;
  values.push(id);
  const [result] = await pool.execute<mysql.ResultSetHeader>(
    `UPDATE blog_schedules SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
  return result.affectedRows > 0;
}

export async function deleteScheduleById(id: number) {
  const pool = getPool();
  const [result] = await pool.execute<mysql.ResultSetHeader>('DELETE FROM blog_schedules WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

export async function publishDueSchedules(
  mapImageUrl?: (entry: ScheduleRow) => Promise<string | null> | string | null
) {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // Using both local NOW() and UTC comparison to be safe across server configurations
    const [rows] = await conn.execute<mysql.RowDataPacket[]>(
      "SELECT * FROM blog_schedules WHERE status = 'scheduled' AND (scheduled_for <= NOW() OR scheduled_for <= UTC_TIMESTAMP()) ORDER BY scheduled_for ASC FOR UPDATE"
    );
    const due = rows as ScheduleRow[];
    if (due.length > 0) {
      console.log(`[Scheduler] Found ${due.length} due schedules to publish.`);
    }
    const publishedEntries: ScheduleRow[] = [];
    for (const entry of due) {
      console.log(`[Scheduler] Processing: "${entry.topic}" (ID: ${entry.id})`);
      let mappedImageUrl = entry.image_url || null;
      let mappedFacebookPost = entry.facebook_post_json || null;
      const slug = entry.slug || slugify(entry.topic);
      
      if (mapImageUrl) {
        try {
          mappedImageUrl = await mapImageUrl(entry);
        } catch (err) {
          console.warn('[Scheduler] Image mapping failed, using original:', err);
        }
      }

      if (mappedFacebookPost) {
        try {
          const parsed = JSON.parse(mappedFacebookPost);
          if (parsed && typeof parsed === 'object') {
            parsed.imageUrl = mappedImageUrl || parsed.imageUrl;
            mappedFacebookPost = JSON.stringify(parsed);
            
            // Also insert into facebook_posts table so it shows up in history
            console.log(`[Scheduler] Inserting Facebook post record for "${entry.topic}"`);
            await conn.execute(
              'INSERT INTO facebook_posts (title, text, hashtags_json, link, image_url, page_name) VALUES (?, ?, ?, ?, ?, ?)',
              [
                entry.topic, 
                parsed.text || '', 
                JSON.stringify(parsed.hashtags || []), 
                parsed.link || null, 
                parsed.imageUrl || null, 
                parsed.pageName || 'Blogistan'
              ]
            );
          }
        } catch (fbErr) {
          console.error('[Scheduler] Failed to process/save Facebook post data:', fbErr);
        }
      }

      console.log(`[Scheduler] Inserting blog record for "${entry.topic}"`);
      const [result] = await conn.execute<mysql.ResultSetHeader>(
        'INSERT INTO blogs (schedule_id, topic, slug, content, seo_data, image_url, category, sources_json, facebook_post_json, likes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [entry.id ?? null, entry.topic, slug, entry.content, entry.seo_data, mappedImageUrl, entry.category || null, entry.sources_json || null, mappedFacebookPost || null, entry.likes ?? 0]
      );
      
      const publishedEntry = { ...entry, image_url: mappedImageUrl, facebook_post_json: mappedFacebookPost, slug };
      (publishedEntry as any).new_blog_id = result.insertId;
      publishedEntries.push(publishedEntry);

      if (blogsCache && blogByIdCache) {
        const insertedId = Number(result.insertId);
        const [rowsAfter] = await conn.execute<mysql.RowDataPacket[]>('SELECT * FROM blogs WHERE id = ?', [insertedId]);
        if (rowsAfter.length > 0) {
          const insertedRow = rowsAfter[0] as BlogRow;
          blogsCache.unshift(insertedRow);
          blogByIdCache.set(insertedId, insertedRow);
        }
      }

      const scheduleId = entry.id;
      if (scheduleId === undefined) {
        throw new Error('Scheduled entry missing id');
      }
      console.log(`[Scheduler] Deleting queue entry ${scheduleId}`);
      await conn.execute("DELETE FROM blog_schedules WHERE id = ?", [scheduleId]);
      console.log(`[Scheduler] Successfully published "${entry.topic}"`);
    }
    await conn.commit();
    return publishedEntries;
  } catch (err) {
    await conn.rollback();
    console.error('[Scheduler] CRITICAL ERROR during publish cycle:', err);
    throw err;
  } finally {
    conn.release();
  }
}

export async function purgePublishedSchedules() {
  const pool = getPool();
  await pool.execute("DELETE FROM blog_schedules WHERE status = 'published'");
}

export async function close() {
  if (pool) {
    await pool.end();
    pool = null;
    blogsCache = null;
    blogByIdCache = null;
  }
}

export const DB_PATH = `MySQL: ${dbConfig.host || '127.0.0.1'}:${dbConfig.port || 3306}/${dbConfig.database || 'blogs'}`;

export async function incrementBlogLikes(id: number, delta: number = 1) {
  const pool = getPool();
  await pool.execute<mysql.ResultSetHeader>(
    'UPDATE blogs SET likes = GREATEST(likes + ?, 0) WHERE id = ?',
    [delta, id]
  );
  const [rows] = await pool.execute<mysql.RowDataPacket[]>('SELECT likes FROM blogs WHERE id = ?', [id]);
  if (rows.length === 0) return null;
  const likes = Number(rows[0].likes || 0);

  if (blogsCache && blogByIdCache) {
    const cached = blogByIdCache.get(id);
    if (cached) {
      cached.likes = likes;
      blogsCache = blogsCache.map((r) => (r.id === id ? { ...r, likes } : r));
      blogByIdCache.set(id, { ...cached, likes });
    }
  }

  return likes;
}
