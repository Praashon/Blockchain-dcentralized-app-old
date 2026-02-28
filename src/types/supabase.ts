/**
 * Supabase Database Types
 * 
 * TypeScript interfaces for the database schema.
 * These types ensure type safety when working with Supabase.
 */

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          wallet_address: string;
          username: string | null;
          email: string | null;
          bio: string | null;
          avatar_url: string | null;
          is_public: boolean;
          total_movies_watched: number;
          total_series_watched: number;
          total_reviews: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          wallet_address: string;
          username?: string | null;
          email?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          is_public?: boolean;
          total_movies_watched?: number;
          total_series_watched?: number;
          total_reviews?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          wallet_address?: string;
          username?: string | null;
          email?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          is_public?: boolean;
          total_movies_watched?: number;
          total_series_watched?: number;
          total_reviews?: number;
          updated_at?: string;
        };
      };
      movies: {
        Row: {
          id: string;
          tmdb_id: string;
          title: string;
          original_title: string | null;
          overview: string | null;
          poster_url: string | null;
          backdrop_url: string | null;
          release_date: string | null;
          release_year: number | null;
          runtime: number | null;
          genres: string[] | null;
          type: 'movie' | 'series';
          original_language: string | null;
          vote_average: number | null;
          vote_count: number | null;
          popularity: number | null;
          seasons_count: number | null;
          episodes_count: number | null;
          status: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tmdb_id: string;
          title: string;
          original_title?: string | null;
          overview?: string | null;
          poster_url?: string | null;
          backdrop_url?: string | null;
          release_date?: string | null;
          release_year?: number | null;
          runtime?: number | null;
          genres?: string[] | null;
          type: 'movie' | 'series';
          original_language?: string | null;
          vote_average?: number | null;
          vote_count?: number | null;
          popularity?: number | null;
          seasons_count?: number | null;
          episodes_count?: number | null;
          status?: string | null;
        };
        Update: {
          tmdb_id?: string;
          title?: string;
          original_title?: string | null;
          overview?: string | null;
          poster_url?: string | null;
          backdrop_url?: string | null;
          release_date?: string | null;
          release_year?: number | null;
          runtime?: number | null;
          genres?: string[] | null;
          type?: 'movie' | 'series';
          original_language?: string | null;
          vote_average?: number | null;
          vote_count?: number | null;
          popularity?: number | null;
          seasons_count?: number | null;
          episodes_count?: number | null;
          status?: string | null;
        };
      };
      watch_history: {
        Row: {
          id: string;
          user_id: string;
          movie_id: string;
          tmdb_id: string;
          watched_at: string;
          status: 'watching' | 'completed' | 'plan_to_watch' | 'dropped';
          rating: number | null;
          review: string | null;
          notes: string | null;
          is_favorite: boolean;
          rewatch_count: number;
          transaction_hash: string | null;
          block_number: number | null;
          is_verified: boolean;
          verified_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          movie_id: string;
          tmdb_id: string;
          watched_at?: string;
          status: 'watching' | 'completed' | 'plan_to_watch' | 'dropped';
          rating?: number | null;
          review?: string | null;
          notes?: string | null;
          is_favorite?: boolean;
          rewatch_count?: number;
          transaction_hash?: string | null;
          block_number?: number | null;
          is_verified?: boolean;
          verified_at?: string | null;
        };
        Update: {
          watched_at?: string;
          status?: 'watching' | 'completed' | 'plan_to_watch' | 'dropped';
          rating?: number | null;
          review?: string | null;
          notes?: string | null;
          is_favorite?: boolean;
          rewatch_count?: number;
          transaction_hash?: string | null;
          block_number?: number | null;
          is_verified?: boolean;
          verified_at?: string | null;
        };
      };
      achievements: {
        Row: {
          id: string;
          user_id: string;
          badge_type: string;
          badge_name: string;
          badge_description: string | null;
          badge_image_url: string | null;
          token_id: number | null;
          contract_address: string | null;
          token_uri: string | null;
          transaction_hash: string;
          block_number: number | null;
          earned_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          badge_type: string;
          badge_name: string;
          badge_description?: string | null;
          badge_image_url?: string | null;
          token_id?: number | null;
          contract_address?: string | null;
          token_uri?: string | null;
          transaction_hash: string;
          block_number?: number | null;
          earned_at?: string;
        };
        Update: {
          badge_type?: string;
          badge_name?: string;
          badge_description?: string | null;
          badge_image_url?: string | null;
          token_id?: number | null;
          contract_address?: string | null;
          token_uri?: string | null;
          transaction_hash?: string;
          block_number?: number | null;
        };
      };
      friendships: {
        Row: {
          id: string;
          requester_id: string;
          addressee_id: string;
          status: 'pending' | 'accepted' | 'rejected' | 'blocked';
          requested_at: string;
          responded_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          requester_id: string;
          addressee_id: string;
          status?: 'pending' | 'accepted' | 'rejected' | 'blocked';
          requested_at?: string;
          responded_at?: string | null;
        };
        Update: {
          status?: 'pending' | 'accepted' | 'rejected' | 'blocked';
          responded_at?: string | null;
        };
      };
      reviews: {
        Row: {
          id: string;
          user_id: string;
          movie_id: string;
          watch_history_id: string | null;
          title: string | null;
          content: string;
          rating: number;
          is_spoiler: boolean;
          likes_count: number;
          comments_count: number;
          is_public: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          movie_id: string;
          watch_history_id?: string | null;
          title?: string | null;
          content: string;
          rating: number;
          is_spoiler?: boolean;
          likes_count?: number;
          comments_count?: number;
          is_public?: boolean;
        };
        Update: {
          title?: string | null;
          content?: string;
          rating?: number;
          is_spoiler?: boolean;
          is_public?: boolean;
        };
      };
      activity_feed: {
        Row: {
          id: string;
          user_id: string;
          activity_type: string;
          movie_id: string | null;
          achievement_id: string | null;
          review_id: string | null;
          content: string | null;
          is_public: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          activity_type: string;
          movie_id?: string | null;
          achievement_id?: string | null;
          review_id?: string | null;
          content?: string | null;
          is_public?: boolean;
        };
        Update: {
          activity_type?: string;
          movie_id?: string | null;
          achievement_id?: string | null;
          review_id?: string | null;
          content?: string | null;
          is_public?: boolean;
        };
      };
    };
  };
}

// Utility types for easier use
export type User = Database['public']['Tables']['users']['Row'];
export type Movie = Database['public']['Tables']['movies']['Row'];
export type WatchHistory = Database['public']['Tables']['watch_history']['Row'];
export type Achievement = Database['public']['Tables']['achievements']['Row'];
export type Friendship = Database['public']['Tables']['friendships']['Row'];
export type Review = Database['public']['Tables']['reviews']['Row'];
export type Activity = Database['public']['Tables']['activity_feed']['Row'];

// Extended types with relations
export interface WatchHistoryWithMovie extends WatchHistory {
  movies: Movie;
}

export interface ActivityWithDetails extends Activity {
  users?: User;
  movies?: Movie;
}

export interface FriendshipWithUsers extends Friendship {
  requester?: User;
  addressee?: User;
}

export interface ReviewWithUser extends Review {
  users: Pick<User, 'username' | 'avatar_url' | 'wallet_address'>;
}
