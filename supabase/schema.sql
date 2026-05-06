-- Enable pgcrypto extension for UUID generation if needed (usually enabled by default in Supabase)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- USERS TABLE
CREATE TABLE IF NOT EXISTS users (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email       text UNIQUE NOT NULL,
  username    text UNIQUE NOT NULL,
  role        text DEFAULT 'creator' CHECK (role IN ('creator','admin')),
  avatar_url  text,
  created_at  timestamp DEFAULT now()
);

-- Enable RLS on users table
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Allow users to insert their own profile
CREATE POLICY "Users can insert their own profile" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Allow users to update their own profile
CREATE POLICY "Users can update their own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Allow authenticated users to view all profiles (for social features)
CREATE POLICY "Authenticated users can view profiles" ON users
  FOR SELECT USING (auth.role() = 'authenticated');

-- POSTS TABLE
CREATE TABLE IF NOT EXISTS posts (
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

-- Enable RLS on posts table
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

-- Allow users to insert their own posts
CREATE POLICY "Users can insert their own posts" ON posts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Allow users to update their own posts
CREATE POLICY "Users can update their own posts" ON posts
  FOR UPDATE USING (auth.uid() = user_id);

-- Allow authenticated users to view all posts
CREATE POLICY "Authenticated users can view posts" ON posts
  FOR SELECT USING (auth.role() = 'authenticated');

-- ENGAGEMENTS TABLE
CREATE TABLE IF NOT EXISTS engagements (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id     uuid REFERENCES posts(id) ON DELETE CASCADE,
  user_id     uuid REFERENCES users(id),
  type        text CHECK (type IN ('like','comment','share','save','view')),
  created_at  timestamp DEFAULT now()
);

-- Enable RLS on engagements table
ALTER TABLE engagements ENABLE ROW LEVEL SECURITY;

-- Allow users to insert their own engagements
CREATE POLICY "Users can insert their own engagements" ON engagements
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Allow users to view engagements on posts they can see
CREATE POLICY "Users can view engagements" ON engagements
  FOR SELECT USING (auth.role() = 'authenticated');

-- COMMENTS TABLE
CREATE TABLE IF NOT EXISTS comments (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id     uuid REFERENCES posts(id) ON DELETE CASCADE,
  user_id     uuid REFERENCES users(id),
  content     text NOT NULL,
  created_at  timestamp DEFAULT now()
);

-- Enable RLS on comments table
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

-- Allow users to insert their own comments
CREATE POLICY "Users can insert their own comments" ON comments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Allow users to update their own comments
CREATE POLICY "Users can update their own comments" ON comments
  FOR UPDATE USING (auth.uid() = user_id);

-- Allow authenticated users to view comments
CREATE POLICY "Authenticated users can view comments" ON comments
  FOR SELECT USING (auth.role() = 'authenticated');

-- POLICY CONFIGS TABLE
CREATE TABLE IF NOT EXISTS policy_configs (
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

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE engagements ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE policy_configs ENABLE ROW LEVEL SECURITY;

-- Create Policies

-- Users: Anyone can read users, but only owners/admins can update
CREATE POLICY "Users are public" ON users FOR SELECT USING (true);
CREATE POLICY "Users manage own data" ON users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own data" ON users FOR INSERT WITH CHECK (auth.uid() = id);

-- Posts: Anyone can read posts, creators manage own posts
CREATE POLICY "Posts are public" ON posts FOR SELECT USING (true);
CREATE POLICY "Creators manage own posts" ON posts FOR ALL USING (auth.uid() = user_id);

-- Engagements: Anyone can see engagements, users manage own
CREATE POLICY "Engagements are public" ON engagements FOR SELECT USING (true);
CREATE POLICY "Users manage own engagements" ON engagements FOR ALL USING (auth.uid() = user_id);

-- Comments: Anyone can read, users manage own
CREATE POLICY "Comments are public" ON comments FOR SELECT USING (true);
CREATE POLICY "Users manage own comments" ON comments FOR ALL USING (auth.uid() = user_id);

-- Policy Configs: Admins only
CREATE POLICY "Admin controls policy" ON policy_configs FOR ALL 
USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'));

-- Trigger/Function to sync user profiles from Auth schema (optional but recommended)
-- This allows automatic user profile creation when someone signs up
-- We'll handle it via application code for now as per your Auth.jsx
