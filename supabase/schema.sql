-- ============================================================
-- WatchProof Database Schema for Supabase
-- Complete database setup for decentralized movie/series tracking
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- USERS TABLE
-- Stores user account information linked to wallet addresses
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet_address VARCHAR(42) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE,
    display_name VARCHAR(100),
    email VARCHAR(255) UNIQUE,
    avatar_url TEXT,
    bio TEXT,
    favorite_genres TEXT[] DEFAULT '{}',
    social_links JSONB DEFAULT '{}',
    preferences JSONB DEFAULT '{
        "showWatchedCount": true,
        "showBadges": true,
        "publicProfile": true
    }',
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster wallet lookups
CREATE INDEX IF NOT EXISTS idx_users_wallet ON users(wallet_address);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

-- ============================================================
-- CONTENT TABLE
-- Stores movie and TV series information from TMDB
-- ============================================================
CREATE TABLE IF NOT EXISTS content (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tmdb_id INTEGER NOT NULL,
    media_type VARCHAR(10) NOT NULL CHECK (media_type IN ('movie', 'tv')),
    title VARCHAR(500) NOT NULL,
    original_title VARCHAR(500),
    overview TEXT,
    poster_path VARCHAR(255),
    backdrop_path VARCHAR(255),
    release_date DATE,
    vote_average DECIMAL(3,1),
    vote_count INTEGER,
    genres TEXT[] DEFAULT '{}',
    runtime INTEGER,
    status VARCHAR(50),
    tagline TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(tmdb_id, media_type)
);

-- Index for TMDB lookups
CREATE INDEX IF NOT EXISTS idx_content_tmdb ON content(tmdb_id, media_type);

-- ============================================================
-- WATCHLIST TABLE
-- Stores user watchlist entries with status
-- ============================================================
CREATE TABLE IF NOT EXISTS watchlist (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content_id UUID NOT NULL REFERENCES content(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'plan_to_watch' 
        CHECK (status IN ('plan_to_watch', 'watching', 'completed', 'dropped', 'on_hold')),
    progress INTEGER DEFAULT 0,
    rating DECIMAL(2,1) CHECK (rating >= 0 AND rating <= 10),
    review TEXT,
    is_favorite BOOLEAN DEFAULT FALSE,
    added_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, content_id)
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_watchlist_user ON watchlist(user_id);
CREATE INDEX IF NOT EXISTS idx_watchlist_status ON watchlist(user_id, status);
CREATE INDEX IF NOT EXISTS idx_watchlist_completed ON watchlist(user_id, completed_at) WHERE completed_at IS NOT NULL;

-- ============================================================
-- ON-CHAIN PROOFS TABLE
-- Stores blockchain verification records
-- ============================================================
CREATE TABLE IF NOT EXISTS on_chain_proofs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content_id UUID NOT NULL REFERENCES content(id) ON DELETE CASCADE,
    tx_hash VARCHAR(66) NOT NULL,
    block_number BIGINT,
    chain_id INTEGER DEFAULT 11155111, -- Sepolia
    contract_address VARCHAR(42),
    verified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, content_id, chain_id)
);

-- Index for verification lookups
CREATE INDEX IF NOT EXISTS idx_proofs_user ON on_chain_proofs(user_id);
CREATE INDEX IF NOT EXISTS idx_proofs_tx ON on_chain_proofs(tx_hash);

