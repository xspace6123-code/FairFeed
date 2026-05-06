# ⚙️ BACKEND.md — FairFeed
### Stack: Next.js 14 API Routes · Supabase (PostgreSQL + Realtime + Storage + Auth) · Edge Functions

---

## System Architecture

```
┌──────────────────────────────────────────────────────────┐
│                     USER BROWSER                          │
│                                                           │
│   Next.js 14 App Router (React Server + Client)          │
│   Tailwind · Recharts · Lucide · react-hot-toast         │
│   scorer.js  timeDecay.js  cohortBucket.js               │
└───────────────────────┬──────────────────────────────────┘
                        │ HTTPS
          ┌─────────────┴──────────────┐
          │                            │
          ▼                            ▼
┌─────────────────┐          ┌─────────────────────┐
│  SUPABASE AUTH  │          │  NEXT.JS API ROUTES  │
│                 │          │  /api/posts          │
│ Session mgmt    │          │  /api/engage         │
│ Role assignment │          │  /api/score          │
│ JWT tokens      │          │  /api/simulate       │
│ Middleware      │          └──────────┬──────────┘
└─────────────────┘                     │
                                        ▼
┌──────────────────────────────────────────────────────────┐
│                      SUPABASE                             │
│                                                           │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐  │
│  │ PostgreSQL  │  │  Realtime    │  │    Storage     │  │
│  │             │  │              │  │                │  │
│  │ users       │  │ posts        │  │ post-media/    │  │
│  │ posts       │  │ channel      │  │ avatars/       │  │
│  │ engagements │  │              │  │                │  │
│  │ comments    │  │ WebSocket    │  │ Max 50MB/file  │  │
│  │ policy_     │  │ broadcasts   │  │ jpg/png/mp4    │  │
│  │ configs     │  │ on score     │  │                │  │
│  │             │  │ update       │  │                │  │
│  └─────────────┘  └──────────────┘  └────────────────┘  │
│                                                           │
│  ┌──────────────────────────────────────────────────┐    │
│  │              EDGE FUNCTIONS (cron)               │    │
│  │                                                  │    │
│  │  score-runner   → runs every 5 mins              │    │
│  │  trend-detector → runs every 1 min               │    │
│  └──────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────┘
                        │
                        ▼
┌──────────────────────────────────────────────────────────┐
│                  DEPLOYMENT                               │
│  Vercel (Next.js hosting + Edge runtime)                 │
│  Supabase Cloud (free tier)                              │
│  Supabase Auth (included in project)                    │
└──────────────────────────────────────────────────────────┘
```

---

## Database Schema (Full SQL)

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────
-- USERS
-- ─────────────────────────────────────────
CREATE TABLE users (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email       text UNIQUE NOT NULL,
  username    text UNIQUE NOT NULL,
  role        text DEFAULT 'creator'
              CHECK (role IN ('creator','admin')),
  avatar_url  text,
  created_at  timestamp DEFAULT now()
);

-- ─────────────────────────────────────────
-- POSTS
-- ─────────────────────────────────────────
CREATE TABLE posts (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid REFERENCES users(id) ON DELETE CASCADE,
  content          text NOT NULL,
  media_url        text,
  likes_count      integer DEFAULT 0,
  comments_count   integer DEFAULT 0,
  shares_count     integer DEFAULT 0,
  saves_count      integer DEFAULT 0,
  impressions      integer DEFAULT 0,
  quality_score    numeric DEFAULT 0,
  recency_score    numeric DEFAULT 0,
  fairness_score   numeric DEFAULT 0,
  fair_score       numeric DEFAULT 0,
  is_trending      boolean DEFAULT false,
  cohort_window    text,   -- e.g. '2025-05-05T06' (6hr bucket key)
  created_at       timestamp DEFAULT now()
);

CREATE INDEX idx_posts_fair_score ON posts(fair_score DESC);
CREATE INDEX idx_posts_cohort ON posts(cohort_window);
CREATE INDEX idx_posts_user ON posts(user_id);

-- ─────────────────────────────────────────
-- ENGAGEMENTS
-- ─────────────────────────────────────────
CREATE TABLE engagements (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id     uuid REFERENCES posts(id) ON DELETE CASCADE,
  user_id     uuid REFERENCES users(id),
  type        text CHECK (type IN ('like','comment','share','save','view')),
  created_at  timestamp DEFAULT now()
);

