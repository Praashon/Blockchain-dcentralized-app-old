/**
 * TMDB API Integration
 * 
 * The Movie Database (TMDB) API service for fetching movie and TV series data.
 * Sign up at https://www.themoviedb.org/ to get your API key.
 */

import axios from 'axios';

// API Configuration
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';
const API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY;

// Check if API key is configured
const isApiConfigured = !!API_KEY && API_KEY !== 'YOUR_TMDB_API_KEY_HERE';

// Warn if API key is missing
if (!isApiConfigured && typeof window !== 'undefined') {
  console.warn(
    '⚠️ TMDB API key is not configured. Please set NEXT_PUBLIC_TMDB_API_KEY in your .env.local file.\n' +
    'Get your free API key from: https://www.themoviedb.org/settings/api'
  );
}

// Image sizes available from TMDB
export const IMAGE_SIZES = {
  poster: {
    small: 'w185',
    medium: 'w342',
    large: 'w500',
    original: 'original',
  },
  backdrop: {
    small: 'w300',
    medium: 'w780',
    large: 'w1280',
    original: 'original',
  },
  profile: {
    small: 'w45',
    medium: 'w185',
    large: 'h632',
    original: 'original',
  },
};

// Types
export interface TMDBMovie {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
  genre_ids: number[];
  adult: boolean;
  original_language: string;
  media_type?: 'movie';
}

export interface TMDBSeries {
  id: number;
  name: string;
  original_name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  first_air_date: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
  genre_ids: number[];
  origin_country: string[];
  original_language: string;
  media_type?: 'tv';
}

export interface TMDBMovieDetails extends TMDBMovie {
  runtime: number;
  genres: { id: number; name: string }[];
  production_companies: { id: number; name: string; logo_path: string | null }[];
  status: string;
  tagline: string;
  budget: number;
  revenue: number;
  imdb_id: string | null;
}

export interface TMDBSeriesDetails extends TMDBSeries {
  number_of_seasons: number;
  number_of_episodes: number;
  genres: { id: number; name: string }[];
  episode_run_time: number[];
  status: string;
  tagline: string;
  networks: { id: number; name: string; logo_path: string | null }[];
  created_by: { id: number; name: string }[];
}

export interface SearchResult {
  id: number;
  title?: string;
  name?: string;
  media_type: 'movie' | 'tv' | 'person';
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  release_date?: string;
  first_air_date?: string;
  vote_average: number;
  genre_ids?: number[];
}

export interface Genre {
  id: number;
  name: string;
}

// Axios instance with default config
const tmdbClient = axios.create({
  baseURL: TMDB_BASE_URL,
  params: {
    api_key: API_KEY,
    language: 'en-US',
  },
});

// Helper to check API availability before requests
const checkApiKey = () => {
  if (!isApiConfigured) {
    throw new Error(
      'TMDB API key is not configured. Please set NEXT_PUBLIC_TMDB_API_KEY in your .env.local file.'
    );
  }
};

// ============================================================
// HELPER FUNCTIONS
// ============================================================

/**
 * Get full image URL from TMDB path
 */
export const getImageUrl = (
  path: string | null,
  size: string = IMAGE_SIZES.poster.medium
): string => {
  if (!path) return '/placeholder-poster.svg';
  return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
};

/**
 * Format release year from date string
 */
export const getYear = (dateString: string | undefined): number | null => {
  if (!dateString) return null;
  return new Date(dateString).getFullYear();
};

/**
 * Get primary genre name from genre IDs
 */
export const getPrimaryGenre = (genreIds: number[], genreMap: Map<number, string>): string => {
  if (genreIds.length === 0) return 'Unknown';
  return genreMap.get(genreIds[0]) || 'Unknown';
};

// ============================================================
// SEARCH
// ============================================================

/**
 * Search for movies, TV shows, and people
 */