-- ============================================================
-- BADGES TABLE
-- Stores available badge definitions
-- ============================================================
CREATE TABLE IF NOT EXISTS badges (
    id SERIAL PRIMARY KEY,
    badge_type INTEGER UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    image_url VARCHAR(255),
    threshold INTEGER NOT NULL,
    category VARCHAR(20) CHECK (category IN ('watching', 'social', 'special')),
    rarity VARCHAR(20) CHECK (rarity IN ('common', 'uncommon', 'rare', 'epic', 'legendary')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default badges
INSERT INTO badges (badge_type, name, description, image_url, threshold, category, rarity) VALUES
    (0, 'First Watch', 'Watched your very first movie on the platform!', '/badges/first-watch.svg', 1, 'watching', 'common'),
    (1, 'Binge Master', 'Watched 10 movies in a single month!', '/badges/binge-master.svg', 10, 'watching', 'uncommon'),
    (2, 'Century Club', 'Watched 100 movies total!', '/badges/century-club.svg', 100, 'watching', 'rare'),
    (3, 'Series Champion', 'Completed a full TV series!', '/badges/series-champion.svg', 1, 'watching', 'uncommon'),
    (4, 'Genre Expert', 'Watched 20+ movies in a single genre.', '/badges/genre-expert.svg', 20, 'watching', 'rare'),
    (5, 'Movie Buff', 'Watched 50 different movies.', '/badges/movie-buff.svg', 50, 'watching', 'uncommon'),
    (6, 'Critic', 'Rated 25+ movies.', '/badges/critic.svg', 25, 'social', 'uncommon'),
    (7, 'Early Adopter', 'One of the first 1000 users!', '/badges/early-adopter.svg', 1, 'special', 'legendary'),
    (8, 'Social Butterfly', 'Connected with 10+ friends.', '/badges/social-butterfly.svg', 10, 'social', 'rare'),
    (9, 'Rewatcher', 'Rewatched a movie 3+ times.', '/badges/rewatcher.svg', 3, 'watching', 'epic')
ON CONFLICT (badge_type) DO NOTHING;

-- ============================================================
-- USER BADGES TABLE
-- Stores badges earned by users
-- ============================================================
CREATE TABLE IF NOT EXISTS user_badges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    badge_id INTEGER NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
    earned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    tx_hash VARCHAR(66), -- NFT mint transaction
    token_id INTEGER, -- NFT token ID
    metadata JSONB DEFAULT '{}',
    UNIQUE(user_id, badge_id)
);

-- Index for user badge lookups
CREATE INDEX IF NOT EXISTS idx_user_badges_user ON user_badges(user_id);

-- ============================================================
-- USER STATS TABLE
-- Aggregated statistics for quick access
-- ============================================================
CREATE TABLE IF NOT EXISTS user_stats (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    total_watched INTEGER DEFAULT 0,
    movies_watched INTEGER DEFAULT 0,
    series_watched INTEGER DEFAULT 0,
    total_runtime_minutes INTEGER DEFAULT 0,
    on_chain_count INTEGER DEFAULT 0,
    badges_earned INTEGER DEFAULT 0,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    last_watch_date DATE,
    favorite_genre VARCHAR(50),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- GENRE STATS TABLE
-- Per-genre watch counts for users
-- ============================================================
CREATE TABLE IF NOT EXISTS user_genre_stats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    genre VARCHAR(50) NOT NULL,
    watch_count INTEGER DEFAULT 0,
    total_runtime INTEGER DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, genre)
);

-- Index for genre lookups
CREATE INDEX IF NOT EXISTS idx_genre_stats_user ON user_genre_stats(user_id);

-- ============================================================
-- ACTIVITY LOG TABLE
-- Stores user activity for feeds
-- ============================================================
CREATE TABLE IF NOT EXISTS activity_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    activity_type VARCHAR(30) NOT NULL 
        CHECK (activity_type IN ('watch', 'rating', 'review', 'badge', 'on_chain', 'follow')),
    content_id UUID REFERENCES content(id) ON DELETE SET NULL,
    badge_id INTEGER REFERENCES badges(id) ON DELETE SET NULL,
    metadata JSONB DEFAULT '{}',
    is_public BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for activity feeds
CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_log(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_public ON activity_log(created_at DESC) WHERE is_public = TRUE;

-- ============================================================
-- FOLLOWERS TABLE
-- Social connections between users
-- ============================================================
CREATE TABLE IF NOT EXISTS followers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(follower_id, following_id),
    CHECK (follower_id != following_id)
);

-- Indexes for follower queries
CREATE INDEX IF NOT EXISTS idx_followers_follower ON followers(follower_id);
CREATE INDEX IF NOT EXISTS idx_followers_following ON followers(following_id);

-- ============================================================
-- CONVERSATIONS TABLE
-- Stores conversation metadata between two users
-- ============================================================
CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    participant_1 VARCHAR(42) NOT NULL, -- wallet address
    participant_2 VARCHAR(42) NOT NULL, -- wallet address
    last_message_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(participant_1, participant_2),
    CHECK (participant_1 < participant_2) -- Ensure consistent ordering
);

