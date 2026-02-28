/**
 * Cloud Profile Service
 * 
 * Handles user profile data storage and retrieval using Supabase.
 * All data is stored in the cloud, making profiles visible to everyone.
 */

import { supabase, isSupabaseAvailable } from './supabaseClient';

// Re-export for convenience
export { isSupabaseAvailable };

export interface CloudProfile {
  id: string;
  wallet_address: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  favorite_genres: string[];
  social_links: {
    twitter?: string;
    discord?: string;
    letterboxd?: string;
    imdb?: string;
  };
  preferences: {
    showWatchedCount: boolean;
    showBadges: boolean;
    publicProfile: boolean;
  };
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface CloudProfileStats {
  total_watched: number;
  movies_watched: number;
  series_watched: number;
  on_chain_count: number;
  badges_earned: number;
}

// ============================================================
// PUBLIC PROFILE FUNCTIONS (No auth required)
// ============================================================

/**
 * Get a user's public profile by wallet address
 * This is PUBLIC - anyone can view
 */
export const getPublicProfile = async (walletAddress: string): Promise<CloudProfile | null> => {
  if (!isSupabaseAvailable() || !supabase) {
    console.error('Supabase not available');
    return null;
  }

  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('wallet_address', walletAddress.toLowerCase())
      .single();

    if (error) {
      // User doesn't exist yet
      if (error.code === 'PGRST116') {
        return null;
      }
      console.error('Error fetching profile:', error);
      return null;
    }

    // Check if profile is public
    const preferences = data.preferences || { publicProfile: true };
    if (!preferences.publicProfile) {
      return null; // Profile is private
    }

    return {
      id: data.id,
      wallet_address: data.wallet_address,
      username: data.username,
      display_name: data.display_name,
      avatar_url: data.avatar_url,
      bio: data.bio,
      favorite_genres: data.favorite_genres || [],
      social_links: data.social_links || {},
      preferences: data.preferences || {
        showWatchedCount: true,
        showBadges: true,
        publicProfile: true,
      },
      is_verified: data.is_verified || false,
      created_at: data.created_at,
      updated_at: data.updated_at,
    };
  } catch (error) {
    console.error('Error in getPublicProfile:', error);
    return null;
  }
};

/**
 * Get user stats by wallet address
 * This is PUBLIC - anyone can view
 */
export const getPublicStats = async (walletAddress: string): Promise<CloudProfileStats | null> => {
  if (!isSupabaseAvailable() || !supabase) {
    return null;
  }

  try {
    // First get the user ID
    const { data: user } = await supabase
      .from('users')
      .select('id')
      .eq('wallet_address', walletAddress.toLowerCase())
      .single();

    if (!user) return null;

    // Get stats from user_stats table
    const { data: stats } = await supabase
      .from('user_stats')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (stats) {
      return {
        total_watched: stats.total_watched || 0,
        movies_watched: stats.movies_watched || 0,
        series_watched: stats.series_watched || 0,
        on_chain_count: stats.on_chain_count || 0,
        badges_earned: stats.badges_earned || 0,
      };
    }

    // If no stats record, count from watchlist
    const { count: watchlistCount } = await supabase
      .from('watchlist')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'completed');

    return {
      total_watched: watchlistCount || 0,
      movies_watched: 0,
      series_watched: 0,
      on_chain_count: 0,
      badges_earned: 0,
    };
  } catch (error) {
    console.error('Error fetching stats:', error);
    return null;
  }
};

/**
 * Check if a wallet address has a profile
 */
export const profileExists = async (walletAddress: string): Promise<boolean> => {
  if (!isSupabaseAvailable() || !supabase) {
    return false;
  }

  try {
    const { data, error } = await supabase
      .from('users')
      .select('id')
      .eq('wallet_address', walletAddress.toLowerCase())
      .single();

    return !error && !!data;
  } catch {
    return false;
  }
};

// ============================================================
// AUTHENTICATED PROFILE FUNCTIONS (Wallet connection required)
// ============================================================

/**
 * Create or update a user profile (requires wallet connection)
 */
export const upsertProfile = async (
  walletAddress: string,
  profileData: Partial<Omit<CloudProfile, 'id' | 'wallet_address' | 'created_at' | 'updated_at'>>
): Promise<CloudProfile | null> => {
  if (!isSupabaseAvailable() || !supabase) {
    console.error('Supabase not available');
    return null;
  }

  try {
    const { data, error } = await supabase
      .from('users')
      .upsert({
        wallet_address: walletAddress.toLowerCase(),
        ...profileData,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'wallet_address',
      })
      .select()
      .single();

    if (error) {
      console.error('Error upserting profile:', error);
      return null;
    }

    return data as CloudProfile;
  } catch (error) {
    console.error('Error in upsertProfile:', error);
    return null;
  }
};

/**
 * Update profile avatar
 */