export const searchMulti = async (
  query: string,
  page: number = 1
): Promise<{ results: SearchResult[]; totalPages: number; totalResults: number }> => {
  if (!isApiConfigured) {
    console.warn('TMDB API not configured - returning empty results');
    return { results: [], totalPages: 0, totalResults: 0 };
  }
  try {
    const response = await tmdbClient.get('/search/multi', {
      params: { query, page, include_adult: false },
    });

    // Filter out person results
    const results = response.data.results.filter(
      (item: SearchResult) => item.media_type !== 'person'
    );

    return {
      results,
      totalPages: response.data.total_pages,
      totalResults: response.data.total_results,
    };
  } catch (error) {
    console.error('TMDB search error:', error);
    return { results: [], totalPages: 0, totalResults: 0 };
  }
};

/**
 * Search for movies only
 */
export const searchMovies = async (
  query: string,
  page: number = 1
): Promise<{ results: TMDBMovie[]; totalPages: number }> => {
  try {
    const response = await tmdbClient.get('/search/movie', {
      params: { query, page, include_adult: false },
    });

    return {
      results: response.data.results,
      totalPages: response.data.total_pages,
    };
  } catch (error) {
    console.error('TMDB movie search error:', error);
    return { results: [], totalPages: 0 };
  }
};

/**
 * Search for TV series only
 */
export const searchTVSeries = async (
  query: string,
  page: number = 1
): Promise<{ results: TMDBSeries[]; totalPages: number }> => {
  try {
    const response = await tmdbClient.get('/search/tv', {
      params: { query, page, include_adult: false },
    });

    return {
      results: response.data.results,
      totalPages: response.data.total_pages,
    };
  } catch (error) {
    console.error('TMDB TV search error:', error);
    return { results: [], totalPages: 0 };
  }
};

// ============================================================
// MOVIE DETAILS
// ============================================================

/**
 * Get detailed movie information
 */
export const getMovieDetails = async (movieId: number): Promise<TMDBMovieDetails | null> => {
  try {
    const response = await tmdbClient.get(`/movie/${movieId}`);
    return response.data;
  } catch (error) {
    console.error('TMDB movie details error:', error);
    return null;
  }
};

/**
 * Get movie credits (cast and crew)
 */
export const getMovieCredits = async (movieId: number) => {
  try {
    const response = await tmdbClient.get(`/movie/${movieId}/credits`);
    return {
      cast: response.data.cast.slice(0, 10), // Top 10 cast
      crew: response.data.crew.filter(
        (member: { job: string }) =>
          member.job === 'Director' || member.job === 'Writer' || member.job === 'Producer'
      ),
    };
  } catch (error) {
    console.error('TMDB movie credits error:', error);
    return { cast: [], crew: [] };
  }
};

/**
 * Get similar movies
 */
export const getSimilarMovies = async (
  movieId: number,
  page: number = 1
): Promise<TMDBMovie[]> => {
  try {
    const response = await tmdbClient.get(`/movie/${movieId}/similar`, {
      params: { page },
    });
    return response.data.results;
  } catch (error) {
    console.error('TMDB similar movies error:', error);
    return [];
  }
};

/**
 * Get movie recommendations
 */
export const getMovieRecommendations = async (
  movieId: number,
  page: number = 1
): Promise<TMDBMovie[]> => {
  try {
    const response = await tmdbClient.get(`/movie/${movieId}/recommendations`, {
      params: { page },
    });
    return response.data.results;
  } catch (error) {
    console.error('TMDB movie recommendations error:', error);
    return [];
  }
};

// ============================================================
// TV SERIES DETAILS
// ============================================================

/**
 * Get detailed TV series information
 */
export const getTVSeriesDetails = async (seriesId: number): Promise<TMDBSeriesDetails | null> => {
  try {
    const response = await tmdbClient.get(`/tv/${seriesId}`);
    return response.data;
  } catch (error) {
    console.error('TMDB TV details error:', error);
    return null;
  }
};

/**
 * Get TV series credits
 */
export const getTVSeriesCredits = async (seriesId: number) => {
  try {
    const response = await tmdbClient.get(`/tv/${seriesId}/credits`);
    return {
      cast: response.data.cast.slice(0, 10),
      crew: response.data.crew.filter(
        (member: { job: string }) =>
          member.job === 'Executive Producer' ||
          member.job === 'Creator' ||
          member.job === 'Director'
      ),
    };
  } catch (error) {
    console.error('TMDB TV credits error:', error);
    return { cast: [], crew: [] };
  }
};

