'use client';

/**
 * Series Detail Page
 * 
 * Displays comprehensive TV series details including seasons, cast, crew, trailers, and similar shows.
 */

import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  getTVSeriesDetails, 
  getTVSeriesCredits, 
  getSimilarTVSeries, 
  getTVSeriesVideos,
  getImageUrl,
  TMDBSeriesDetails,
  TMDBSeries,
  IMAGE_SIZES
} from '@/lib/tmdbApi';
import { useWallet } from '@/context/WalletContext';
import { addToWatchlist, markAsWatched, isSupabaseAvailable } from '@/lib/supabaseClient';
import { logWatchOnChain, isContractsConfigured, getEtherscanTxLink } from '@/lib/web3Config';
import { 
  addToLocalWatchlist, 
  markAsWatchedLocal, 
  getLocalWatchlistItem,
  updateOnChainStatus,
  LocalWatchlistItem 
} from '@/lib/localWatchlist';
import { MovieCard } from '@/components';
import { convertTo5Star } from '@/utils/helpers';

interface CastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
}

interface CrewMember {
  id: number;
  name: string;
  job: string;
  profile_path: string | null;
}

interface Video {
  key: string;
  name: string;
  type: string;
  site: string;
}

// Toast notification component
function Toast({ message, type, txHash, onClose }: { 
  message: string; 
  type: 'success' | 'error' | 'info';
  txHash?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, txHash ? 10000 : 5000);
    return () => clearTimeout(timer);
  }, [onClose, txHash]);

  const bgColor = type === 'success' ? 'bg-green-600' : type === 'error' ? 'bg-red-600' : 'bg-blue-600';

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 50, scale: 0.9 }}
      className={`fixed bottom-4 right-4 ${bgColor} text-white px-6 py-4 rounded-xl shadow-2xl z-50 max-w-md`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          {type === 'success' && (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          )}
          {type === 'error' && (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          )}
          {type === 'info' && (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
        </div>
        <div className="flex-1">
          <p className="font-medium">{message}</p>
          {txHash && (
            <a
              href={getEtherscanTxLink(txHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm underline opacity-90 hover:opacity-100 mt-1 inline-block"
            >
              View on Etherscan →
            </a>
          )}
        </div>
        <button onClick={onClose} className="flex-shrink-0 opacity-70 hover:opacity-100">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </motion.div>
  );
}

export default function SeriesDetailPage() {
  const params = useParams();
  const seriesId = Number(params.id);
  const { isConnected, address } = useWallet();
  
  const [series, setSeries] = useState<TMDBSeriesDetails | null>(null);
  const [cast, setCast] = useState<CastMember[]>([]);
  const [crew, setCrew] = useState<CrewMember[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [similarSeries, setSimilarSeries] = useState<TMDBSeries[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'cast' | 'seasons' | 'videos'>('overview');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showTrailer, setShowTrailer] = useState(false);
  const [watchlistItem, setWatchlistItem] = useState<LocalWatchlistItem | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info'; txHash?: string } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info', txHash?: string) => {
    setToast({ message, type, txHash });
  }, []);

  useEffect(() => {
    const fetchSeriesData = async () => {
      if (!seriesId) return;
      
      setIsLoading(true);
      try {
        const [seriesData, creditsData, videosData, similarData] = await Promise.all([
          getTVSeriesDetails(seriesId),
          getTVSeriesCredits(seriesId),
          getTVSeriesVideos(seriesId),
          getSimilarTVSeries(seriesId),
        ]);
        
        setSeries(seriesData);
        setCast(creditsData.cast);
        setCrew(creditsData.crew);
        setVideos(videosData);
        setSimilarSeries(similarData.slice(0, 12));

        // Check local watchlist status
        const localItem = getLocalWatchlistItem(seriesId, 'tv');
        setWatchlistItem(localItem);
      } catch (error) {
        console.error('Error fetching series data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSeriesData();
  }, [seriesId]);

  const handleAddToWatchlist = async () => {
    if (isProcessing || !series) return;
    
    setIsProcessing(true);
    try {
      // Add to local watchlist first (always works)
      const localItem = addToLocalWatchlist({
        tmdbId: series.id,
        mediaType: 'tv',
        title: series.name,
        posterPath: series.poster_path,
      });
      setWatchlistItem(localItem);

      // Try to add to Supabase if available
      if (isSupabaseAvailable() && address) {
        await addToWatchlist(address, series.id, 'tv');
      }

      showToast(`"${series.name}" added to your watchlist!`, 'success');
    } catch (error) {
      console.error('Error adding to watchlist:', error);
      showToast('Added to local watchlist', 'info');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMarkAsWatched = async () => {
    if (isProcessing || !series) return;
    
    setIsProcessing(true);
    try {
      // First, ensure it's in the local watchlist and mark as watched
      let localItem = getLocalWatchlistItem(series.id, 'tv');
      if (!localItem) {
        localItem = addToLocalWatchlist({
          tmdbId: series.id,
          mediaType: 'tv',
          title: series.name,
          posterPath: series.poster_path,
        });
      }

      // Try to log on blockchain
      let txHash: string | undefined;
      if (isContractsConfigured()) {
        showToast('📝 Please confirm the transaction in MetaMask...', 'info');
        const genre = series.genres?.[0]?.name?.toLowerCase() || 'general';
        console.log('📺 Attempting to log watch on chain:', { seriesId: series.id, genre });
        
        const result = await logWatchOnChain(String(series.id), 'series', genre);
        console.log('📊 logWatchOnChain result:', result);
        
        if (result.success && result.txHash) {
          txHash = result.txHash;
          updateOnChainStatus(series.id, 'tv', txHash);
          showToast(`🎉 Transaction confirmed! "${series.name}" verified on-chain!`, 'success', txHash);
        } else if (result.error) {
          console.warn('❌ Blockchain logging failed:', result.error);
          showToast(`⚠️ Blockchain error: ${result.error}`, 'error');
        }
      } else {
        console.warn('⚠️ Contracts not configured');
        showToast('⚠️ Smart contracts not configured', 'info');
      }

      // Mark as watched locally
      markAsWatchedLocal(series.id, 'tv', txHash);
      setWatchlistItem(getLocalWatchlistItem(series.id, 'tv'));

      // Try to update Supabase if available
      if (isSupabaseAvailable() && address) {
        await markAsWatched(address, series.id, 'tv');
      }

      if (!txHash) {
        showToast(`"${series.name}" marked as watched locally`, 'success');
      }
    } catch (error) {
      console.error('❌ Error marking as watched:', error);
      markAsWatchedLocal(series.id, 'tv');
      setWatchlistItem(getLocalWatchlistItem(series.id, 'tv'));
      showToast('Marked as watched (offline mode)', 'info');
    } finally {
      setIsProcessing(false);
    }
  };

  const trailer = videos.find(v => v.type === 'Trailer') || videos[0];
  const creators = series?.created_by || [];

  // Format episode runtime
  const formatRuntime = (runtimes: number[]) => {
    if (!runtimes || runtimes.length === 0) return 'N/A';
    const avg = Math.round(runtimes.reduce((a, b) => a + b, 0) / runtimes.length);
    return `${avg} min/episode`;
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'returning series':
        return 'bg-green-600';
      case 'ended':
        return 'bg-gray-600';
      case 'canceled':
        return 'bg-red-600';
      case 'in production':
        return 'bg-yellow-600';
      default:
        return 'bg-gray-600';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (!series) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Series not found</h1>
          <Link href="/" className="text-purple-500 hover:underline">Go back home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Backdrop Header */}
      <div className="relative h-[60vh] md:h-[70vh]">
        {series.backdrop_path ? (
          <Image
            src={getImageUrl(series.backdrop_path, IMAGE_SIZES.backdrop.original)}
            alt={series.name}
            fill
            className="object-cover"
            priority
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900 to-gray-900" />
        )}
        
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-gray-900/80 to-transparent" />

        {/* Content */}
        <div className="absolute bottom-0 left-0 right-0 p-4 md:p-8">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-6 md:gap-8">
            {/* Poster */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="hidden md:block w-64 flex-shrink-0"
            >
              <div className="relative aspect-[2/3] rounded-xl overflow-hidden shadow-2xl">
                <Image
                  src={getImageUrl(series.poster_path, IMAGE_SIZES.poster.large)}
                  alt={series.name}
                  fill
                  className="object-cover"
                />
              </div>
            </motion.div>

            {/* Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="flex-1"
            >
              <div className="flex items-center gap-3 mb-3">
                <span className="px-3 py-1 bg-blue-600 rounded-full text-sm font-medium">TV Series</span>
                {series.status && (
                  <span className={`px-3 py-1 ${getStatusColor(series.status)} rounded-full text-sm`}>
                    {series.status}
                  </span>
                )}
              </div>

              <h1 className="text-3xl md:text-5xl font-bold mb-2">{series.name}</h1>
              
              {series.tagline && (
                <p className="text-xl text-gray-300 italic mb-4">"{series.tagline}"</p>
              )}

              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-300 mb-4">
                {series.first_air_date && (
                  <span>{new Date(series.first_air_date).getFullYear()}</span>
                )}
                {series.number_of_seasons > 0 && (
                  <>
                    <span>•</span>
                    <span>{series.number_of_seasons} Season{series.number_of_seasons > 1 ? 's' : ''}</span>
                  </>
                )}
                {series.number_of_episodes > 0 && (
                  <>
                    <span>•</span>
                    <span>{series.number_of_episodes} Episodes</span>
                  </>
                )}
                {series.vote_average > 0 && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <span className="text-yellow-400">★</span>
                      {convertTo5Star(series.vote_average).toFixed(1)}/5
                      <span className="text-gray-500">({series.vote_count.toLocaleString()} votes)</span>
                    </span>
                  </>
                )}
              </div>

              {/* Genres */}
              <div className="flex flex-wrap gap-2 mb-4">
                {series.genres?.map((genre) => (
                  <span
                    key={genre.id}
                    className="px-3 py-1 bg-gray-800/80 rounded-full text-sm"
                  >
                    {genre.name}
                  </span>
                ))}
              </div>

              {/* TMDB ID - Important for blockchain verification */}
              <div className="flex items-center gap-3 mb-6 p-3 bg-gray-800/60 rounded-xl border border-gray-700">
                <div className="flex items-center gap-2">
                  <span className="text-gray-400 text-sm">TMDB ID:</span>
                  <code className="px-2 py-1 bg-gray-900 rounded text-purple-400 font-mono font-bold">
                    {series.id}
                  </code>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(String(series.id));
                    showToast('TMDB ID copied!', 'success');
                  }}
                  className="p-1.5 hover:bg-gray-700 rounded-lg transition-colors"
                  title="Copy TMDB ID"
                >
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </button>
                <span className="text-xs text-gray-500">Use this ID to verify on blockchain</span>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-3">
                {trailer && (
                  <button
                    onClick={() => setShowTrailer(true)}
                    className="flex items-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 
                      rounded-xl font-semibold transition-colors"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                    </svg>
                    Watch Trailer
                  </button>
                )}
                
                {/* Watchlist Button - Always visible */}
                {watchlistItem ? (
                  <div className="flex items-center gap-2 px-6 py-3 bg-gray-700 rounded-xl font-semibold">
                    <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    In Watchlist
                    {watchlistItem.status === 'completed' && (
                      <span className="text-xs bg-green-600 px-2 py-0.5 rounded-full ml-1">Watched</span>
                    )}
                    {watchlistItem.onChain && (
                      <span className="text-xs bg-purple-600 px-2 py-0.5 rounded-full ml-1">⛓️ On-Chain</span>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={handleAddToWatchlist}
                    disabled={isProcessing}
                    className="flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 
                      rounded-xl font-semibold transition-colors disabled:opacity-50"
                  >
                    {isProcessing ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    )}
                    Add to Watchlist
                  </button>
                )}
                
                {/* Mark as Watched Button */}
                {(!watchlistItem || watchlistItem.status !== 'completed') && (
                  <button
                    onClick={handleMarkAsWatched}
                    disabled={isProcessing}
                    className="flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 
                      rounded-xl font-semibold transition-colors disabled:opacity-50"
                  >
                    {isProcessing ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                    {isContractsConfigured() ? '✨ Mark as Watched (On-Chain)' : 'Mark as Watched'}
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        {/* Tabs */}
        <div className="flex gap-4 border-b border-gray-700 mb-8 overflow-x-auto">
          {['overview', 'cast', 'seasons', 'videos'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as typeof activeTab)}
              className={`px-4 py-3 font-medium capitalize transition-colors border-b-2 -mb-px whitespace-nowrap ${
                activeTab === tab
                  ? 'border-purple-500 text-purple-400'
                  : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
              {/* Left Column - Overview */}
              <div className="lg:col-span-2 space-y-8">
                {/* Synopsis */}
                <section>
                  <h2 className="text-2xl font-bold mb-4">Synopsis</h2>
                  <p className="text-gray-300 leading-relaxed text-lg">
                    {series.overview || 'No synopsis available.'}
                  </p>
                </section>

                {/* Creators */}
                {creators.length > 0 && (
                  <section>
                    <h2 className="text-2xl font-bold mb-4">Created By</h2>
                    <div className="flex flex-wrap gap-4">
                      {creators.map((creator) => (
                        <div key={creator.id} className="bg-gray-800/50 rounded-xl px-4 py-3">
                          <p className="font-semibold">{creator.name}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Top Cast */}
                <section>
                  <h2 className="text-2xl font-bold mb-4">Top Cast</h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {cast.slice(0, 8).map((actor) => (
                      <div key={actor.id} className="bg-gray-800/50 rounded-xl overflow-hidden">
                        <div className="relative aspect-[3/4]">
                          <Image
                            src={actor.profile_path 
                              ? getImageUrl(actor.profile_path, IMAGE_SIZES.profile.medium)
                              : '/placeholder-avatar.svg'
                            }
                            alt={actor.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="p-3">
                          <p className="font-semibold text-sm truncate">{actor.name}</p>
                          <p className="text-gray-400 text-xs truncate">{actor.character}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Right Column - Details */}
              <div className="space-y-6">
                <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
                  <h3 className="text-lg font-bold mb-4">Series Info</h3>
                  
                  <div>
                    <p className="text-gray-400 text-sm">Original Name</p>
                    <p className="font-medium">{series.original_name}</p>
                  </div>
                  
                  <div>
                    <p className="text-gray-400 text-sm">First Air Date</p>
                    <p className="font-medium">
                      {series.first_air_date 
                        ? new Date(series.first_air_date).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })
                        : 'N/A'
                      }
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-gray-400 text-sm">Seasons</p>
                    <p className="font-medium">{series.number_of_seasons || 'N/A'}</p>
                  </div>
                  
                  <div>
                    <p className="text-gray-400 text-sm">Episodes</p>
                    <p className="font-medium">{series.number_of_episodes || 'N/A'}</p>
                  </div>
                  
                  <div>
                    <p className="text-gray-400 text-sm">Episode Runtime</p>
                    <p className="font-medium">{formatRuntime(series.episode_run_time)}</p>
                  </div>
                  
                  <div>
                    <p className="text-gray-400 text-sm">Language</p>
                    <p className="font-medium uppercase">{series.original_language}</p>
                  </div>

                  {series.origin_country && series.origin_country.length > 0 && (
                    <div>
                      <p className="text-gray-400 text-sm">Country of Origin</p>
                      <p className="font-medium">{series.origin_country.join(', ')}</p>
                    </div>
                  )}
                </div>

                {/* Networks */}
                {series.networks && series.networks.length > 0 && (
                  <div className="bg-gray-800/50 rounded-xl p-6">
                    <h3 className="text-lg font-bold mb-4">Networks</h3>
                    <div className="space-y-3">
                      {series.networks.map((network) => (
                        <div key={network.id} className="flex items-center gap-3">
                          {network.logo_path ? (
                            <div className="relative w-12 h-8 bg-white rounded p-1">
                              <Image
                                src={getImageUrl(network.logo_path, 'w92')}
                                alt={network.name}
                                fill
                                className="object-contain"
                              />
                            </div>
                          ) : (
                            <div className="w-12 h-8 bg-gray-700 rounded flex items-center justify-center text-xs">
                              📺
                            </div>
                          )}
                          <span className="text-sm">{network.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'cast' && (
            <motion.div
              key="cast"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <h2 className="text-2xl font-bold mb-6">Full Cast</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {cast.map((actor) => (
                  <div key={actor.id} className="bg-gray-800/50 rounded-xl overflow-hidden">
                    <div className="relative aspect-[3/4]">
                      <Image
                        src={actor.profile_path 
                          ? getImageUrl(actor.profile_path, IMAGE_SIZES.profile.medium)
                          : '/placeholder-avatar.svg'
                        }
                        alt={actor.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="p-3">
                      <p className="font-semibold text-sm truncate">{actor.name}</p>
                      <p className="text-gray-400 text-xs truncate">{actor.character}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'seasons' && (
            <motion.div
              key="seasons"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <h2 className="text-2xl font-bold mb-6">Seasons</h2>
              <div className="space-y-4">
                {Array.from({ length: series.number_of_seasons }, (_, i) => i + 1).map((seasonNum) => (
                  <div key={seasonNum} className="bg-gray-800/50 rounded-xl p-4 flex items-center gap-4">
                    <div className="w-16 h-16 bg-gray-700 rounded-lg flex items-center justify-center text-2xl font-bold">
                      {seasonNum}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">Season {seasonNum}</h3>
                      <p className="text-gray-400 text-sm">
                        {series.first_air_date && seasonNum === 1 && (
                          <>First aired {new Date(series.first_air_date).getFullYear()}</>
                        )}
                      </p>
                    </div>
                    <div className="text-gray-400">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'videos' && (
            <motion.div
              key="videos"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <h2 className="text-2xl font-bold mb-6">Videos</h2>
              {videos.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {videos.map((video) => (
                    <div key={video.key} className="bg-gray-800/50 rounded-xl overflow-hidden">
                      <a
                        href={`https://www.youtube.com/watch?v=${video.key}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block relative aspect-video group"
                      >
                        <Image
                          src={`https://img.youtube.com/vi/${video.key}/hqdefault.jpg`}
                          alt={video.name}
                          fill
                          className="object-cover transition-transform group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover:bg-black/20 transition-colors">
                          <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center">
                            <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
                            </svg>
                          </div>
                        </div>
                      </a>
                      <div className="p-4">
                        <p className="font-semibold truncate">{video.name}</p>
                        <p className="text-gray-400 text-sm">{video.type}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400">No videos available.</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Similar Series */}
        {similarSeries.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-bold mb-6">Similar Series</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {similarSeries.map((similar) => (
                <MovieCard
                  key={similar.id}
                  content={{ ...similar, media_type: 'tv' }}
                  showActions={false}
                  size="small"
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Trailer Modal */}
      <AnimatePresence>
        {showTrailer && trailer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
            onClick={() => setShowTrailer(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-5xl aspect-video"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowTrailer(false)}
                className="absolute -top-12 right-0 text-white hover:text-gray-300"
              >
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <iframe
                src={`https://www.youtube.com/embed/${trailer.key}?autoplay=1`}
                className="w-full h-full rounded-xl"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast Notifications */}
      <AnimatePresence>
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            txHash={toast.txHash}
            onClose={() => setToast(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
