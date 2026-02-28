'use client';

/**
 * Watchlist Page
 * 
 * Displays user's watchlist with filtering, sorting, and blockchain verification options.
 */

import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { MovieCard, MovieCardSkeleton } from '@/components';
import { useWallet } from '@/context/WalletContext';
import { getWatchHistory, markAsWatched, isSupabaseAvailable } from '@/lib/supabaseClient';
import { getMovieDetails, getTVSeriesDetails, SearchResult } from '@/lib/tmdbApi';
import { logWatchOnChain, isContractsConfigured, getEtherscanTxLink } from '@/lib/web3Config';
import { 
  getLocalWatchlist, 
  LocalWatchlistItem,
  markAsWatchedLocal,
  updateOnChainStatus,
  removeFromLocalWatchlist,
  getLocalWatchlistStats 
} from '@/lib/localWatchlist';

type FilterType = 'all' | 'movies' | 'tv' | 'watched' | 'unwatched' | 'onchain';
type SortType = 'added' | 'rating' | 'title' | 'year';

interface WatchlistItem {
  id: number;
  tmdb_id: number;
  media_type: 'movie' | 'tv';
  status: string;
  watched_at?: string;
  on_chain?: boolean;
  tx_hash?: string;
  content?: SearchResult;
  title?: string;
  posterPath?: string | null;
}