/**
 * Get similar TV series
 */
export const getSimilarTVSeries = async (
  seriesId: number,
  page: number = 1
): Promise<TMDBSeries[]> => {
  try {
    const response = await tmdbClient.get(`/tv/${seriesId}/similar`, {
      params: { page },
    });
    return response.data.results;
  } catch (error) {
    console.error('TMDB similar TV error:', error);
    return [];
  }
};

// ============================================================
// TRENDING & DISCOVER
// ============================================================

/**
 * Get trending movies and TV shows
 */
export const getTrending = async (
  timeWindow: 'day' | 'week' = 'week',
  mediaType: 'all' | 'movie' | 'tv' = 'all'
): Promise<SearchResult[]> => {
  if (!isApiConfigured) {
    console.warn('TMDB API not configured - returning empty results');
    return [];
  }
  try {
    const response = await tmdbClient.get(`/trending/${mediaType}/${timeWindow}`);
    return response.data.results;
  } catch (error) {
    console.error('TMDB trending error:', error);
    return [];
  }
};

/**
 * Get popular movies
 */
export const getPopularMovies = async (page: number = 1): Promise<TMDBMovie[]> => {
  if (!isApiConfigured) {
    console.warn('TMDB API not configured - returning empty results');
    return [];
  }
  try {
    const response = await tmdbClient.get('/movie/popular', { params: { page } });
    return response.data.results;
  } catch (error) {
    console.error('TMDB popular movies error:', error);
    return [];
  }
};

/**
 * Get popular TV series
 */
export const getPopularTVSeries = async (page: number = 1): Promise<TMDBSeries[]> => {
  if (!isApiConfigured) {
    console.warn('TMDB API not configured - returning empty results');
    return [];
  }
  try {
    const response = await tmdbClient.get('/tv/popular', { params: { page } });
    return response.data.results;
  } catch (error) {
    console.error('TMDB popular TV error:', error);
    return [];
  }
};

/**
 * Get top rated movies
 */
export const getTopRatedMovies = async (page: number = 1): Promise<TMDBMovie[]> => {
  if (!isApiConfigured) {
    console.warn('TMDB API not configured - returning empty results');
    return [];
  }
  try {
    const response = await tmdbClient.get('/movie/top_rated', { params: { page } });
    return response.data.results;
  } catch (error) {
    console.error('TMDB top rated movies error:', error);
    return [];
  }
};

/**
 * Get top rated TV series
 */
export const getTopRatedTVSeries = async (page: number = 1): Promise<TMDBSeries[]> => {
  try {
    const response = await tmdbClient.get('/tv/top_rated', { params: { page } });
    return response.data.results;
  } catch (error) {
    console.error('TMDB top rated TV error:', error);
    return [];
  }
};

/**
 * Get now playing movies (in theaters)
 */
export const getNowPlayingMovies = async (page: number = 1): Promise<TMDBMovie[]> => {
  try {
    const response = await tmdbClient.get('/movie/now_playing', { params: { page } });
    return response.data.results;
  } catch (error) {
    console.error('TMDB now playing error:', error);
    return [];
  }
};

/**
 * Get upcoming movies
 */
export const getUpcomingMovies = async (page: number = 1): Promise<TMDBMovie[]> => {
  try {
    const response = await tmdbClient.get('/movie/upcoming', { params: { page } });
    return response.data.results;
  } catch (error) {
    console.error('TMDB upcoming error:', error);
    return [];
  }
};

/**
 * Discover movies with filters
 */
export const discoverMovies = async (options: {
  page?: number;
  sortBy?: string;
  genreId?: number;
  year?: number;
  voteAverageGte?: number;
}): Promise<{ results: TMDBMovie[]; totalPages: number }> => {
  try {
    const response = await tmdbClient.get('/discover/movie', {
      params: {
        page: options.page || 1,
        sort_by: options.sortBy || 'popularity.desc',
        with_genres: options.genreId,
        primary_release_year: options.year,
        'vote_average.gte': options.voteAverageGte,
        include_adult: false,
      },
    });

    return {
      results: response.data.results,
      totalPages: response.data.total_pages,
    };
  } catch (error) {
    console.error('TMDB discover movies error:', error);
    return { results: [], totalPages: 0 };
  }
};

