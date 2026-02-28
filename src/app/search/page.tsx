'use client';

/**
 * Search Page
 * 
 * Full search page with filters, sorting, and results grid.
 */

import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'next/navigation';
import { MovieCard, MovieCardSkeleton, SearchBar } from '@/components';
import { useWallet } from '@/context/WalletContext';
import { 
  searchMulti, 
  getTrending, 
  getPopularMovies, 
  getTopRatedMovies,
  SearchResult 
} from '@/lib/tmdbApi';
import { addToWatchlist, markAsWatched } from '@/lib/supabaseClient';
import { logWatchOnChain } from '@/lib/web3Config';

type MediaFilter = 'all' | 'movie' | 'tv';
type SortOption = 'trending' | 'popular' | 'top_rated' | 'relevance';

export default function SearchPage() {
  const searchParams = useSearchParams();
  const { isConnected, address } = useWallet();
  
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>(
    (searchParams.get('type') as MediaFilter) || 'all'
  );
  const [sortBy, setSortBy] = useState<SortOption>(
    (searchParams.get('sort') as SortOption) || 'trending'
  );
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [processingIds, setProcessingIds] = useState<Set<number>>(new Set());

  // Fetch content based on current filters
  const fetchContent = useCallback(async (pageNum: number = 1, append: boolean = false) => {
    if (pageNum === 1) {
      setIsLoading(true);
    } else {
      setIsLoadingMore(true);
    }
    
    try {
      let data: SearchResult[] = [];
      let pages = 1;
      let total = 0;

      if (query) {
        // Search query with pagination
        const searchResult = await searchMulti(query, pageNum);
        data = searchResult.results;
        pages = searchResult.totalPages;
        total = searchResult.totalResults;
      } else {
        // Browse mode
        switch (sortBy) {
          case 'trending':
            data = await getTrending('week');
            break;
          case 'popular':
            const popular = await getPopularMovies();
            data = popular.map((m) => ({ ...m, media_type: 'movie' as const }));
            break;
          case 'top_rated':
            const topRated = await getTopRatedMovies();
            data = topRated.map((m) => ({ ...m, media_type: 'movie' as const }));
            break;
          default:
            data = await getTrending('week');
        }
        pages = 1;
        total = data.length;
      }

      // Apply media filter
      if (mediaFilter !== 'all') {
        data = data.filter((item) => item.media_type === mediaFilter);
      }

      if (append) {
        setResults((prev) => [...prev, ...data]);
      } else {
        setResults(data);
      }
      setTotalPages(pages);
      setTotalResults(total);
    } catch (error) {
      console.error('Error fetching content:', error);
      if (!append) {
        setResults([]);
      }
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [query, sortBy, mediaFilter]);

  useEffect(() => {
    setPage(1);
    fetchContent(1, false);
  }, [fetchContent]);

  // Load more results
  const loadMore = useCallback(() => {
    if (page < totalPages && !isLoadingMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchContent(nextPage, true);
    }
  }, [page, totalPages, isLoadingMore, fetchContent]);

  // Update query from URL
  useEffect(() => {
    const urlQuery = searchParams.get('q');
    if (urlQuery && urlQuery !== query) {
      setQuery(urlQuery);
    }
  }, [searchParams, query]);

  // Handle search
  const handleSearch = (newQuery: string) => {
    setQuery(newQuery);
    setPage(1);
  };

  // Handle add to watchlist
  const handleAddToWatchlist = async (content: SearchResult) => {
    if (!address || processingIds.has(content.id)) return;
    if (content.media_type === 'person') return; // Skip persons

    setProcessingIds((prev) => new Set(prev).add(content.id));
    try {
      const mediaType = content.media_type as 'movie' | 'tv';
      await addToWatchlist(address, content.id, mediaType);
    } catch (error) {
      console.error('Error adding to watchlist:', error);
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(content.id);
        return next;
      });
    }
  };

  // Handle mark as watched
  const handleMarkAsWatched = async (content: SearchResult) => {
    if (!address || processingIds.has(content.id)) return;
    if (content.media_type === 'person') return; // Skip persons

    setProcessingIds((prev) => new Set(prev).add(content.id));
    try {
      // Add to watchlist and mark as watched
      const mediaType = content.media_type as 'movie' | 'tv';
      await addToWatchlist(address, content.id, mediaType);
      await markAsWatched(address, content.id, mediaType);

      // Log on blockchain - map 'tv' to 'series' for the contract
      const genre = 'general'; // Default genre
      const contractMediaType = content.media_type === 'tv' ? 'series' : 'movie';
      await logWatchOnChain(String(content.id), contractMediaType, genre);
    } catch (error) {
      console.error('Error marking as watched:', error);
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(content.id);
        return next;
      });
    }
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
          <h1 className="text-3xl md:text-4xl font-bold mb-2">
            {query ? `Search: "${query}"` : 'Browse Content'}
          </h1>
          <p className="text-theme-secondary">
            {query
              ? `Found ${totalResults.toLocaleString()} results for your search`
              : 'Discover movies and TV series to add to your watchlist'}
          </p>
        </motion.div>

        {/* Search Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <SearchBar
            size="large"
            placeholder="Search for movies or TV series..."
            onSearch={handleSearch}
            showDropdown={false}
          />
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="flex flex-wrap gap-4 mb-8"
        >
          {/* Media Type Filter */}
          <div className="flex gap-2">
            {[
              { key: 'all', label: 'All' },
              { key: 'movie', label: 'Movies' },
              { key: 'tv', label: 'TV Shows' },
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setMediaFilter(key as MediaFilter)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  mediaFilter === key
                    ? 'bg-purple-600 text-white'
                    : 'bg-theme-tertiary text-theme-secondary hover:bg-purple-500/20'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Sort Options */}
          {!query && (
            <div className="flex gap-2 ml-auto">
              {[
                { key: 'trending', label: 'Trending' },
                { key: 'popular', label: 'Popular' },
                { key: 'top_rated', label: 'Top Rated' },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setSortBy(key as SortOption)}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    sortBy === key
                      ? 'bg-purple-600 text-white'
                      : 'bg-theme-tertiary text-theme-secondary hover:bg-purple-500/20'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </motion.div>

        {/* Results Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {[...Array(18)].map((_, i) => (
              <MovieCardSkeleton key={i} />
            ))}
          </div>
        ) : results.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <svg className="w-16 h-16 mx-auto mb-4 text-theme-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <h2 className="text-xl font-semibold mb-2">
              {query ? 'No results found' : 'Nothing to show'}
            </h2>
            <p className="text-theme-secondary">
              {query
                ? 'Try adjusting your search or filters'
                : 'Try searching for something'}
            </p>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
          >
            {results.map((item, index) => (
              <motion.div
                key={`${item.media_type}-${item.id}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.02 }}
              >
                <MovieCard
                  content={item}
                  onAddToWatchlist={() => handleAddToWatchlist(item)}
                  onMarkAsWatched={() => handleMarkAsWatched(item)}
                  isProcessing={processingIds.has(item.id)}
                  showActions={isConnected}
                />
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* Load More */}
        {page < totalPages && query && (
          <div className="flex flex-col items-center mt-8 gap-2">
            <p className="text-theme-muted text-sm">
              Showing {results.length} of {totalResults.toLocaleString()} results
            </p>
            <button
              onClick={loadMore}
              disabled={isLoadingMore}
              className="px-6 py-3 bg-theme-tertiary hover:bg-purple-500/20 text-theme 
                font-semibold rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {isLoadingMore ? (
                <>
                  <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Loading...
                </>
              ) : (
                `Load More (Page ${page} of ${totalPages})`
              )}
            </button>
          </div>
        )}

        {/* Connect Wallet Prompt */}
        {!isConnected && results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 
              bg-gradient-to-r from-purple-900/90 to-pink-900/90 backdrop-blur-sm 
              rounded-2xl p-4 border border-purple-500/30 shadow-xl"
          >
            <div className="flex items-center gap-4">
              <svg className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <div className="flex-1">
                <h3 className="font-semibold text-white">Connect Wallet</h3>
                <p className="text-sm text-gray-300">
                  Connect to add movies to your watchlist
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