-- Index for finding user's conversations
CREATE INDEX IF NOT EXISTS idx_conversations_p1 ON conversations(participant_1);
CREATE INDEX IF NOT EXISTS idx_conversations_p2 ON conversations(participant_2);

-- ============================================================
-- MESSAGES TABLE
-- Stores encrypted messages with blockchain signatures for MITM protection
-- ============================================================
CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_address VARCHAR(42) NOT NULL, -- wallet address of sender
    receiver_address VARCHAR(42) NOT NULL, -- wallet address of receiver
    content TEXT NOT NULL, -- message content
    signature TEXT NOT NULL, -- wallet signature of the message (proves authenticity)
    message_hash VARCHAR(66) NOT NULL, -- keccak256 hash of content + timestamp + sender
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for message queries
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_address);
CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_address);
CREATE INDEX IF NOT EXISTS idx_messages_unread ON messages(receiver_address, is_read) WHERE is_read = FALSE;

-- Enable realtime for messages table
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_content_updated_at ON content;
CREATE TRIGGER update_content_updated_at BEFORE UPDATE ON content
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_watchlist_updated_at ON watchlist;
CREATE TRIGGER update_watchlist_updated_at BEFORE UPDATE ON watchlist
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to update user stats when watchlist changes
CREATE OR REPLACE FUNCTION update_user_stats()
RETURNS TRIGGER AS $$
BEGIN
    -- Update or insert user stats
    INSERT INTO user_stats (user_id, total_watched, movies_watched, series_watched, last_watch_date, updated_at)
    SELECT 
        COALESCE(NEW.user_id, OLD.user_id),
        COUNT(*) FILTER (WHERE w.status = 'completed'),
        COUNT(*) FILTER (WHERE w.status = 'completed' AND c.media_type = 'movie'),
        COUNT(*) FILTER (WHERE w.status = 'completed' AND c.media_type = 'tv'),
        MAX(w.completed_at)::DATE,
        NOW()
    FROM watchlist w
    JOIN content c ON w.content_id = c.id
    WHERE w.user_id = COALESCE(NEW.user_id, OLD.user_id)
    ON CONFLICT (user_id) DO UPDATE SET
        total_watched = EXCLUDED.total_watched,
        movies_watched = EXCLUDED.movies_watched,
        series_watched = EXCLUDED.series_watched,
        last_watch_date = EXCLUDED.last_watch_date,
        updated_at = NOW();
    
    RETURN COALESCE(NEW, OLD);
END;
$$ language 'plpgsql';

-- Trigger for watchlist changes
DROP TRIGGER IF EXISTS update_stats_on_watchlist_change ON watchlist;
CREATE TRIGGER update_stats_on_watchlist_change
    AFTER INSERT OR UPDATE OR DELETE ON watchlist
    FOR EACH ROW EXECUTE FUNCTION update_user_stats();

-- Function to count user badges
CREATE OR REPLACE FUNCTION update_badge_count()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE user_stats
    SET badges_earned = (
        SELECT COUNT(*) FROM user_badges WHERE user_id = COALESCE(NEW.user_id, OLD.user_id)
    ),
    updated_at = NOW()
    WHERE user_id = COALESCE(NEW.user_id, OLD.user_id);
    
    RETURN COALESCE(NEW, OLD);
END;
$$ language 'plpgsql';

-- Trigger for badge changes
DROP TRIGGER IF EXISTS update_badge_count_trigger ON user_badges;
CREATE TRIGGER update_badge_count_trigger
    AFTER INSERT OR DELETE ON user_badges
    FOR EACH ROW EXECUTE FUNCTION update_badge_count();

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE on_chain_proofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE followers ENABLE ROW LEVEL SECURITY;

-- Users: Anyone can read public profiles, users can update their own
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON users;
CREATE POLICY "Public profiles are viewable by everyone"
    ON users FOR SELECT
    USING (preferences->>'publicProfile' = 'true' OR auth.uid()::text = id::text);

DROP POLICY IF EXISTS "Users can update own profile" ON users;
CREATE POLICY "Users can update own profile"
    ON users FOR UPDATE
    USING (auth.uid()::text = id::text);

DROP POLICY IF EXISTS "Users can insert own profile" ON users;
CREATE POLICY "Users can insert own profile"
    ON users FOR INSERT
    WITH CHECK (true);