/**
 * Discover TV series with filters
 */
export const discoverTVSeries = async (options: {
  page?: number;
  sortBy?: string;
  genreId?: number;
  firstAirDateYear?: number;
  voteAverageGte?: number;
}): Promise<{ results: TMDBSeries[]; totalPages: number }> => {
  try {
    const response = await tmdbClient.get('/discover/tv', {
      params: {
        page: options.page || 1,
        sort_by: options.sortBy || 'popularity.desc',
        with_genres: options.genreId,
        first_air_date_year: options.firstAirDateYear,
        'vote_average.gte': options.voteAverageGte,
        include_adult: false,
      },
    });

    return {
      results: response.data.results,
      totalPages: response.data.total_pages,
    };
  } catch (error) {
    console.error('TMDB discover TV error:', error);
    return { results: [], totalPages: 0 };
  }
};

// ============================================================
// GENRES
// ============================================================

/**
 * Get movie videos (trailers, clips, etc.)
 */
export const getMovieVideos = async (movieId: number): Promise<{ key: string; name: string; type: string; site: string }[]> => {
  try {
    const response = await tmdbClient.get(`/movie/${movieId}/videos`);
    return response.data.results.filter((v: { site: string }) => v.site === 'YouTube');
  } catch (error) {
    console.error('TMDB movie videos error:', error);
    return [];
  }
};

/**
 * Get TV series videos (trailers, clips, etc.)
 */
export const getTVSeriesVideos = async (seriesId: number): Promise<{ key: string; name: string; type: string; site: string }[]> => {
  try {
    const response = await tmdbClient.get(`/tv/${seriesId}/videos`);
    return response.data.results.filter((v: { site: string }) => v.site === 'YouTube');
  } catch (error) {
    console.error('TMDB TV videos error:', error);
    return [];
  }
};

/**
 * Get movie genres list
 */
export const getMovieGenres = async (): Promise<Genre[]> => {
  try {
    const response = await tmdbClient.get('/genre/movie/list');
    return response.data.genres;
  } catch (error) {
    console.error('TMDB movie genres error:', error);
    return [];
  }
};

/**
 * Get TV genres list
 */
export const getTVGenres = async (): Promise<Genre[]> => {
  try {
    const response = await tmdbClient.get('/genre/tv/list');
    return response.data.genres;
  } catch (error) {
    console.error('TMDB TV genres error:', error);
    return [];
  }
};

/**
 * Get all genres (movies + TV combined)
 */
export const getAllGenres = async (): Promise<Map<number, string>> => {
  try {
    const [movieGenres, tvGenres] = await Promise.all([
      getMovieGenres(),
      getTVGenres(),
    ]);

    const genreMap = new Map<number, string>();
    [...movieGenres, ...tvGenres].forEach((genre) => {
      genreMap.set(genre.id, genre.name);
    });

    return genreMap;
  } catch (error) {
    console.error('TMDB all genres error:', error);
    return new Map();
  }
};

// ============================================================
// UTILITY EXPORTS
// ============================================================

export const tmdbApi = {
  // Search
  searchMulti,
  searchMovies,
  searchTVSeries,

  // Movie Details
  getMovieDetails,
  getMovieCredits,
  getSimilarMovies,
  getMovieRecommendations,

  // TV Series Details
  getTVSeriesDetails,
  getTVSeriesCredits,
  getSimilarTVSeries,

  // Trending & Discover
  getTrending,
  getPopularMovies,
  getPopularTVSeries,
  getTopRatedMovies,
  getTopRatedTVSeries,
  getNowPlayingMovies,
  getUpcomingMovies,
  discoverMovies,
  discoverTVSeries,

  // Genres
  getMovieGenres,
  getTVGenres,
  getAllGenres,

  // Helpers
  getImageUrl,
  getYear,
  getPrimaryGenre,
};

export default tmdbApi;
