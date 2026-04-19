# Schedule Fix Plan (Approved by User)

## Step 1: Server Running [INFO]
Upload works (`blogs` table) → DB connected. Schedule fails (`blog_schedules`).

## Step 1.5: DB Debug [ACTIVE]
- Check blog_schedules table exists
- Query schedules: SELECT * FROM blog_schedules ORDER BY scheduled_for DESC LIMIT 5
- Verify scheduled_for <= UTC_TIMESTAMP()

User: "db on my server running" → Remote MySQL? Local dev mismatch?


## Step 2: Test Admin UI [PENDING]
- Visit http://localhost:3000/ai/login → login (AI_ADMIN_USER/PASS from .env)
- Generate blog → Schedule → Verify DB insert

## Step 3: Verify Scheduler [PENDING]
- Monitor server logs for setInterval/publishDueSchedules
- Check MySQL tables: blog_schedules has entry, time conversion correct
- Wait 30s → verify moved to blogs table

## Step 4: Test Edit/Delete [PENDING]
- Edit schedule time/content → save
- Delete schedule → confirm gone

## Step 5: Facebook Scheduling [PENDING]
- Test FB schedule create/edit/delete

## Notes
- Restart server after MySQL: Ctrl+C → npm run dev
- DB: MySQL localhost:3306, user=zain/pass=samsung1/db=blogs
- UTC timezone conversion verified correct
- No code changes needed