-- Watchlist: Public if user profile is public
DROP POLICY IF EXISTS "Watchlist viewable if profile public" ON watchlist;
CREATE POLICY "Watchlist viewable if profile public"
    ON watchlist FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = watchlist.user_id 
            AND (users.preferences->>'publicProfile' = 'true' OR auth.uid()::text = users.id::text)
        )
    );

DROP POLICY IF EXISTS "Users can manage own watchlist" ON watchlist;
CREATE POLICY "Users can manage own watchlist"
    ON watchlist FOR ALL
    USING (auth.uid()::text = user_id::text);

-- User badges: Public
DROP POLICY IF EXISTS "Badges are public" ON user_badges;
CREATE POLICY "Badges are public"
    ON user_badges FOR SELECT
    USING (true);

-- User stats: Public if profile is public
DROP POLICY IF EXISTS "Stats viewable if profile public" ON user_stats;
CREATE POLICY "Stats viewable if profile public"
    ON user_stats FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = user_stats.user_id 
            AND (users.preferences->>'publicProfile' = 'true' OR auth.uid()::text = users.id::text)
        )
    );

-- Activity log: Public activities
DROP POLICY IF EXISTS "Public activities viewable" ON activity_log;
CREATE POLICY "Public activities viewable"
    ON activity_log FOR SELECT
    USING (is_public = true OR auth.uid()::text = user_id::text);

-- Followers: Public
DROP POLICY IF EXISTS "Followers are public" ON followers;
CREATE POLICY "Followers are public"
    ON followers FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Users can manage own follows" ON followers;
CREATE POLICY "Users can manage own follows"
    ON followers FOR ALL
    USING (auth.uid()::text = follower_id::text);

-- ============================================================
-- VIEWS FOR COMMON QUERIES
-- ============================================================

-- Public profile view
CREATE OR REPLACE VIEW public_profiles AS
SELECT 
    u.id,
    u.wallet_address,
    u.username,
    u.display_name,
    u.avatar_url,
    u.bio,
    u.favorite_genres,
    u.social_links,
    u.is_verified,
    u.created_at,
    COALESCE(s.total_watched, 0) as total_watched,
    COALESCE(s.movies_watched, 0) as movies_watched,
    COALESCE(s.series_watched, 0) as series_watched,
    COALESCE(s.on_chain_count, 0) as on_chain_count,
    COALESCE(s.badges_earned, 0) as badges_earned,
    (SELECT COUNT(*) FROM followers WHERE following_id = u.id) as follower_count,
    (SELECT COUNT(*) FROM followers WHERE follower_id = u.id) as following_count
FROM users u
LEFT JOIN user_stats s ON u.id = s.user_id
WHERE u.preferences->>'publicProfile' = 'true';

-- Leaderboard view
CREATE OR REPLACE VIEW leaderboard AS
SELECT 
    u.id,
    u.wallet_address,
    u.username,
    u.display_name,
    u.avatar_url,
    s.total_watched,
    s.on_chain_count,
    s.badges_earned,
    RANK() OVER (ORDER BY s.total_watched DESC) as rank
FROM users u
JOIN user_stats s ON u.id = s.user_id
WHERE u.preferences->>'publicProfile' = 'true'
ORDER BY s.total_watched DESC;

-- ============================================================
-- SAMPLE DATA (for testing)
-- ============================================================

