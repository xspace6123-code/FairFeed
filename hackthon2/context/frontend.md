# 🎨 FRONTEND.md — FairFeed
### Stack: Next.js 14 (App Router) · Tailwind CSS · Supabase Auth · Recharts · Lucide React

---

## Design System

### Vibe
Dark, data-forward, editorial. Think Bloomberg Terminal meets a modern social app.
Every post is a data point. The feed is a live scoreboard. UI must make fairness *feel* real.

---

### Color Palette

| Token | Hex | Usage |
|---|---|---|
| `--bg` | `#080D1A` | Page background (deep navy-black) |
| `--surface` | `#0F1623` | Cards, panels, drawers |
| `--surface-2` | `#161E2E` | Elevated cards, modals |
| `--border` | `#1E2A3D` | Dividers, card borders |
| `--primary` | `#4F8EF7` | Buttons, active states (electric blue) |
| `--accent` | `#00E5BE` | FairScore highlights, live indicators |
| `--fair` | `#10B981` | Fairness boost badge (emerald) |
| `--trending` | `#F59E0B` | Trending badge (amber) |
| `--danger` | `#EF4444` | Errors, unfair indicators |
| `--text` | `#EEF2FF` | Primary text |
| `--text-muted` | `#64748B` | Meta, labels, captions |

---

### Typography

| Role | Font | Usage |
|---|---|---|
| Display | Syne 700/800 | Hero headlines |
| Heading | Syne 600 | Page/section titles |
| Body | DM Sans 400/500 | General text |
| Score | DM Mono 400/500 | ALL score numbers — always monospace |

Load via Google Fonts: Syne + DM Sans + DM Mono

---

### Spacing & Shape

- Border radius: `rounded-2xl` (cards), `rounded-full` (badges, buttons)
- Card border: `border border-[#1E2A3D]`
- Glow on score: `shadow-[0_0_12px_rgba(0,229,190,0.3)]`
- Max width: `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`

---

## Component Breakdown

### Navbar.jsx
```
Guest:    [FAIRFEED]                      [Login] [Sign Up →]
Creator:  [FAIRFEED]  Feed  Dashboard     [+ Post]  [🔔]  [Avatar ▾]
Admin:    [FAIRFEED]  Feed  Simulate  Admin   [+ Post]  [Avatar ▾]
```
- Mobile: hamburger → full-screen slide-in drawer
- Active route: left border indicator + color change

---

### PostCard.jsx
```
┌─────────────────────────────────────────────────┐
│  👤 username  @handle · 2h ago    [🔥 Trending] │
│─────────────────────────────────────────────────│
│  Post content text here...                       │
│  [🖼️ media if present]                          │
│  #tag  #tag  #tag                               │
│─────────────────────────────────────────────────│
│  ♡ 124    💬 32    ↗ 18    🔖 9                │
│─────────────────────────────────────────────────│
│  FAIRSCORE  ████████████░░░░  74.2  [Why?]      │
└─────────────────────────────────────────────────┘
```
- Score bar fills with `--accent`
- Score number always `font-mono`
- "Why?" opens ScoreBreakdown tooltip
- Hover: border transitions to `--primary`

---

### ScoreBreakdown.jsx (tooltip/modal)
```
┌────────────────────────────────┐
│  📊 FairScore Breakdown        │
│  Quality Score    ████░░  40.0 │
│  Recency Score    ███░░░  22.4 │
│  Fairness Boost   ██░░░░  11.8 │
│  Total FairScore         74.2  │
│                                │
│  ⚖️ Fairness boost applied —   │
│  under-exposed vs cohort peers │
└────────────────────────────────┘
```

---

### PolicySliders.jsx
```
Quality Weight   α  [━━━━━━●────────]  40%
Recency Weight   β  [━━━━━●─────────]  35%
Fairness Weight  γ  [━━━━●──────────]  25%
Decay Rate       λ  [━━━●───────────]  0.10

α + β + γ = 1.00  ✅

[Preview]    [Save as Preset]    [Activate →]
```
- Sliders auto-normalize so weights always = 1.0