export default function WatchlistPage() {
  const { isConnected, address } = useWallet();
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('all');
  const [sort, setSort] = useState<SortType>('added');
  const [processingIds, setProcessingIds] = useState<Set<number>>(new Set());

  // Fetch watchlist data - combines local and remote data
  const fetchWatchlist = useCallback(async () => {
    setIsLoading(true);
    try {
      // Always start with local watchlist
      const localItems = getLocalWatchlist();
      
      // Convert local items to WatchlistItem format and fetch TMDB details
      const itemsWithContent = await Promise.all(
        localItems.map(async (item: LocalWatchlistItem) => {
          try {
            const details = item.mediaType === 'movie'
              ? await getMovieDetails(item.tmdbId)
              : await getTVSeriesDetails(item.tmdbId);
            
            return {
              id: item.id,
              tmdb_id: item.tmdbId,
              media_type: item.mediaType,
              status: item.status === 'completed' ? 'watched' : item.status,
              watched_at: item.watchedAt,
              on_chain: item.onChain,
              tx_hash: item.txHash,
              title: item.title,
              posterPath: item.posterPath,
              content: details ? {
                ...details,
                media_type: item.mediaType,
              } as SearchResult : undefined,
            };
          } catch {
            // Return item without TMDB details if fetch fails
            return {
              id: item.id,
              tmdb_id: item.tmdbId,
              media_type: item.mediaType,
              status: item.status === 'completed' ? 'watched' : item.status,
              watched_at: item.watchedAt,
              on_chain: item.onChain,
              tx_hash: item.txHash,
              title: item.title,
              posterPath: item.posterPath,
            };
          }
        })
      );

      setWatchlist(itemsWithContent);
    } catch (error) {
      console.error('Error fetching watchlist:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Listen for watchlist updates
  useEffect(() => {
    const handleWatchlistUpdate = () => {
      fetchWatchlist();
    };

    window.addEventListener('watchlist-updated', handleWatchlistUpdate);
    return () => window.removeEventListener('watchlist-updated', handleWatchlistUpdate);
  }, [fetchWatchlist]);

  useEffect(() => {
    fetchWatchlist();
  }, [fetchWatchlist]);

  // Filter watchlist
  const filteredWatchlist = watchlist.filter((item) => {
    switch (filter) {
      case 'movies':
        return item.media_type === 'movie';
      case 'tv':
        return item.media_type === 'tv';
      case 'watched':
        return item.status === 'watched' || item.status === 'completed';
      case 'unwatched':
        return item.status !== 'watched' && item.status !== 'completed';
      case 'onchain':
        return item.on_chain === true;
      default:
        return true;
    }
  });

  // Sort watchlist
  const sortedWatchlist = [...filteredWatchlist].sort((a, b) => {
    switch (sort) {
      case 'rating':
        return (b.content?.vote_average || 0) - (a.content?.vote_average || 0);
      case 'title':
        const titleA = a.content?.title || a.content?.name || a.title || '';
        const titleB = b.content?.title || b.content?.name || b.title || '';
        return titleA.localeCompare(titleB);
      case 'year':
        const yearA = a.content?.release_date || a.content?.first_air_date || '';
        const yearB = b.content?.release_date || b.content?.first_air_date || '';
        return yearB.localeCompare(yearA);
      default:
        return 0; // Keep original order (by added date)
    }
  });

  // Handle marking as watched
  const handleMarkAsWatched = async (item: WatchlistItem) => {
    if (processingIds.has(item.id)) return;

    setProcessingIds((prev) => new Set(prev).add(item.id));

    try {
      // Log on blockchain if configured
      let txHash: string | undefined;
      if (isContractsConfigured()) {
        const genre = 'general';
        const contractMediaType = item.media_type === 'tv' ? 'series' : 'movie';
        const result = await logWatchOnChain(String(item.tmdb_id), contractMediaType, genre);
        
        if (result.success && result.txHash) {
          txHash = result.txHash;
          updateOnChainStatus(item.tmdb_id, item.media_type, txHash);
        }
      }

      // Mark as watched locally
      markAsWatchedLocal(item.tmdb_id, item.media_type, txHash);

      // Update in Supabase if available
      if (isSupabaseAvailable() && address) {
        await markAsWatched(address, item.tmdb_id, item.media_type);
      }

      // Refresh watchlist
      await fetchWatchlist();
    } catch (error) {
      console.error('Error marking as watched:', error);
      // Still mark locally
      markAsWatchedLocal(item.tmdb_id, item.media_type);
      await fetchWatchlist();
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  // Handle remove from watchlist
  const handleRemove = async (item: WatchlistItem) => {
    if (processingIds.has(item.id)) return;

    setProcessingIds((prev) => new Set(prev).add(item.id));
    try {
      removeFromLocalWatchlist(item.tmdb_id, item.media_type);
      await fetchWatchlist();
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  // Stats from local watchlist
  const localStats = getLocalWatchlistStats();
  const stats = {
    total: localStats.total,
    watched: localStats.completed,
    movies: localStats.movies,
    tv: localStats.series,
    onChain: localStats.onChain,
  };

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-2">My Watchlist</h1>
          <p className="text-gray-400">
            Track your movies and TV series. {isContractsConfigured() ? 'Verify them on the blockchain.' : ''}
          </p>
          {!isConnected && (
            <p className="text-yellow-500 text-sm mt-2">
              💡 Connect your wallet to enable blockchain verification for your watch history.
            </p>
          )}
        </motion.div>

        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8"
        >
          {[
            { label: 'Total', value: stats.total, icon: '📚' },
            { label: 'Watched', value: stats.watched, icon: '✅' },
            { label: 'Movies', value: stats.movies, icon: '🎬' },
            { label: 'TV Shows', value: stats.tv, icon: '📺' },
            { label: 'On-Chain', value: stats.onChain, icon: '⛓️' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-gray-800/50 rounded-xl p-4 border border-gray-700"
            >
              <div className="flex items-center gap-2 mb-1">
                <span>{stat.icon}</span>
                <span className="text-gray-400 text-sm">{stat.label}</span>
              </div>
              <div className="text-2xl font-bold">{stat.value}</div>
            </div>
          ))}
        </motion.div>

        {/* Filters and Sort */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="flex flex-wrap gap-4 mb-8"
        >
          {/* Filter Buttons */}
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'all', label: 'All' },
              { key: 'movies', label: 'Movies' },
              { key: 'tv', label: 'TV Shows' },
              { key: 'watched', label: 'Watched' },
              { key: 'unwatched', label: 'To Watch' },
              { key: 'onchain', label: 'On-Chain ⛓️' },
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setFilter(key as FilterType)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === key
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Sort Dropdown */}
          <div className="ml-auto">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortType)}
              className="px-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 
                focus:outline-none focus:border-purple-500"
            >
              <option value="added">Sort by: Date Added</option>
              <option value="rating">Sort by: Rating</option>
              <option value="title">Sort by: Title</option>
              <option value="year">Sort by: Year</option>
            </select>
          </div>
        </motion.div>

        {/* Watchlist Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {[...Array(12)].map((_, i) => (
              <MovieCardSkeleton key={i} />
            ))}
          </div>
        ) : sortedWatchlist.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <div className="text-6xl mb-4">🎬</div>
            <h2 className="text-xl font-semibold mb-2">
              {filter === 'all'
                ? 'Your watchlist is empty'
                : `No ${filter === 'movies' ? 'movies' : filter === 'tv' ? 'TV shows' : filter} found`}
            </h2>
            <p className="text-gray-400 mb-6">
              {filter === 'all'
                ? 'Start by searching for movies or TV series to add.'
                : 'Try changing your filter settings.'}
            </p>
            {filter === 'all' && (
              <Link
                href="/search"
                className="inline-block px-6 py-3 bg-purple-600 hover:bg-purple-700 
                  text-white font-semibold rounded-xl transition-colors"
              >
                Search Content
              </Link>
            )}
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
          >
            <AnimatePresence mode="popLayout">
              {sortedWatchlist.map((item) =>
                item.content ? (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="relative group"
                  >
                    <MovieCard
                      content={item.content}
                      isWatched={item.status === 'watched' || item.status === 'completed'}
                      isOnChain={item.on_chain}
                      onAddToWatchlist={() => {}}
                      onMarkAsWatched={() => handleMarkAsWatched(item)}
                      isProcessing={processingIds.has(item.id)}
                    />
                    {/* Remove button */}
                    <button
                      onClick={() => handleRemove(item)}
                      className="absolute top-2 right-2 w-8 h-8 bg-red-600/80 hover:bg-red-600 
                        rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 
                        transition-opacity z-10"
                      title="Remove from watchlist"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </motion.div>
                ) : null
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Pagination placeholder */}
        {sortedWatchlist.length > 0 && (
          <div className="flex justify-center mt-8">
            <p className="text-gray-400">
              Showing {sortedWatchlist.length} of {stats.total} items
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
