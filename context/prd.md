# 📋 PRD — FairFeed
### *The Feed That Ranks on Merit, Not Momentum*

---

## What Makes It Different

| Feature | Twitter/X | Instagram | FairFeed |
|---|---|---|---|
| Recency based ranking | ✅ Only this | ❌ Ignored | ✅ Balanced weight |
| Quality based ranking | ❌ Ignored | ✅ Dominant | ✅ Balanced weight |
| Fairness / exposure equity | ❌ None | ❌ None | ✅ Core feature |
| Time decay normalization | ❌ None | ❌ None | ✅ Built in |
| Transparent algorithm | ❌ Black box | ❌ Black box | ✅ Live sim dashboard |
| Tuneable fairness policy | ❌ None | ❌ None | ✅ Named policy presets |
| Trend detection with cap | ❌ Unlimited boost | ❌ Unlimited boost | ✅ Viral cap prevents monopoly |
| Cohort-based fairness | ❌ None | ❌ None | ✅ Posts compete within time window |

---

## User Roles & Permissions

| Feature | Guest | Creator | Admin |
|---|---|---|---|
| View public feed | ✅ | ✅ | ✅ |
| See FairScore on posts | ❌ | ✅ | ✅ |
| Create post | ❌ | ✅ | ✅ |
| Like / comment / share / save | ❌ | ✅ | ✅ |
| Creator analytics dashboard | ❌ | ✅ own only | ✅ all |
| Simulation dashboard | ❌ | ❌ | ✅ |
| Save & name policy configs | ❌ | ❌ | ✅ |
| Admin panel | ❌ | ❌ | ✅ |
| Export fairness report | ❌ | ❌ | ✅ |

---

## User Flows

### Guest Flow
```
Landing (P1)
→ View public feed (read only, no scores visible)
→ Click any post → Post detail (no engagement allowed)
→ Banner: "Sign up to post and see FairScores"
→ /auth
```

### Creator Flow
```
Sign Up (/auth) → role = creator
→ /feed — browse ranked feed with FairScores
→ Click + Create Post (/create)
  → Add text + media + tags
  → Publish → post enters cohort window
  → FairScore calculated immediately
→ Post appears in feed ranked by FairScore
→ /dashboard — track own posts
  → See quality, recency, fairness breakdown per post
  → Watch score update live as engagement comes in
→ /post/:id — full score breakdown visible
```

### Admin Flow
```
Login (/auth) → role = admin
→ /feed — all posts visible with full scores
→ /simulate — Simulation Dashboard
  → See current active policy
  → Adjust α β γ sliders
  → Feed distribution chart shifts live
  → Compare two policies side by side
  → Name and save as new policy preset
  → Activate → applies globally
→ /admin — Admin Panel
  → View all users, posts, engagement stats
  → Export fairness report
```

---

## Page Structure

```
FairFeed
├── P1 — Landing                /
├── P2 — Authentication         /auth
├── P3 — Feed (Main)            /feed
├── P4 — Create Post            /create
├── P5 — Post Detail            /post/:id
├── P6 — Creator Dashboard      /dashboard
├── P7 — Simulation Dashboard   /simulate
└── P8 — Admin Panel            /admin
```

---

## Route Map

| Route | Page | Access |
|---|---|---|
| / | Landing | Public |
| /auth | Authentication | Public |
| /feed | Main Feed | Public (limited) / Auth (full) |
| /create | Create Post | Creator + Admin |
| /post/:id | Post Detail | Auth |
| /dashboard | Creator Dashboard | Creator + Admin |
| /simulate | Simulation Dashboard | Admin only |
| /admin | Admin Panel | Admin only |

---

## Core Ranking Algorithm

```
FairScore = (
  α × QualityScore
  + β × RecencyScore
  + γ × FairnessScore
)
where α + β + γ = 1.0

QualityScore:
  = (likes×1.0 + comments×2.0 + shares×3.0 + saves×2.5)
    normalized to 0–100 against all posts in window

RecencyScore:
  = 100 × e^(−λ × hours_since_posted)
  λ = 0.1 (tunable decay rate)
  Posts older than 48hrs → RecencyScore < 10

FairnessScore:
  = 100 × (1 − (impressions / max_impressions_in_cohort))
  Under-exposed posts get boosted
  Cohort = posts created within same 6hr window

Default weights: α=0.40, β=0.35, γ=0.25
Admin tunes via simulation dashboard sliders
```

---

## Trend Detection Logic

```
TrendVelocity = engagement_last_1hr / max(engagement_prev_3hr_avg, 1)

If TrendVelocity > 2.0 → mark is_trending = true → +15 FairScore bonus
If post already in top 10% impressions → bonus capped at +5
(Prevents already-viral posts from monopolizing the feed)
```