---

### TrendingBadge.jsx
```
🔥 Trending  — amber, pulse animation
⚡ Rising    — cyan, fast velocity posts
⚖️ Boosted   — emerald, fairness-lifted posts
```

---

### FeedSkeleton.jsx
- 6 shimmer placeholder cards
- `animate-pulse` Tailwind
- Same dimensions as PostCard

---

## Pages (P1–P8)

### P1 — Landing `/`
```
[Navbar: Logo + Login + Sign Up]
HERO:
  "The Feed That's Actually Fair."
  "Stop letting timing decide what goes viral."
  [Start Posting →]  [See How It Works]
  → Animated 3-card feed mockup re-ranking live

HOW IT WORKS (3 steps):
  Post Content → Algorithm Scores It → Fair Feed Shows It

THE FORMULA (visual graphic):
  FairScore = Quality×α + Recency×β + Fairness×γ

STATS BAR:
  12,400 Posts Ranked · 3,200 Fairness Boosts
  89% Creator Satisfaction · 800 Active Creators

FOOTER
```

---

### P2 — Auth `/auth`
```
[Login] [Sign Up] tabs

Name      [________________________]
Email     [________________________]
Password  [________________________]
Role:  ◉ Creator    ○ Admin

[Create Account →]
```
- Supabase Auth handles session
- Role stored to Supabase on signup
- Inline error messages below each field

---

### P3 — Feed `/feed`
```
[Navbar]
[🔍 Search]  [All | Trending | Boosted | New]

┌──────────────────┬──────────────────────────┐
│ TRENDING NOW     │  <PostCard />             │
│ #AI      2.1k    │  <PostCard /> [⚖️Boosted] │
│ #Climate 1.8k    │  <PostCard /> [🔥Trending]│
│                  │  <PostCard />             │
│ ACTIVE POLICY    │                           │
│ Quality:  40%    │  [Load More]              │
│ Recency:  35%    │                           │
│ Fairness: 25%    │                           │
└──────────────────┴──────────────────────────┘
```
- Infinite scroll, 20 posts/page
- Loading: FeedSkeleton (6 shimmer cards)
- Empty: "No posts yet. Be the first." + [Create Post]

---

### P4 — Create Post `/create`
```
Type: [Text ✓] [Image] [Video] [Link]

┌─────────────────────────────────────┐
│ What's on your mind?                │
└─────────────────────────────────────┘

[📷 Add Media]
Tags: [#art ×] [#tech ×] [+ Add tag]

ⓘ Your post will be scored automatically.

[Publish Post →]
```

---

### P5 — Post Detail `/post/:id`
```
← Back
👤 username · 2h ago  [🔥 Trending]
[Media if present]
Full post content...
#tag #tag

♡ 124   💬 32   ↗ 18   🔖 9

📊 FAIRSCORE BREAKDOWN
Quality Score    ████████░░  40.0
Recency Score    ██████░░░░  22.4
Fairness Boost   ████░░░░░░  11.8
─────────────────────────────────
Total FairScore              74.2

⚖️ Fairness boost applied — fewer impressions than cohort average.

COMMENTS (32)
👤 user1: "Great post!"  · 1h ago
[Write a comment...]  [Post]
```

---

### P6 — Creator Dashboard `/dashboard`
```
MY DASHBOARD

┌──────────┐  ┌──────────┐  ┌──────────┐
│ Posts 24 │  │ Views 18k│  │ Avg 71.3 │
└──────────┘  └──────────┘  └──────────┘

FAIRSCORE OVER TIME (Recharts LineChart)
100│         ╭──╮
 75│    ╭────╯  ╰─╮
 50│────╯          ╰──
   Mon  Tue  Wed  Thu  Fri

MY POSTS                    [+ New Post]
Post title 1   Score: 88.2  🔥  [View]
Post title 2   Score: 71.4  ⚖️  [View]
Post title 3   Score: 45.0      [View]
```