CREATE INDEX idx_eng_post ON engagements(post_id);
CREATE INDEX idx_eng_created ON engagements(created_at);

-- ─────────────────────────────────────────
-- COMMENTS
-- ─────────────────────────────────────────
CREATE TABLE comments (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id     uuid REFERENCES posts(id) ON DELETE CASCADE,
  user_id     uuid REFERENCES users(id),
  content     text NOT NULL,
  created_at  timestamp DEFAULT now()
);

-- ─────────────────────────────────────────
-- POLICY CONFIGS
-- ─────────────────────────────────────────
CREATE TABLE policy_configs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  alpha       numeric DEFAULT 0.40,  -- quality weight
  beta        numeric DEFAULT 0.35,  -- recency weight
  gamma       numeric DEFAULT 0.25,  -- fairness weight
  decay_rate  numeric DEFAULT 0.10,  -- λ for time decay
  is_active   boolean DEFAULT false,
  created_by  uuid REFERENCES users(id),
  created_at  timestamp DEFAULT now()
);

-- Seed default policy
INSERT INTO policy_configs (name, alpha, beta, gamma, decay_rate, is_active)
VALUES ('Default', 0.40, 0.35, 0.25, 0.10, true);
```

---

## API Routes

### POST `/api/posts`
Create a new post.

**Request:**
```json
{
  "content": "string",
  "media_url": "string | null",
  "tags": ["string"]
}
```

**Logic:**
1. Verify Supabase session → get user_id
2. Assign `cohort_window` = current 6hr bucket key
3. Insert into `posts` table
4. Immediately call scoring function → set initial `fair_score`
5. Return created post

**Response:**
```json
{ "post": { "id": "uuid", "fair_score": 0, "cohort_window": "..." } }
```

---

### POST `/api/engage`
Record an engagement event.

**Request:**
```json
{
  "post_id": "uuid",
  "type": "like | comment | share | save | view"
}
```

**Logic:**
1. Verify Supabase session
2. Insert into `engagements`
3. Increment corresponding count on `posts` (likes_count etc.)
4. Return updated counts

**Response:**
```json
{ "success": true, "counts": { "likes": 125, "comments": 33 } }
```

---

### POST `/api/score`
Compute and update FairScore for one or all posts.

**Request:**
```json
{ "post_id": "uuid | null" }
```
If `post_id` is null → recalculates all posts (cron use).

**Logic (scorer.js):**
```js
// 1. Fetch active policy
const policy = await getActivePolicy()

// 2. For each post:
const qualityScore = normalize(
  post.likes * 1.0 +
  post.comments * 2.0 +
  post.shares * 3.0 +
  post.saves * 2.5,
  windowMax
)

const hoursOld = (Date.now() - post.created_at) / 3600000
const recencyScore = 100 * Math.exp(-policy.decay_rate * hoursOld)

const cohortMax = await getCohortMaxImpressions(post.cohort_window)
const fairnessScore = 100 * (1 - (post.impressions / cohortMax))

const fairScore = (
  policy.alpha * qualityScore +
  policy.beta  * recencyScore +
  policy.gamma * fairnessScore
)

// 3. Check trend velocity
const velocity = await getTrendVelocity(post.id)
let bonus = velocity > 2.0 ? 15 : 0
if (post.impressions > cohortTop10Threshold) bonus = Math.min(bonus, 5)

// 4. Update post
await supabase
  .from('posts')
  .update({
    quality_score: qualityScore,
    recency_score: recencyScore,
    fairness_score: fairnessScore,
    fair_score: fairScore + bonus,
    is_trending: velocity > 2.0
  })
  .eq('id', post.id)