-- Test users - Run these to populate with sample data
INSERT INTO users (wallet_address, username, display_name, bio, avatar_url, favorite_genres, social_links, is_verified) VALUES
    ('0x1111111111111111111111111111111111111111', 'movie_master', 'Movie Master', 'Been watching movies since the VHS era. Horror and Sci-Fi enthusiast! 🎬', NULL, ARRAY['Horror', 'Science Fiction', 'Thriller'], '{"twitter": "moviemaster", "discord": "MovieMaster#1234"}', true),
    ('0x2222222222222222222222222222222222222222', 'binge_queen', 'Binge Queen', 'I finish entire series in one weekend. No regrets! 📺', NULL, ARRAY['Drama', 'Comedy', 'Romance'], '{"twitter": "bingequeen"}', false),
    ('0x3333333333333333333333333333333333333333', 'anime_lord', 'Anime Lord', 'Anime is life. Currently watching 15 series simultaneously.', NULL, ARRAY['Animation', 'Action', 'Fantasy'], '{"discord": "AnimeLord#9999"}', true),
    ('0x4444444444444444444444444444444444444444', 'cinema_critic', 'Cinema Critic', 'Professional film critic. I rate everything honestly.', NULL, ARRAY['Drama', 'Documentary', 'Crime'], '{"twitter": "cinemacritic", "letterboxd": "cinemacritic"}', true),
    ('0x5555555555555555555555555555555555555555', 'horror_fan', 'Horror Fanatic', 'The scarier, the better! 👻 Looking for horror movie recommendations.', NULL, ARRAY['Horror', 'Thriller', 'Mystery'], '{}', false),
    ('0x6666666666666666666666666666666666666666', 'rom_com_lover', 'RomCom Lover', 'Hopeless romantic who believes in movie magic ❤️', NULL, ARRAY['Romance', 'Comedy', 'Drama'], '{"twitter": "romcomlover"}', false),
    ('0x7777777777777777777777777777777777777777', 'doc_hunter', 'Documentary Hunter', 'Truth is stranger than fiction. Documentary addict.', NULL, ARRAY['Documentary', 'History', 'Crime'], '{}', false),
    ('0x8888888888888888888888888888888888888888', 'action_hero', 'Action Hero', 'Explosions, car chases, and epic fights. Thats my jam! 💥', NULL, ARRAY['Action', 'Adventure', 'Science Fiction'], '{"discord": "ActionHero#5555"}', false),
    ('0x9999999999999999999999999999999999999999', 'indie_spirit', 'Indie Spirit', 'Supporting independent cinema. Mainstream is overrated.', NULL, ARRAY['Drama', 'Comedy', 'Romance'], '{"letterboxd": "indiespirit"}', true),
    ('0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'classic_collector', 'Classic Collector', 'If it was made before 1980, I have probably seen it twice.', NULL, ARRAY['Drama', 'Romance', 'Western'], '{}', false)
ON CONFLICT (wallet_address) DO NOTHING;

-- Add user stats for test users
INSERT INTO user_stats (user_id, total_watched, movies_watched, series_watched, on_chain_count, badges_earned)
SELECT id, 
    (random() * 100 + 10)::int, 
    (random() * 60 + 5)::int, 
    (random() * 40 + 5)::int,
    (random() * 20)::int,
    (random() * 5)::int
FROM users 
WHERE wallet_address LIKE '0x_____%'
ON CONFLICT (user_id) DO UPDATE SET
    total_watched = EXCLUDED.total_watched,
    movies_watched = EXCLUDED.movies_watched,
    series_watched = EXCLUDED.series_watched,
    on_chain_count = EXCLUDED.on_chain_count,
    badges_earned = EXCLUDED.badges_earned;

-- ============================================================
-- STORAGE SETUP (Run these in Supabase Dashboard > Storage)
-- ============================================================

-- Create storage bucket for profile images
-- Note: This needs to be done via the Supabase Dashboard or using the Supabase CLI
-- 1. Go to Storage in your Supabase Dashboard
-- 2. Create a new bucket called "profiles"
-- 3. Make it PUBLIC for avatar images to be visible
-- 4. Set the following policies:

-- Allow public read access to all files in the profiles bucket
-- CREATE POLICY "Public Access" ON storage.objects
--     FOR SELECT USING (bucket_id = 'profiles');

-- Allow authenticated users to upload their own avatars
-- CREATE POLICY "Users can upload avatars" ON storage.objects
--     FOR INSERT WITH CHECK (
--         bucket_id = 'profiles' AND 
--         (storage.foldername(name))[1] = 'avatars'
--     );

-- Allow users to update their own avatars
-- CREATE POLICY "Users can update own avatars" ON storage.objects
--     FOR UPDATE USING (
--         bucket_id = 'profiles' AND 
--         (storage.foldername(name))[1] = 'avatars'
--     );

-- Allow users to delete their own avatars  
-- CREATE POLICY "Users can delete own avatars" ON storage.objects
--     FOR DELETE USING (
--         bucket_id = 'profiles' AND
--         (storage.foldername(name))[1] = 'avatars'
--     );
