/**
 * Local Watchlist Service
 * 
 * Provides local storage-based watchlist functionality as a fallback
 * when Supabase is not configured or for offline support.
 */

export interface LocalWatchlistItem {
  id: number;
  tmdbId: number;
  mediaType: 'movie' | 'tv';
  title: string;
  posterPath: string | null;
  status: 'plan_to_watch' | 'watching' | 'completed' | 'dropped';
  addedAt: string;
  watchedAt?: string;
  rating?: number;
  onChain: boolean;
  txHash?: string;
}

const WATCHLIST_KEY = 'watchproof_watchlist';
const WATCHED_KEY = 'watchproof_watched';

/**
 * Get all items from local watchlist
 */
export const getLocalWatchlist = (): LocalWatchlistItem[] => {
  if (typeof window === 'undefined') return [];
  
  try {
    const data = localStorage.getItem(WATCHLIST_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error reading local watchlist:', error);
    return [];
  }
};

/**
 * Save watchlist to local storage
 */
const saveLocalWatchlist = (items: LocalWatchlistItem[]): void => {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(items));
    // Dispatch custom event for reactivity
    window.dispatchEvent(new CustomEvent('watchlist-updated', { detail: items }));
  } catch (error) {
    console.error('Error saving local watchlist:', error);
  }
};

/**
 * Add item to local watchlist
 */
export const addToLocalWatchlist = (item: {
  tmdbId: number;
  mediaType: 'movie' | 'tv';
  title: string;
  posterPath: string | null;
}): LocalWatchlistItem | null => {
  const watchlist = getLocalWatchlist();
  
  // Check if already exists
  const existingIndex = watchlist.findIndex(
    (w) => w.tmdbId === item.tmdbId && w.mediaType === item.mediaType
  );
  
  if (existingIndex >= 0) {
    // Already in watchlist
    return watchlist[existingIndex];
  }
  
  const newItem: LocalWatchlistItem = {
    id: Date.now(),
    tmdbId: item.tmdbId,
    mediaType: item.mediaType,
    title: item.title,
    posterPath: item.posterPath,
    status: 'plan_to_watch',
    addedAt: new Date().toISOString(),
    onChain: false,
  };
  
  watchlist.unshift(newItem);
  saveLocalWatchlist(watchlist);
  
  return newItem;
};

/**
 * Mark item as watched in local watchlist
 */
export const markAsWatchedLocal = (
  tmdbId: number,
  mediaType: 'movie' | 'tv',
  txHash?: string
): LocalWatchlistItem | null => {
  const watchlist = getLocalWatchlist();
  
  const existingIndex = watchlist.findIndex(
    (w) => w.tmdbId === tmdbId && w.mediaType === mediaType
  );
  
  if (existingIndex >= 0) {
    // Update existing item
    watchlist[existingIndex] = {
      ...watchlist[existingIndex],
      status: 'completed',
      watchedAt: new Date().toISOString(),
      onChain: !!txHash,
      txHash,
    };
    saveLocalWatchlist(watchlist);
    return watchlist[existingIndex];
  }
  
  return null;
};

/**
 * Update item status in local watchlist
 */
export const updateLocalWatchlistStatus = (
  tmdbId: number,
  mediaType: 'movie' | 'tv',
  status: LocalWatchlistItem['status']
): boolean => {
  const watchlist = getLocalWatchlist();
  
  const existingIndex = watchlist.findIndex(
    (w) => w.tmdbId === tmdbId && w.mediaType === mediaType
  );
  
  if (existingIndex >= 0) {
    watchlist[existingIndex].status = status;
    if (status === 'completed') {
      watchlist[existingIndex].watchedAt = new Date().toISOString();
    }
    saveLocalWatchlist(watchlist);
    return true;
  }
  
  return false;
};

/**
 * Remove item from local watchlist
 */
export const removeFromLocalWatchlist = (tmdbId: number, mediaType: 'movie' | 'tv'): boolean => {
  const watchlist = getLocalWatchlist();
  
  const filteredList = watchlist.filter(
    (w) => !(w.tmdbId === tmdbId && w.mediaType === mediaType)
  );
  
  if (filteredList.length !== watchlist.length) {
    saveLocalWatchlist(filteredList);
    return true;
  }
  
  return false;
};

/**
 * Check if item is in local watchlist
 */
export const isInLocalWatchlist = (tmdbId: number, mediaType: 'movie' | 'tv'): boolean => {
  const watchlist = getLocalWatchlist();
  return watchlist.some((w) => w.tmdbId === tmdbId && w.mediaType === mediaType);
};

/**
 * Get item from local watchlist
 */
export const getLocalWatchlistItem = (
  tmdbId: number,
  mediaType: 'movie' | 'tv'
): LocalWatchlistItem | null => {
  const watchlist = getLocalWatchlist();
  return watchlist.find((w) => w.tmdbId === tmdbId && w.mediaType === mediaType) || null;
};

/**
 * Get local watchlist stats
 */
export const getLocalWatchlistStats = () => {
  const watchlist = getLocalWatchlist();
  
  return {
    total: watchlist.length,
    planToWatch: watchlist.filter((w) => w.status === 'plan_to_watch').length,
    watching: watchlist.filter((w) => w.status === 'watching').length,
    completed: watchlist.filter((w) => w.status === 'completed').length,
    dropped: watchlist.filter((w) => w.status === 'dropped').length,
    movies: watchlist.filter((w) => w.mediaType === 'movie').length,
    series: watchlist.filter((w) => w.mediaType === 'tv').length,
    onChain: watchlist.filter((w) => w.onChain).length,
  };
};

/**
 * Update on-chain status after successful blockchain transaction
 */
export const updateOnChainStatus = (
  tmdbId: number,
  mediaType: 'movie' | 'tv',
  txHash: string
): boolean => {
  const watchlist = getLocalWatchlist();
  
  const existingIndex = watchlist.findIndex(
    (w) => w.tmdbId === tmdbId && w.mediaType === mediaType
  );
  
  if (existingIndex >= 0) {
    watchlist[existingIndex].onChain = true;
    watchlist[existingIndex].txHash = txHash;
    saveLocalWatchlist(watchlist);
    return true;
  }
  
  return false;
};

/**
 * Rate an item in the watchlist
 */
export const rateLocalWatchlistItem = (
  tmdbId: number,
  mediaType: 'movie' | 'tv',
  rating: number
): boolean => {
  const watchlist = getLocalWatchlist();
  
  const existingIndex = watchlist.findIndex(
    (w) => w.tmdbId === tmdbId && w.mediaType === mediaType
  );
  
  if (existingIndex >= 0) {
    watchlist[existingIndex].rating = rating;
    saveLocalWatchlist(watchlist);
    return true;
  }
  
  return false;
};

export default {
  getLocalWatchlist,
  addToLocalWatchlist,
  markAsWatchedLocal,
  updateLocalWatchlistStatus,
  removeFromLocalWatchlist,
  isInLocalWatchlist,
  getLocalWatchlistItem,
  getLocalWatchlistStats,
  updateOnChainStatus,
  rateLocalWatchlistItem,
};