```

---

### POST `/api/simulate`
Preview how scores would look under a different policy (no DB write).

**Request:**
```json
{
  "alpha": 0.5,
  "beta": 0.3,
  "gamma": 0.2,
  "decay_rate": 0.1
}
```

**Logic:**
1. Fetch last 100 posts from DB
2. Run scoring algorithm in memory with provided weights
3. Return before/after score distribution (bucketed 0-10, 10-20, etc.)

**Response:**
```json
{
  "before": [12, 18, 24, 31, 28, 20, 14, 8, 4, 1],
  "after":  [8, 14, 22, 35, 32, 24, 18, 11, 6, 2],
  "fairness_index": 87.3,
  "boosted_count": 42,
  "gini_before": 0.38,
  "gini_after": 0.24
}
```

---

## Supabase Edge Functions

### `score-runner` (cron: every 5 mins)
```js
// supabase/functions/score-runner/index.ts
Deno.serve(async () => {
  const res = await fetch(`${SITE_URL}/api/score`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${SERVICE_KEY}` },
    body: JSON.stringify({ post_id: null })
  })
  return new Response('ok')
})
```

Schedule in `supabase/config.toml`:
```toml
[functions.score-runner]
schedule = "*/5 * * * *"
```

### `trend-detector` (cron: every 1 min)
- Computes `TrendVelocity` for all posts modified in last 5 mins
- Updates `is_trending` flag

---

## Supabase Realtime

```js
// In useFeed.js
const channel = supabase
  .channel('feed-updates')
  .on(
    'postgres_changes',
    { event: 'UPDATE', schema: 'public', table: 'posts' },
    (payload) => {
      // Update post in feed state with new fair_score
      updatePostInFeed(payload.new)
    }
  )
  .subscribe()
```

---

## Supabase Storage

**Buckets:**
```
post-media/     → public bucket (images, videos)
avatars/        → public bucket (user profile pics)
```

**Upload flow:**
```js
const { data } = await supabase.storage
  .from('post-media')
  .upload(`${userId}/${Date.now()}-${file.name}`, file)

const { publicUrl } = supabase.storage
  .from('post-media')
  .getPublicUrl(data.path)

// Save publicUrl to posts.media_url
```

---

## Supabase RLS Policies

```sql
-- Posts: anyone can read
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read posts"
  ON posts FOR SELECT USING (true);

-- Posts: only owner can insert/update/delete
CREATE POLICY "Creator owns posts"
  ON posts FOR ALL
  USING (auth.uid() = user_id);

-- Engagements: auth users only
ALTER TABLE engagements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth users engage"
  ON engagements FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy configs: admin only
ALTER TABLE policy_configs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin manages policies"
  ON policy_configs FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Comments: public read, auth insert
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read comments"
  ON comments FOR SELECT USING (true);
CREATE POLICY "Auth users comment"
  ON comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

---

## Environment Variables

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# App
NEXT_PUBLIC_SITE_URL=https://fairfeed.vercel.app
```

---

## Utility Functions

### `scorer.js`
```js
export function computeFairScore(post, policy, cohortMax) {
  const quality = normalize(
    post.likes_count * 1.0 +
    post.comments_count * 2.0 +
    post.shares_count * 3.0 +
    post.saves_count * 2.5
  )
  const hoursOld = (Date.now() - new Date(post.created_at)) / 3600000
  const recency = 100 * Math.exp(-policy.decay_rate * hoursOld)
  const fairness = 100 * (1 - (post.impressions / Math.max(cohortMax, 1)))

  return {
    quality_score: quality,
    recency_score: recency,
    fairness_score: fairness,
    fair_score: policy.alpha * quality + policy.beta * recency + policy.gamma * fairness
  }
}
```

### `timeDecay.js`
```js
export function decayScore(score, hoursOld, lambda = 0.1) {
  return score * Math.exp(-lambda * hoursOld)
}
```

### `cohortBucket.js`
```js
export function getCohortWindow(date = new Date()) {
  const hour = date.getHours()
  const bucket = Math.floor(hour / 6) * 6
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}T${String(bucket).padStart(2, '0')}`
}
// e.g. "2025-05-05T06" → covers 06:00–11:59
```

---

## Third-Party Services

| Service | Purpose | Free Tier |
|---|---|---|
| Supabase Auth | Auth + session + role mgmt | Included in Supabase |
| Supabase | DB + Realtime + Storage | 500MB DB free |
| Vercel | Hosting + Edge runtime | Hobby free |
| Recharts | Charts in simulation dashboard | Open source |

---

## Deployment (Vercel)

```bash
# 1. Push to GitHub
git push origin main

# 2. Connect repo to Vercel
# vercel.com → New Project → Import repo

# 3. Add env vars in Vercel dashboard

# 4. Deploy
vercel --prod
```

`vercel.json`:
```json
{
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install"
}
```