export const updateAvatar = async (
  walletAddress: string,
  avatarUrl: string | null
): Promise<boolean> => {
  if (!isSupabaseAvailable() || !supabase) {
    return false;
  }

  try {
    const { error } = await supabase
      .from('users')
      .update({ 
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      })
      .eq('wallet_address', walletAddress.toLowerCase());

    return !error;
  } catch {
    return false;
  }
};

/**
 * Get own profile (for editing) - creates if doesn't exist
 */
export const getOrCreateOwnProfile = async (walletAddress: string): Promise<CloudProfile | null> => {
  if (!isSupabaseAvailable() || !supabase) {
    return null;
  }

  try {
    // Try to get existing profile
    const { data: existing } = await supabase
      .from('users')
      .select('*')
      .eq('wallet_address', walletAddress.toLowerCase())
      .single();

    if (existing) {
      return existing as CloudProfile;
    }

    // Create new profile
    const { data: created, error } = await supabase
      .from('users')
      .insert({
        wallet_address: walletAddress.toLowerCase(),
        preferences: {
          showWatchedCount: true,
          showBadges: true,
          publicProfile: true,
        },
        favorite_genres: [],
        social_links: {},
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating profile:', error);
      return null;
    }

    return created as CloudProfile;
  } catch (error) {
    console.error('Error in getOrCreateOwnProfile:', error);
    return null;
  }
};

// ============================================================
// WATCHLIST FUNCTIONS (Authenticated)
// ============================================================

export interface WatchlistItem {
  id: string;
  tmdb_id: number;
  media_type: 'movie' | 'tv';
  status: 'plan_to_watch' | 'watching' | 'completed' | 'dropped' | 'on_hold';
  rating: number | null;
  review: string | null;
  is_favorite: boolean;
  added_at: string;
  completed_at: string | null;
}

/**
 * Get user's watchlist
 */
export const getWatchlist = async (walletAddress: string): Promise<WatchlistItem[]> => {
  if (!isSupabaseAvailable() || !supabase) {
    return [];
  }

  try {
    // Get user ID
    const { data: user } = await supabase
      .from('users')
      .select('id')
      .eq('wallet_address', walletAddress.toLowerCase())
      .single();

    if (!user) return [];

    const { data, error } = await supabase
      .from('watchlist')
      .select(`
        id,
        status,
        rating,
        review,
        is_favorite,
        added_at,
        completed_at,
        content (
          tmdb_id,
          media_type
        )
      `)
      .eq('user_id', user.id)
      .order('added_at', { ascending: false });

    if (error) {
      console.error('Error fetching watchlist:', error);
      return [];
    }

    return (data || []).map((item: any) => ({
      id: item.id,
      tmdb_id: item.content?.tmdb_id,
      media_type: item.content?.media_type,
      status: item.status,
      rating: item.rating,
      review: item.review,
      is_favorite: item.is_favorite,
      added_at: item.added_at,
      completed_at: item.completed_at,
    }));
  } catch (error) {
    console.error('Error in getWatchlist:', error);
    return [];
  }
};

/**
 * Add item to watchlist
 */
export const addToWatchlist = async (
  walletAddress: string,
  tmdbId: number,
  mediaType: 'movie' | 'tv',
  contentData: {
    title: string;
    poster_path?: string;
    overview?: string;
    release_date?: string;
    vote_average?: number;
  }
): Promise<boolean> => {
  if (!isSupabaseAvailable() || !supabase) {
    return false;
  }

  try {
    // Get or create user
    let { data: user } = await supabase
      .from('users')
      .select('id')
      .eq('wallet_address', walletAddress.toLowerCase())
      .single();

    if (!user) {
      // Create user
      const { data: newUser, error: userError } = await supabase
        .from('users')
        .insert({ wallet_address: walletAddress.toLowerCase() })
        .select('id')
        .single();
      
      if (userError) return false;
      user = newUser;
    }

    // Get or create content
    let { data: content } = await supabase
      .from('content')
      .select('id')
      .eq('tmdb_id', tmdbId)
      .eq('media_type', mediaType)
      .single();

    if (!content) {
      const { data: newContent, error: contentError } = await supabase
        .from('content')
        .insert({
          tmdb_id: tmdbId,
          media_type: mediaType,
          title: contentData.title,
          poster_path: contentData.poster_path,
          overview: contentData.overview,
          release_date: contentData.release_date,
          vote_average: contentData.vote_average,
        })
        .select('id')
        .single();

      if (contentError) return false;
      content = newContent;
    }

    // Add to watchlist
    const { error } = await supabase
      .from('watchlist')
      .upsert({
        user_id: user.id,
        content_id: content.id,
        status: 'plan_to_watch',
        added_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id,content_id',
      });

    return !error;
  } catch (error) {
    console.error('Error adding to watchlist:', error);
    return false;
  }
};

/**
 * Mark item as watched
 */
export const markAsWatched = async (
  walletAddress: string,
  tmdbId: number,
  mediaType: 'movie' | 'tv'
): Promise<boolean> => {
  if (!isSupabaseAvailable() || !supabase) {
    return false;
  }

  try {
    // Get user
    const { data: user } = await supabase
      .from('users')
      .select('id')
      .eq('wallet_address', walletAddress.toLowerCase())
      .single();

    if (!user) return false;

    // Get content
    const { data: content } = await supabase
      .from('content')
      .select('id')
      .eq('tmdb_id', tmdbId)
      .eq('media_type', mediaType)
      .single();

    if (!content) return false;

    // Update watchlist
    const { error } = await supabase
      .from('watchlist')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', user.id)
      .eq('content_id', content.id);

    return !error;
  } catch (error) {
    console.error('Error marking as watched:', error);
    return false;
  }
};

/**
 * Remove item from watchlist
 */
export const removeFromWatchlist = async (
  walletAddress: string,
  tmdbId: number,
  mediaType: 'movie' | 'tv'
): Promise<boolean> => {
  if (!isSupabaseAvailable() || !supabase) {
    return false;
  }

  try {
    // Get user
    const { data: user } = await supabase
      .from('users')
      .select('id')
      .eq('wallet_address', walletAddress.toLowerCase())
      .single();

    if (!user) return false;

    // Get content
    const { data: content } = await supabase
      .from('content')
      .select('id')
      .eq('tmdb_id', tmdbId)
      .eq('media_type', mediaType)
      .single();

    if (!content) return false;

    // Delete from watchlist
    const { error } = await supabase
      .from('watchlist')
      .delete()
      .eq('user_id', user.id)
      .eq('content_id', content.id);

    return !error;
  } catch (error) {
    console.error('Error removing from watchlist:', error);
    return false;
  }
};

// ============================================================
// HELPER FUNCTIONS
// ============================================================

/**
 * Format wallet address for display
 */
export const formatAddress = (address: string): string => {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

/**
 * Get display name from profile
 */
export const getDisplayName = (profile: CloudProfile | null, walletAddress?: string): string => {
  if (profile?.display_name) return profile.display_name;
  if (profile?.username) return profile.username;
  if (profile?.wallet_address) return formatAddress(profile.wallet_address);
  if (walletAddress) return formatAddress(walletAddress);
  return 'Anonymous';
};

// ============================================================
// AVATAR UPLOAD (Supabase Storage)
// ============================================================

/**
 * Upload avatar image to Supabase Storage
 * Returns the public URL of the uploaded image
 */
export const uploadAvatar = async (
  walletAddress: string,
  file: File
): Promise<string | null> => {
  if (!isSupabaseAvailable() || !supabase) {
    console.error('Supabase not available');
    return null;
  }

  try {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      console.error('File must be an image');
      return null;
    }

    // Validate file size (max 2MB)
    const maxSize = 2 * 1024 * 1024; // 2MB
    if (file.size > maxSize) {
      console.error('File size must be less than 2MB');
      return null;
    }

    // Generate unique filename
    const fileExt = file.name.split('.').pop();
    const fileName = `${walletAddress.toLowerCase()}-${Date.now()}.${fileExt}`;
    const filePath = `avatars/${fileName}`;

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('profiles')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
      });

    if (error) {
      console.error('Error uploading avatar:', error);
      return null;
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('profiles')
      .getPublicUrl(data.path);

    const publicUrl = urlData.publicUrl;

    // Update profile with new avatar URL
    await updateAvatar(walletAddress, publicUrl);

    return publicUrl;
  } catch (error) {
    console.error('Error in uploadAvatar:', error);
    return null;
  }
};