---

### P7 — Simulation Dashboard `/simulate` (Admin)
```
⚙️ SIMULATION DASHBOARD
"Tune the algorithm. Watch fairness happen."

┌─────────────────┬──────────────────────────┐
│ POLICY CONTROLS │  DISTRIBUTION PREVIEW     │
│                 │  (Recharts BarChart)       │
│ Quality   α     │   ┌─┐                     │
│ [━━━━━●──] 40%  │   │ │ ┌─┐                 │
│                 │   │ │ │ │ ┌─┐              │
│ Recency   β     │   └─┘ └─┘ └─┘             │
│ [━━━━●───] 35%  │   0  25  50  75  100       │
│                 │                            │
│ Fairness  γ     │   Before ■  After ■        │
│ [━━━●────] 25%  │                            │
│                 │   Fairness Index: 87.3%    │
│ α+β+γ = 1.00 ✅ │   Boosted Posts:  142      │
│                 │   Gini Change: -0.14       │
│ PRESETS         │                            │
│ ● Default       │                            │
│ ○ Quality First │                            │
│ ○ Fair Only     │                            │
│                 │                            │
│ [Save Preset]   │                            │
│ [Activate →]    │                            │
└─────────────────┴──────────────────────────┘
```

---

### P8 — Admin Panel `/admin`
```
🛡️ ADMIN PANEL
[Users] [Posts] [Policies] [Reports]

USERS (342 total)
Name        Role      Posts  Joined
john_doe    creator   24     Jan 2025
sara_k      creator   18     Feb 2025
[Load more...]

ACTIVE POLICY: Default (α=0.4 β=0.35 γ=0.25)

[Export Fairness Report →]
```

---

## Context & State

### AuthContext.jsx
```js
{ user: { id, email, username, role, avatar_url }, session, signIn(), signOut(), isAdmin }
```

### FeedContext.jsx
```js
{ posts: [], activePolicy: { alpha, beta, gamma, decay_rate }, filters, loadMore(), setFilter() }
```

---

## Routing (Next.js Middleware)

| Route | Protection |
|---|---|
| / | Public |
| /auth | Public (redirect if authed) |
| /feed | Auth required |
| /create | Creator + Admin |
| /post/:id | Auth required |
| /dashboard | Creator + Admin |
| /simulate | Admin only |
| /admin | Admin only |

`AuthContext` + route guards using Supabase session state

---

## Responsiveness

| Breakpoint | Width | Change |
|---|---|---|
| base | <640px | Single column, bottom nav |
| sm | 640px | 2-col post grid |
| md | 768px | Sidebar visible |
| lg | 1024px | Full sidebar + feed |
| xl | 1280px | Max width locked |

---

## Accessibility

- Images: `alt` text always
- Icon-only buttons: `aria-label`
- Forms: `<label htmlFor>` on all inputs
- Modals: `role="dialog"` + `aria-modal` + focus trap
- Score bars: `aria-valuenow`, `aria-valuemin`, `aria-valuemax`
- WCAG AA contrast on all text

---

## Toast Notifications (react-hot-toast)

| Event | Type | Message |
|---|---|---|
| Post published | Success | "Post live! FairScore calculating..." |
| Liked | Success | "Liked ✓" |
| Policy activated | Success | "New policy active across feed" |
| Auth error | Error | "Invalid credentials" |
| Network error | Error | "Something went wrong. Try again." |

---

## Loading & Empty States

| Page | Loading | Empty |
|---|---|---|
| Feed | FeedSkeleton (6 shimmer cards) | "No posts yet. Be the first." + CTA |
| Dashboard | KPI skeleton + chart shimmer | "You haven't posted yet." + CTA |
| Admin | Table skeleton | "No users yet." |