---

## End-to-End Workflow

```
1. Creator publishes post
   → saved to posts table
   → cohort_window assigned (current 6hr bucket)
   → FairScore computed immediately via /api/score

2. Every engagement (like/comment/share/save/view)
   → saved to engagements table
   → post counts updated on posts table

3. Scoring engine runs every 5 mins
   (Supabase Edge Function / cron)
   → fetches active policy from policy_configs
   → recomputes QualityScore, RecencyScore, FairnessScore
   → updates posts.fair_score
   → sets is_trending flag if TrendVelocity > 2.0

4. Feed query
   → SELECT * FROM posts ORDER BY fair_score DESC
   → Supabase Realtime pushes updates to all connected clients

5. Admin opens Simulation Dashboard
   → reads policy_configs table
   → adjusts α β γ sliders
   → preview recomputes scores on-the-fly (no DB write yet)
   → admin clicks Save → new policy_config row inserted
   → admin clicks Activate → is_active flipped on new config
   → next scoring cycle uses new weights globally
```

---

## Database Schema

```sql
CREATE TABLE users (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email       text UNIQUE NOT NULL,
  username    text UNIQUE NOT NULL,
  role        text DEFAULT 'creator' CHECK (role IN ('creator','admin')),
  avatar_url  text,
  created_at  timestamp DEFAULT now()
);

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
  cohort_window    text,
  created_at       timestamp DEFAULT now()
);

CREATE TABLE engagements (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id     uuid REFERENCES posts(id) ON DELETE CASCADE,
  user_id     uuid REFERENCES users(id),
  type        text CHECK (type IN ('like','comment','share','save','view')),
  created_at  timestamp DEFAULT now()
);

CREATE TABLE comments (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id     uuid REFERENCES posts(id) ON DELETE CASCADE,
  user_id     uuid REFERENCES users(id),
  content     text NOT NULL,
  created_at  timestamp DEFAULT now()
);

CREATE TABLE policy_configs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  alpha       numeric DEFAULT 0.40,
  beta        numeric DEFAULT 0.35,
  gamma       numeric DEFAULT 0.25,
  decay_rate  numeric DEFAULT 0.10,
  is_active   boolean DEFAULT false,
  created_by  uuid REFERENCES users(id),
  created_at  timestamp DEFAULT now()
);
```

---

## Project Folder Structure

```
fairfeed/
├── public/
├── supabase/
│   └── schema.sql
├── src/
│   ├── app/
│   │   ├── page.jsx
│   │   ├── auth/page.jsx
│   │   ├── feed/page.jsx
│   │   ├── create/page.jsx
│   │   ├── post/[id]/page.jsx
│   │   ├── dashboard/page.jsx
│   │   ├── simulate/page.jsx
│   │   ├── admin/page.jsx
│   │   └── api/
│   │       ├── posts/route.js
│   │       ├── engage/route.js
│   │       ├── score/route.js
│   │       └── simulate/route.js
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── PostCard.jsx
│   │   ├── FairScoreBar.jsx
│   │   ├── TrendingBadge.jsx
│   │   ├── SimulationChart.jsx
│   │   ├── PolicySliders.jsx
│   │   ├── FeedSkeleton.jsx
│   │   └── EngagementBar.jsx
│   ├── lib/
│   │   ├── supabase.js
│   │   └── scorer.js
│   ├── hooks/
│   │   ├── useFeed.js
│   │   ├── usePost.js
│   │   └── useAuth.js
│   └── utils/
│       ├── timeDecay.js
│       └── cohortBucket.js
├── .env.example
└── README.md
```

---

## Auth Flow

```
Visit /
→ Click "Join" or "Post Now"
→ /auth → Supabase Auth handles session + role assignment
→ On success → /feed
→ Admin role → /simulate accessible
→ Protected routes check Supabase session
→ No session → redirect /auth
```

---

## Supabase RLS Policies

```sql
CREATE POLICY "Posts are public" ON posts FOR SELECT USING (true);
CREATE POLICY "Creators manage own posts" ON posts FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Admin controls policy" ON policy_configs FOR ALL
  USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Users manage own engagements" ON engagements FOR ALL USING (auth.uid() = user_id);
```

---

## Dev Phases

### Phase 1 — Core Feed
- [ ] P1 Landing, P2 Auth, P3 Feed, P4 Create Post, P5 Post Detail

### Phase 2 — Intelligence Layer
- [ ] Scoring engine, Trend detection, P6 Creator Dashboard, Realtime updates

### Phase 3 — Simulation & Admin
- [ ] P7 Simulation Dashboard, Policy presets, P8 Admin Panel, Export PDF