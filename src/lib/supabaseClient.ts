/**
 * Supabase Client Configuration
 * 
 * This file sets up the Supabase client for database operations
 * including user management, watchlist tracking, and achievements.
 */

import { createClient } from '@supabase/supabase-js';
import type { 
  User, 
  Movie, 
  WatchHistory, 
  Achievement as AchievementRow, 
  Friendship, 
  Review, 
  Activity 
} from '@/types/supabase';

// Environment variables with fallbacks for development
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Validate that the URL is actually a valid HTTP/HTTPS URL
const isValidUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

// Check if Supabase is configured with valid values
const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey && isValidUrl(supabaseUrl));

// Create the Supabase client (use 'any' to avoid complex type inference issues)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const _supabase = isSupabaseConfigured ? createClient(supabaseUrl, supabaseAnonKey) : null;

// Export for backward compatibility
export const supabase = _supabase;

// Helper to check if Supabase is available
export const isSupabaseAvailable = (): boolean => isSupabaseConfigured && _supabase !== null;

// Helper to get the client (throws if not available)
const db = () => {
  if (!_supabase) {
    throw new Error('Supabase not configured');
  }
  return _supabase;
};

// Warning for development
if (!isSupabaseConfigured && typeof window !== 'undefined') {
  console.warn(
    'Supabase is not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file.'
  );
}

// ============================================================
// USER OPERATIONS
// ============================================================

/**
 * Get or create user by wallet address
 */
export const getOrCreateUser = async (walletAddress: string) => {
  if (!isSupabaseAvailable()) {
    return { user: null, error: new Error('Supabase not configured') };
  }
  
  const client = db();
  
  // First, try to find existing user
  const { data: existingUser } = await client
    .from('users')
    .select('*')
    .eq('wallet_address', walletAddress.toLowerCase())
    .single();

  if (existingUser) {
    return { user: existingUser, error: null };
  }

  // If not found, create new user
  const { data: newUser, error: createError } = await client
    .from('users')
    .insert({
      wallet_address: walletAddress.toLowerCase(),
      is_public: true,
      total_movies_watched: 0,
      total_series_watched: 0,
      total_reviews: 0,
    })
    .select()
    .single();

  return { user: newUser, error: createError };
};

/**
 * Get user by wallet address
 */
