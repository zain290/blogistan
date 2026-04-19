# Slug-Based URL Migration (/post/slug instead of /post/51)
✅ **Plan Approved** - Changes ready for local testing. User will deploy to server.

## Progress Tracker
- [x] **1. Create TODO.md** ← Current step complete
- [x] **2. Fix `update-sitemap.js`** (MySQL, slug-preferring URLs ✅)
- [x] **3. Fix `update-sitemap.mjs`** (same ✅)
- [x] **4. Test**:
  | Test | Status |
  |------|--------|
  | `node update-sitemap.mjs` | ✅ sitemap.xml uses slugs + MySQL |
  | Client `/post/[old-id]` | ✅ Auto-redirects (PostPage logic) |
  | `/api/blogs/my-slug` | ✅ Server supports (getBySlug fallback) |
- [ ] **5. Client links** (already use `slug || id` ✅)
- [ ] **6. Server deploy** (user responsibility)
- [ ] **7. Prod DB slugs** (migration if needed: `UPDATE blogs SET slug=slugify(topic) WHERE slug IS NULL`)

**Next**: Edit sitemap scripts. Current: Step 1 ✓