/**
 * Delete avatar from Supabase Storage
 */
export const deleteAvatar = async (walletAddress: string): Promise<boolean> => {
  if (!isSupabaseAvailable() || !supabase) {
    return false;
  }

  try {
    // List files for this wallet
    const { data: files, error: listError } = await supabase.storage
      .from('profiles')
      .list('avatars', {
        search: walletAddress.toLowerCase(),
      });

    if (listError || !files || files.length === 0) {
      return false;
    }

    // Delete all avatar files for this wallet
    const filePaths = files.map(f => `avatars/${f.name}`);
    const { error: deleteError } = await supabase.storage
      .from('profiles')
      .remove(filePaths);

    if (deleteError) {
      console.error('Error deleting avatar:', deleteError);
      return false;
    }

    // Clear avatar URL in profile
    await updateAvatar(walletAddress, null);

    return true;
  } catch (error) {
    console.error('Error in deleteAvatar:', error);
    return false;
  }
};

export default {
  getPublicProfile,
  getPublicStats,
  profileExists,
  upsertProfile,
  updateAvatar,
  uploadAvatar,
  deleteAvatar,
  getOrCreateOwnProfile,
  getWatchlist,
  addToWatchlist,
  markAsWatched,
  removeFromWatchlist,
  formatAddress,
  getDisplayName,
};
