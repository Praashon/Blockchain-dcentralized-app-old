'use client';

/**
 * MovieCard Component
 * 
 * Displays a movie/series with poster, title, and action buttons.
 */

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { getImageUrl, SearchResult, TMDBMovie, TMDBSeries } from '@/lib/tmdbApi';
import { formatRating, convertTo5Star, getStatusColor, getStatusText } from '@/utils/helpers';

type ContentType = SearchResult | TMDBMovie | TMDBSeries;

interface MovieCardProps {
  content: ContentType;
  status?: 'watching' | 'completed' | 'plan_to_watch' | 'dropped';
  userRating?: number | null;
  isVerified?: boolean;
  isWatched?: boolean;
  isOnChain?: boolean;
  isProcessing?: boolean;
  onAddToWatchlist?: () => void;
  onMarkAsWatched?: () => void;
  onRemove?: () => void;
  showActions?: boolean;
  size?: 'small' | 'medium' | 'large';
}

export default function MovieCard({
  content,
  status,
  userRating,
  isVerified,
  isWatched,
  isOnChain,
  isProcessing,
  onAddToWatchlist,
  onMarkAsWatched,
  onRemove,
  showActions = true,
  size = 'medium',
}: MovieCardProps) {
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Determine if it's a movie or TV show
  const isMovie = 'title' in content;
  const title = isMovie ? content.title : (content as TMDBSeries).name;
  const releaseDate = isMovie 
    ? (content as TMDBMovie).release_date 
    : (content as TMDBSeries).first_air_date;
  const year = releaseDate ? new Date(releaseDate).getFullYear() : null;
  const mediaType = 'media_type' in content 
    ? content.media_type 
    : isMovie ? 'movie' : 'tv';

  const posterUrl = content.poster_path 
    ? getImageUrl(content.poster_path, size === 'small' ? 'w185' : 'w342')
    : '/placeholder-poster.svg';

  const sizeClasses = {
    small: 'w-32',
    medium: 'w-44',
    large: 'w-56',
  };

  return (
    <motion.div
      whileHover={{ y: -5 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className={`${sizeClasses[size]} flex-shrink-0`}
    >
      <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-gray-800 group">
        {/* Poster Image */}
        <Image
          src={imageError ? '/placeholder-poster.svg' : posterUrl}
          alt={title || 'Movie poster'}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-110"
          onError={() => setImageError(true)}
          sizes={size === 'small' ? '128px' : size === 'medium' ? '176px' : '224px'}
        />

        {/* Overlay on Hover */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: isHovered ? 1 : 0 }}
          className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent"
        />

        {/* Top Badges */}
        <div className="absolute top-2 left-2 right-2 flex justify-between items-start">
          {/* Media Type Badge */}
          <span className={`px-2 py-0.5 rounded text-xs font-medium
            ${mediaType === 'movie' ? 'bg-purple-600' : 'bg-blue-600'} text-white`}
          >
            {mediaType === 'movie' ? 'Movie' : 'Series'}
          </span>

          {/* Verified Badge */}
          {isVerified && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="bg-green-500 rounded-full p-1"
              title="Verified on blockchain"
            >
              <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            </motion.div>
          )}
        </div>

        {/* Status Badge */}
        {status && (
          <div className="absolute top-2 right-2">
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(status)} text-white`}>
              {getStatusText(status)}
            </span>
          </div>
        )}

        {/* Rating Badge */}
        <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-black/60 rounded px-2 py-0.5">
          <span className="text-yellow-400">★</span>
          <span className="text-white text-sm font-medium">
            {content.vote_average ? convertTo5Star(content.vote_average).toFixed(1) : 'N/A'}
          </span>
        </div>

        {/* User Rating */}
        {userRating && (
          <div className="absolute bottom-2 right-2 flex items-center gap-0.5 bg-purple-600/80 rounded px-2 py-0.5">
            <span className="text-white text-xs">Your:</span>
            <span className="text-white text-sm font-bold">{userRating}</span>
            <span className="text-white text-xs">/5</span>
          </div>
        )}

        {/* Actions on Hover */}
        {showActions && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: isHovered ? 1 : 0, y: isHovered ? 0 : 20 }}
            className="absolute bottom-0 left-0 right-0 p-3 flex flex-col gap-2"
          >
            <Link
              href={`/${mediaType === 'movie' ? 'movie' : 'series'}/${content.id}`}
              className="w-full py-2 bg-white/90 hover:bg-white text-gray-900 rounded-lg 
                text-sm font-medium text-center transition-colors"
            >
              View Details
            </Link>
            
            <div className="flex gap-2">
              {onAddToWatchlist && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    onAddToWatchlist();
                  }}
                  className="flex-1 py-1.5 bg-purple-600/90 hover:bg-purple-600 text-white 
                    rounded-lg text-xs font-medium transition-colors"
                >
                  + Watchlist
                </button>
              )}
              
              {onMarkAsWatched && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    onMarkAsWatched();
                  }}
                  className="flex-1 py-1.5 bg-green-600/90 hover:bg-green-600 text-white 
                    rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Watched
                </button>
              )}
              
              {onRemove && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    onRemove();
                  }}
                  className="py-1.5 px-2 bg-red-600/90 hover:bg-red-600 text-white 
                    rounded-lg text-xs font-medium transition-colors"
                >
                  ✕
                </button>
              )}
            </div>
          </motion.div>
        )}
      </div>

      {/* Title & Year */}
      <div className="mt-2 px-1">
        <h3 className="text-white font-medium text-sm truncate" title={title}>
          {title}
        </h3>
        <p className="text-gray-400 text-xs">
          {year || 'Unknown year'}
        </p>
      </div>
    </motion.div>
  );
}

// Skeleton loader for MovieCard
export function MovieCardSkeleton({ size = 'medium' }: { size?: 'small' | 'medium' | 'large' }) {
  const sizeClasses = {
    small: 'w-32',
    medium: 'w-44',
    large: 'w-56',
  };

  return (
    <div className={`${sizeClasses[size]} flex-shrink-0 animate-pulse`}>
      <div className="aspect-[2/3] rounded-xl bg-gray-800" />
      <div className="mt-2 px-1 space-y-2">
        <div className="h-4 bg-gray-800 rounded w-3/4" />
        <div className="h-3 bg-gray-800 rounded w-1/2" />
      </div>
    </div>
  );
}