export const getUserByWallet = async (walletAddress: string) => {
  if (!isSupabaseAvailable()) {
    return { user: null, error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('users')
    .select('*')
    .eq('wallet_address', walletAddress.toLowerCase())
    .single();

  return { user: data, error };
};

/**
 * Update user profile
 */
export const updateUserProfile = async (
  userId: string,
  updates: {
    username?: string;
    bio?: string;
    avatar_url?: string;
    is_public?: boolean;
  }
) => {
  if (!isSupabaseAvailable()) {
    return { user: null, error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('users')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();

  return { user: data, error };
};

/**
 * Check if username is available
 */
export const isUsernameAvailable = async (username: string): Promise<boolean> => {
  if (!supabase) return true;
  
  const { data } = await db()
    .from('users')
    .select('id')
    .eq('username', username.toLowerCase())
    .single();

  return !data;
};

// ============================================================
// MOVIE OPERATIONS
// ============================================================

/**
 * Get or create movie by TMDB ID
 */
export const getOrCreateMovie = async (movieData: {
  tmdb_id: string;
  title: string;
  poster_url?: string;
  release_year?: number;
  genres?: string[];
  type: 'movie' | 'series';
  overview?: string;
  vote_average?: number;
}) => {
  if (!isSupabaseAvailable()) {
    return { movie: null, error: new Error('Supabase not configured') };
  }
  
  // First, try to find existing movie
  const { data: existingMovie } = await db()
    .from('movies')
    .select('*')
    .eq('tmdb_id', movieData.tmdb_id)
    .single();

  if (existingMovie) {
    return { movie: existingMovie, error: null };
  }

  // Create new movie
  const { data: newMovie, error } = await db()
    .from('movies')
    .insert(movieData)
    .select()
    .single();

  return { movie: newMovie, error };
};

/**
 * Get movie by TMDB ID
 */
export const getMovieByTmdbId = async (tmdbId: string) => {
  if (!isSupabaseAvailable()) {
    return { movie: null, error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('movies')
    .select('*')
    .eq('tmdb_id', tmdbId)
    .single();

  return { movie: data, error };
};

// ============================================================
// WATCH HISTORY OPERATIONS
// ============================================================

/**
 * Add movie to watch history
 */
export const addToWatchHistory = async (entry: {
  user_id: string;
  movie_id: string;
  tmdb_id: string;
  status: 'watching' | 'completed' | 'plan_to_watch' | 'dropped';
  rating?: number;
  review?: string;
  notes?: string;
  transaction_hash?: string;
  is_verified?: boolean;
}) => {
  if (!isSupabaseAvailable()) {
    return { watchEntry: null, error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('watch_history')
    .insert(entry)
    .select()
    .single();

  return { watchEntry: data, error };
};

/**
 * Update watch history entry
 */
export const updateWatchHistory = async (
  entryId: string,
  updates: {
    status?: string;
    rating?: number;
    review?: string;
    notes?: string;
    transaction_hash?: string;
    is_verified?: boolean;
  }
) => {
  if (!isSupabaseAvailable()) {
    return { watchEntry: null, error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('watch_history')
    .update(updates)
    .eq('id', entryId)
    .select()
    .single();

  return { watchEntry: data, error };
};

/**
 * Get user's watch history
 */
export const getUserWatchHistory = async (
  userId: string,
  options?: {
    status?: string;
    limit?: number;
    offset?: number;
    orderBy?: string;
  }
) => {
  if (!isSupabaseAvailable()) {
    return { watchHistory: [], error: new Error('Supabase not configured') };
  }
  
  let query = db()
    .from('watch_history')
    .select(`
      *,
      movies (*)
    `)
    .eq('user_id', userId);

  if (options?.status) {
    query = query.eq('status', options.status);
  }

  if (options?.orderBy) {
    query = query.order(options.orderBy, { ascending: false });
  } else {
    query = query.order('watched_at', { ascending: false });
  }

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  if (options?.offset) {
    query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
  }

  const { data, error } = await query;

  return { watchHistory: data, error };
};

/**
 * Check if user has watched a movie
 */
export const hasUserWatchedMovie = async (userId: string, tmdbId: string) => {
  if (!supabase) return false;
  
  const { data } = await db()
    .from('watch_history')
    .select('id')
    .eq('user_id', userId)
    .eq('tmdb_id', tmdbId)
    .single();

  return !!data;
};

/**
 * Get watch entry for specific movie
 */
export const getWatchEntry = async (userId: string, tmdbId: string) => {
  if (!isSupabaseAvailable()) {
    return { watchEntry: null, error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('watch_history')
    .select(`
      *,
      movies (*)
    `)
    .eq('user_id', userId)
    .eq('tmdb_id', tmdbId)
    .single();

  return { watchEntry: data, error };
};

/**
 * Delete watch history entry
 */
export const deleteWatchEntry = async (entryId: string) => {
  if (!isSupabaseAvailable()) {
    return { error: new Error('Supabase not configured') };
  }
  
  const { error } = await db()
    .from('watch_history')
    .delete()
    .eq('id', entryId);

  return { error };
};

/**
 * Get user watch statistics
 */
export const getUserWatchStats = async (userId: string) => {
  if (!supabase) return null;
  
  const { data: watchHistory } = await db()
    .from('watch_history')
    .select('status, rating')
    .eq('user_id', userId);

  if (!watchHistory) return null;

  const stats = {
    total: watchHistory.length,
    completed: watchHistory.filter((w) => w.status === 'completed').length,
    watching: watchHistory.filter((w) => w.status === 'watching').length,
    planToWatch: watchHistory.filter((w) => w.status === 'plan_to_watch').length,
    dropped: watchHistory.filter((w) => w.status === 'dropped').length,
    averageRating: 0,
  };

  const ratedEntries = watchHistory.filter((w) => w.rating !== null);
  if (ratedEntries.length > 0) {
    stats.averageRating =
      ratedEntries.reduce((sum, w) => sum + (w.rating || 0), 0) / ratedEntries.length;
  }

  return stats;
};

// ============================================================
// ACHIEVEMENT OPERATIONS
// ============================================================

/**
 * Add achievement/badge
 */
export const addAchievement = async (achievement: {
  user_id: string;
  badge_type: string;
  badge_name: string;
  badge_description?: string;
  badge_image_url?: string;
  token_id?: number;
  transaction_hash: string;
}) => {
  if (!isSupabaseAvailable()) {
    return { achievement: null, error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('achievements')
    .insert(achievement)
    .select()
    .single();

  return { achievement: data, error };
};

/**
 * Get user achievements
 */
export const getUserAchievements = async (userId: string) => {
  if (!isSupabaseAvailable()) {
    return { achievements: [], error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('achievements')
    .select('*')
    .eq('user_id', userId)
    .order('earned_at', { ascending: false });

  return { achievements: data, error };
};

/**
 * Check if user has specific achievement
 */
export const hasAchievement = async (userId: string, badgeType: string) => {
  if (!supabase) return false;
  
  const { data } = await db()
    .from('achievements')
    .select('id')
    .eq('user_id', userId)
    .eq('badge_type', badgeType)
    .single();

  return !!data;
};

// ============================================================
// FRIENDSHIP OPERATIONS
// ============================================================

/**
 * Send friend request
 */
export const sendFriendRequest = async (requesterId: string, addresseeId: string) => {
  if (!isSupabaseAvailable()) {
    return { friendship: null, error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('friendships')
    .insert({
      requester_id: requesterId,
      addressee_id: addresseeId,
      status: 'pending',
    })
    .select()
    .single();

  return { friendship: data, error };
};

/**
 * Accept friend request
 */
export const acceptFriendRequest = async (friendshipId: string) => {
  if (!isSupabaseAvailable()) {
    return { friendship: null, error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('friendships')
    .update({
      status: 'accepted',
      responded_at: new Date().toISOString(),
    })
    .eq('id', friendshipId)
    .select()
    .single();

  return { friendship: data, error };
};

/**
 * Reject friend request
 */
export const rejectFriendRequest = async (friendshipId: string) => {
  if (!isSupabaseAvailable()) {
    return { friendship: null, error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('friendships')
    .update({
      status: 'rejected',
      responded_at: new Date().toISOString(),
    })
    .eq('id', friendshipId)
    .select()
    .single();

  return { friendship: data, error };
};

/**
 * Get user's friends
 */
export const getUserFriends = async (userId: string) => {
  if (!isSupabaseAvailable()) {
    return { friends: [], error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('friendships')
    .select(`
      *,
      requester:users!friendships_requester_id_fkey(*),
      addressee:users!friendships_addressee_id_fkey(*)
    `)
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
    .eq('status', 'accepted');

  return { friends: data, error };
};

/**
 * Get pending friend requests
 */
export const getPendingRequests = async (userId: string) => {
  if (!isSupabaseAvailable()) {
    return { requests: [], error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('friendships')
    .select(`
      *,
      requester:users!friendships_requester_id_fkey(*)
    `)
    .eq('addressee_id', userId)
    .eq('status', 'pending');

  return { requests: data, error };
};

/**
 * Remove friend
 */
export const removeFriend = async (friendshipId: string) => {
  if (!isSupabaseAvailable()) {
    return { error: new Error('Supabase not configured') };
  }
  
  const { error } = await db()
    .from('friendships')
    .delete()
    .eq('id', friendshipId);

  return { error };
};

// ============================================================
// ACTIVITY FEED OPERATIONS
// ============================================================

/**
 * Create activity feed entry
 */
export const createActivity = async (activity: {
  user_id: string;
  activity_type: string;
  movie_id?: string;
  achievement_id?: string;
  review_id?: string;
  content?: string;
  is_public?: boolean;
}) => {
  if (!isSupabaseAvailable()) {
    return { activity: null, error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('activity_feed')
    .insert(activity)
    .select()
    .single();

  return { activity: data, error };
};

/**
 * Get user's activity feed (their activities)
 */
export const getUserActivity = async (userId: string, limit = 20) => {
  if (!isSupabaseAvailable()) {
    return { activities: [], error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('activity_feed')
    .select(`
      *,
      movies (*)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  return { activities: data, error };
};

/**
 * Get friends' activity feed
 */
export const getFriendsActivity = async (userId: string, limit = 50) => {
  if (!isSupabaseAvailable()) {
    return { activities: [], error: new Error('Supabase not configured') };
  }
  
  // First get friend IDs
  const { friends } = await getUserFriends(userId);
  
  if (!friends || friends.length === 0) {
    return { activities: [], error: null };
  }

  const friendIds = friends.map((f) =>
    f.requester_id === userId ? f.addressee_id : f.requester_id
  );

  const { data, error } = await db()
    .from('activity_feed')
    .select(`
      *,
      users (*),
      movies (*)
    `)
    .in('user_id', friendIds)
    .eq('is_public', true)
    .order('created_at', { ascending: false })
    .limit(limit);

  return { activities: data, error };
};

// ============================================================
// REVIEW OPERATIONS
// ============================================================

/**
 * Create review
 */
export const createReview = async (review: {
  user_id: string;
  movie_id: string;
  watch_history_id?: string;
  title?: string;
  content: string;
  rating: number;
  is_spoiler?: boolean;
  is_public?: boolean;
}) => {
  if (!isSupabaseAvailable()) {
    return { review: null, error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('reviews')
    .insert(review)
    .select()
    .single();

  return { review: data, error };
};

/**
 * Get reviews for a movie
 */
export const getMovieReviews = async (movieId: string, limit = 20) => {
  if (!isSupabaseAvailable()) {
    return { reviews: [], error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('reviews')
    .select(`
      *,
      users (username, avatar_url, wallet_address)
    `)
    .eq('movie_id', movieId)
    .eq('is_public', true)
    .order('created_at', { ascending: false })
    .limit(limit);

  return { reviews: data, error };
};

/**
 * Get user's reviews
 */
export const getUserReviews = async (userId: string, limit = 20) => {
  if (!isSupabaseAvailable()) {
    return { reviews: [], error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('reviews')
    .select(`
      *,
      movies (*)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  return { reviews: data, error };
};

// ============================================================
// SEARCH & DISCOVERY
// ============================================================

/**
 * Search users by username
 */
export const searchUsers = async (query: string, limit = 10) => {
  if (!isSupabaseAvailable()) {
    return { users: [], error: new Error('Supabase not configured') };
  }
  
  const { data, error } = await db()
    .from('users')
    .select('id, username, wallet_address, avatar_url, total_movies_watched')
    .ilike('username', `%${query}%`)
    .eq('is_public', true)
    .limit(limit);

  return { users: data, error };
};

/**
 * Get public user profile
 */
export const getPublicProfile = async (walletAddress: string) => {
  if (!isSupabaseAvailable()) {
    return { profile: null, error: 'Supabase not configured' };
  }
  
  const { data: user } = await db()
    .from('users')
    .select('*')
    .eq('wallet_address', walletAddress.toLowerCase())
    .single();

  if (!user || !user.is_public) {
    return { profile: null, error: 'Profile not found or private' };
  }

  // Get their watch history
  const { watchHistory } = await getUserWatchHistory(user.id, { limit: 20 });

  // Get their achievements
  const { achievements } = await getUserAchievements(user.id);

  return {
    profile: {
      ...user,
      watchHistory,
      achievements,
    },
    error: null,
  };
};

// ============================================================
// ALIAS FUNCTIONS (for compatibility with page imports)
// ============================================================

/**
 * Get watch history - alias for getUserWatchHistory
 */
export const getWatchHistory = async (walletAddress: string, limit = 50, offset = 0) => {
  if (!isSupabaseAvailable()) {
    return [];
  }
  
  // First get user by wallet
  const { user } = await getUserByWallet(walletAddress);
  if (!user) return [];
  
  const { watchHistory } = await getUserWatchHistory(user.id, { limit, offset });
  return watchHistory || [];
};

/**
 * Get user stats
 */
export const getUserStats = async (walletAddress: string) => {
  if (!isSupabaseAvailable()) {
    return null;
  }
  
  const { user } = await getUserByWallet(walletAddress);
  if (!user) return null;
  
  return getUserWatchStats(user.id);
};

/**
 * Add to watchlist - simplified version
 */
export const addToWatchlist = async (walletAddress: string, tmdbId: number, mediaType: 'movie' | 'tv') => {
  if (!isSupabaseAvailable()) {
    return { error: new Error('Supabase not configured') };
  }
  
  // Get or create user
  const { user } = await getOrCreateUser(walletAddress);
  if (!user) return { error: new Error('Failed to get/create user') };
  
  // Get or create movie
  const { movie } = await getOrCreateMovie({
    tmdb_id: String(tmdbId),
    title: `Content ${tmdbId}`, // Placeholder, should be filled from TMDB
    type: mediaType === 'movie' ? 'movie' : 'series',
  });
  if (!movie) return { error: new Error('Failed to get/create movie') };
  
  // Add to watch history as plan_to_watch
  return addToWatchHistory({
    user_id: user.id,
    movie_id: movie.id,
    tmdb_id: String(tmdbId),
    status: 'plan_to_watch',
  });
};

/**
 * Mark as watched - simplified version
 */
export const markAsWatched = async (walletAddress: string, tmdbId: number, mediaType: 'movie' | 'tv') => {
  if (!isSupabaseAvailable()) {
    return { error: new Error('Supabase not configured') };
  }
  
  // Get user
  const { user } = await getUserByWallet(walletAddress);
  if (!user) return { error: new Error('User not found') };
  
  // Check if already in watch history
  const { watchEntry } = await getWatchEntry(user.id, String(tmdbId));
  
  if (watchEntry) {
    // Update existing entry
    return updateWatchHistory(watchEntry.id, { status: 'completed' });
  } else {
    // Get or create movie
    const { movie } = await getOrCreateMovie({
      tmdb_id: String(tmdbId),
      title: `Content ${tmdbId}`,
      type: mediaType === 'movie' ? 'movie' : 'series',
    });
    if (!movie) return { error: new Error('Failed to get/create movie') };
    
    // Create new entry as completed
    return addToWatchHistory({
      user_id: user.id,
      movie_id: movie.id,
      tmdb_id: String(tmdbId),
      status: 'completed',
    });
  }
};

/**
 * Get friends - alias for getUserFriends by wallet
 */
export const getFriends = async (walletAddress: string) => {
  if (!supabase) return [];
  
  const { user } = await getUserByWallet(walletAddress);
  if (!user) return [];
  
  const { friends } = await getUserFriends(user.id);
  return friends || [];
};

/**
 * Add friend by wallet address
 */
export const addFriend = async (requesterWallet: string, addresseeWallet: string) => {
  if (!isSupabaseAvailable()) {
    return { error: new Error('Supabase not configured') };
  }
  
  const { user: requester } = await getUserByWallet(requesterWallet);
  const { user: addressee } = await getUserByWallet(addresseeWallet);
  
  if (!requester || !addressee) {
    return { error: new Error('One or both users not found') };
  }
  
  return sendFriendRequest(requester.id, addressee.id);
};

/**
 * Get activities - alias for getUserActivity by wallet
 */
export const getActivities = async (walletAddress: string, limit = 20) => {
  if (!supabase) return [];
  
  const { user } = await getUserByWallet(walletAddress);
  if (!user) return [];
  
  const { activities } = await getUserActivity(user.id, limit);
  return activities || [];
};

/**
 * Get user watchlists
 */
export const getUserWatchlists = async (walletAddress: string) => {
  if (!supabase) return [];
  
  const { user } = await getUserByWallet(walletAddress);
  if (!user) return [];
  
  const { watchHistory } = await getUserWatchHistory(user.id);
  return watchHistory || [];
};

export default supabase;






