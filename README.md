# ⚡ FairFeed
### Algorithmic Justice for Social Content — Recency, Quality, Fairness. All Three.

## Problem Statement
Social media platforms suffer from feedback loop amplification — early posted 
content dominates visibility regardless of quality. Late-posted high-quality 
content never surfaces because ranking algorithms reward early engagement, 
creating a rich-get-richer effect that silences diverse voices and stales feeds.

## Proposed Solution
FairFeed is a feed ranking system that balances recency, quality, and fairness 
using a time-decay normalized scoring engine with exposure balancing. A live 
simulation dashboard lets platform operators visualize content distribution 
under different fairness policies — making the algorithm transparent and tuneable 
in real time.

## Technology Stack
| Layer              | Technology                          |
|--------------------|-------------------------------------|
| Frontend           | Next.js 14 + Tailwind CSS           |
| Ranking Engine     | Custom JS scoring algorithm         |
| Realtime Feed      | Supabase Realtime                   |
| Database           | Supabase (PostgreSQL)               |
| Auth               | Clerk                               |
| Charts/Simulation  | Recharts                            |
| Deployment         | Vercel                              |

## Setup Instructions
1. Clone the repo
   git clone https://github.com/your-username/fairfeed.git
   cd fairfeed

2. Install dependencies
   npm install

3. Configure environment variables
   cp .env.example .env
   Fill in Supabase and Clerk keys

4. Set up Supabase
   - Create project at supabase.com
   - Run /supabase/schema.sql in SQL editor
   - Enable RLS on all tables
   - Enable Realtime on posts and engagements tables
   - Enable Email auth under Authentication → Providers

5. Run dev server
   npm run dev
   Open http://localhost:3000


# React + Vite
# ⚡ FairFeed
### Algorithmic Justice for Social Content — Recency, Quality, Fairness. All Three.

## Problem Statement
Social media platforms suffer from feedback loop amplification — early posted 
content dominates visibility regardless of quality. Late-posted high-quality 
content never surfaces because ranking algorithms reward early engagement, 
creating a rich-get-richer effect that silences diverse voices and stales feeds.

## Proposed Solution
FairFeed is a feed ranking system that balances recency, quality, and fairness 
using a time-decay normalized scoring engine with exposure balancing. A live 
simulation dashboard lets platform operators visualize content distribution 
under different fairness policies — making the algorithm transparent and tuneable 
in real time.

## Technology Stack
| Layer              | Technology                          |
|--------------------|-------------------------------------|
| Frontend           | Next.js 14 + Tailwind CSS           |
| Ranking Engine     | Custom JS scoring algorithm         |
| Realtime Feed      | Supabase Realtime                   |
| Database           | Supabase (PostgreSQL)               |
| Auth               | Clerk                               |
| Charts/Simulation  | Recharts                            |
| Deployment         | Vercel                              |

## Setup Instructions
1. Clone the repo
   git clone https://github.com/your-username/fairfeed.git
   cd fairfeed

2. Install dependencies
   npm install

3. Configure environment variables
   cp .env.example .env
   Fill in Supabase and Clerk keys

4. Set up Supabase
   - Create project at supabase.com
   - Run /supabase/schema.sql in SQL editor
   - Enable RLS on all tables
   - Enable Realtime on posts and engagements tables
   - Enable Email auth under Authentication → Providers

5. Run dev server
   npm run dev
   Open http://localhost:3000



























































This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
