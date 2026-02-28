# Supabase Database Setup

This folder contains the SQL schema and instructions for setting up your Supabase database for the WatchProof dApp.

## Setup Instructions

### 1. Go to Supabase Dashboard

1. Navigate to your Supabase project: https://supabase.com/dashboard/project/midmzsqynatbwrhmbisw
2. Click on **SQL Editor** in the left sidebar

### 2. Run the Schema

1. Click **New Query**
2. Copy the entire contents of `schema.sql`
3. Paste it into the SQL editor
4. Click **Run** or press `Ctrl+Enter`

### 3. Verify the Tables

After running the schema, you should see these tables in your **Table Editor**:

- `users` - User profiles linked to wallet addresses
- `content` - Movie and TV series information from TMDB
- `watchlist` - User watchlist entries
- `on_chain_proofs` - Blockchain verification records
- `badges` - Badge definitions (pre-populated)
- `user_badges` - Badges earned by users
- `user_stats` - Aggregated user statistics
- `user_genre_stats` - Per-genre watch counts
- `activity_log` - User activity feed
- `followers` - Social connections

### 4. Views Created

The schema also creates these views:

- `public_profiles` - Public user profile information
- `leaderboard` - Ranked user statistics

### 5. API Keys

Make sure your `.env.local` has the correct Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://midmzsqynatbwrhmbisw.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

You can find these in your Supabase project settings under **API**.

## Schema Overview

### Users Table

```sql
users (
  id UUID PRIMARY KEY,
  wallet_address VARCHAR(42) UNIQUE NOT NULL,
  username VARCHAR(50) UNIQUE,
  display_name VARCHAR(100),
  avatar_url TEXT,
  bio TEXT,
  favorite_genres TEXT[],
  social_links JSONB,
  preferences JSONB,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
)
```

### Watchlist Table

```sql
watchlist (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  content_id UUID REFERENCES content(id),
  status VARCHAR(20),  -- 'plan_to_watch', 'watching', 'completed', 'dropped', 'on_hold'
  rating DECIMAL(2,1),
  review TEXT,
  added_at TIMESTAMP,
  completed_at TIMESTAMP
)
```

### On-Chain Proofs Table

```sql
on_chain_proofs (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  content_id UUID REFERENCES content(id),
  tx_hash VARCHAR(66) NOT NULL,
  block_number BIGINT,
  chain_id INTEGER DEFAULT 11155111,  -- Sepolia
  verified_at TIMESTAMP
)
```

## Row Level Security (RLS)

The schema includes RLS policies that:

- Allow public read access to public profiles
- Restrict profile editing to profile owners
- Allow public viewing of watchlists when profile is public
- Protect private profile data

## Triggers

Automatic triggers maintain:

- `updated_at` timestamps on record changes
- `user_stats` aggregation on watchlist changes
- `badges_earned` count on badge changes

## Default Badge Data

The schema pre-populates the `badges` table with 10 achievement badges:

1. First Watch (Common)
2. Binge Master (Uncommon)
3. Century Club (Rare)
4. Series Champion (Uncommon)
5. Genre Expert (Rare)
6. Movie Buff (Uncommon)
7. Critic (Uncommon)
8. Early Adopter (Legendary)
9. Social Butterfly (Rare)
10. Rewatcher (Epic)

## Troubleshooting

### Error: "permission denied for schema public"

This usually means RLS is blocking the operation. Check:
1. Your anon key is correct
2. The RLS policies are set up properly
3. You're passing the correct user context

### Error: "relation does not exist"

The schema hasn't been run yet. Follow the setup instructions above.

### Tables not showing

Refresh your browser and check if you're in the correct project.
