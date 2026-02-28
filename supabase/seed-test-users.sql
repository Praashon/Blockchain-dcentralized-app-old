-- ============================================================
-- TEST USERS - Run this in Supabase SQL Editor
-- ============================================================

-- Insert test users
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
ON CONFLICT (wallet_address) DO UPDATE SET
    username = EXCLUDED.username,
    display_name = EXCLUDED.display_name,
    bio = EXCLUDED.bio,
    favorite_genres = EXCLUDED.favorite_genres,
    social_links = EXCLUDED.social_links,
    is_verified = EXCLUDED.is_verified;

-- Add user stats for test users with random data
INSERT INTO user_stats (user_id, total_watched, movies_watched, series_watched, on_chain_count, badges_earned)
SELECT 
    id, 
    floor(random() * 100 + 10)::int as total_watched, 
    floor(random() * 60 + 5)::int as movies_watched, 
    floor(random() * 40 + 5)::int as series_watched,
    floor(random() * 20)::int as on_chain_count,
    floor(random() * 5)::int as badges_earned
FROM users 
WHERE wallet_address IN (
    '0x1111111111111111111111111111111111111111',
    '0x2222222222222222222222222222222222222222',
    '0x3333333333333333333333333333333333333333',
    '0x4444444444444444444444444444444444444444',
    '0x5555555555555555555555555555555555555555',
    '0x6666666666666666666666666666666666666666',
    '0x7777777777777777777777777777777777777777',
    '0x8888888888888888888888888888888888888888',
    '0x9999999999999999999999999999999999999999',
    '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
)
ON CONFLICT (user_id) DO UPDATE SET
    total_watched = EXCLUDED.total_watched,
    movies_watched = EXCLUDED.movies_watched,
    series_watched = EXCLUDED.series_watched,
    on_chain_count = EXCLUDED.on_chain_count,
    badges_earned = EXCLUDED.badges_earned;

-- Verify the inserted data
SELECT 
    u.display_name, 
    u.username, 
    u.wallet_address,
    u.is_verified,
    s.total_watched,
    s.on_chain_count,
    s.badges_earned
FROM users u
LEFT JOIN user_stats s ON u.id = s.user_id
ORDER BY u.created_at DESC
LIMIT 15;
