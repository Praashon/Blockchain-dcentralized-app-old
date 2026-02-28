'use client';

/**
 * ActivityFeed Component
 * 
 * Displays a feed of user activities (watches, reviews, badges earned).
 */

import React from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { formatRelativeTime, formatAddress, getStatusText } from '@/utils/helpers';
import { getImageUrl } from '@/lib/tmdbApi';
import { ActivityWithDetails } from '@/types/supabase';

interface ActivityFeedProps {
  activities: ActivityWithDetails[];
  showUser?: boolean;
  emptyMessage?: string;
  isLoading?: boolean;
}

export default function ActivityFeed({
  activities,
  showUser = true,
  emptyMessage = 'No activity yet',
  isLoading = false,
}: ActivityFeedProps) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <ActivityItemSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-5xl mb-4">📭</div>
        <p className="text-gray-400">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {activities.map((activity, index) => (
        <motion.div
          key={activity.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
        >
          <ActivityItem activity={activity} showUser={showUser} />
        </motion.div>
      ))}
    </div>
  );
}

interface ActivityItemProps {
  activity: ActivityWithDetails;
  showUser: boolean;
}

function ActivityItem({ activity, showUser }: ActivityItemProps) {
  const { activity_type, content, created_at, users, movies } = activity;

  // Activity icons as inline SVGs
  const ActivityIcons: Record<string, React.ReactNode> = {
    watched_movie: (
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
        <path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z"/>
      </svg>
    ),
    reviewed_movie: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    ),
    earned_badge: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
      </svg>
    ),
    added_friend: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
    created_watchlist: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
      </svg>
    ),
    rated_movie: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
      </svg>
    ),
    default: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
      </svg>
    ),
  };

  // Get activity icon and color
  const getActivityStyle = () => {
    switch (activity_type) {
      case 'watched_movie':
        return { icon: ActivityIcons.watched_movie, color: 'text-green-400', bg: 'bg-green-500/10' };
      case 'reviewed_movie':
        return { icon: ActivityIcons.reviewed_movie, color: 'text-blue-400', bg: 'bg-blue-500/10' };
      case 'earned_badge':
        return { icon: ActivityIcons.earned_badge, color: 'text-yellow-400', bg: 'bg-yellow-500/10' };
      case 'added_friend':
        return { icon: ActivityIcons.added_friend, color: 'text-purple-400', bg: 'bg-purple-500/10' };
      case 'created_watchlist':
        return { icon: ActivityIcons.created_watchlist, color: 'text-pink-400', bg: 'bg-pink-500/10' };
      case 'rated_movie':
        return { icon: ActivityIcons.rated_movie, color: 'text-orange-400', bg: 'bg-orange-500/10' };
      default:
        return { icon: ActivityIcons.default, color: 'text-gray-400', bg: 'bg-gray-500/10' };
    }
  };

  const style = getActivityStyle();

  // Generate activity text
  const getActivityText = () => {
    switch (activity_type) {
      case 'watched_movie':
        return (
          <>
            <span className="font-medium">watched</span>
            {movies && (
              <Link
                href={`/movie/${movies.tmdb_id}`}
                className="text-purple-400 hover:text-purple-300 font-medium ml-1"
              >
                {movies.title}
              </Link>
            )}
          </>
        );
      case 'reviewed_movie':
        return (
          <>
            <span className="font-medium">reviewed</span>
            {movies && (
              <Link
                href={`/movie/${movies.tmdb_id}`}
                className="text-purple-400 hover:text-purple-300 font-medium ml-1"
              >
                {movies.title}
              </Link>
            )}
          </>
        );
      case 'earned_badge':
        return (
          <>
            <span className="font-medium">earned a new badge:</span>
            <span className="text-yellow-400 font-medium ml-1">{content || 'Achievement'}</span>
          </>
        );
      case 'added_friend':
        return <span className="font-medium">made a new friend</span>;
      case 'created_watchlist':
        return <span className="font-medium">created a new watchlist</span>;
      case 'rated_movie':
        return (
          <>
            <span className="font-medium">rated</span>
            {movies && (
              <Link
                href={`/movie/${movies.tmdb_id}`}
                className="text-purple-400 hover:text-purple-300 font-medium ml-1"
              >
                {movies.title}
              </Link>
            )}
          </>
        );
      default:
        return <span className="font-medium">{content || 'did something'}</span>;
    }
  };

  return (
    <div className={`flex items-start gap-4 p-4 rounded-xl ${style.bg} border border-theme`}>
      {/* Activity Icon */}
      <div className={`flex-shrink-0 w-10 h-10 rounded-full ${style.bg} ${style.color}
        flex items-center justify-center`}
      >
        {style.icon}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          {showUser && users && (
            <Link
              href={`/profile/${users.wallet_address}`}
              className="text-white font-medium hover:text-purple-400 transition-colors"
            >
              {users.username || formatAddress(users.wallet_address)}
            </Link>
          )}
          <span className={`${style.color}`}>
            {getActivityText()}
          </span>
        </div>

        {/* Timestamp */}
        <p className="text-gray-500 text-sm mt-1">
          {formatRelativeTime(created_at)}
        </p>
      </div>

      {/* Movie Poster (if applicable) */}
      {movies && movies.poster_url && (
        <Link
          href={`/movie/${movies.tmdb_id}`}
          className="flex-shrink-0 w-12 h-18 rounded overflow-hidden relative"
        >
          <Image
            src={getImageUrl(movies.poster_url, 'w92')}
            alt={movies.title}
            fill
            className="object-cover"
            sizes="48px"
          />
        </Link>
      )}
    </div>
  );
}

function ActivityItemSkeleton() {
  return (
    <div className="flex items-start gap-4 p-4 rounded-xl bg-gray-800/50 animate-pulse">
      <div className="w-10 h-10 rounded-full bg-gray-700" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-gray-700 rounded w-3/4" />
        <div className="h-3 bg-gray-700 rounded w-1/4" />
      </div>
      <div className="w-12 h-18 rounded bg-gray-700" />
    </div>
  );
}

// Compact version for sidebar
export function CompactActivityFeed({
  activities,
  limit = 5,
}: {
  activities: ActivityWithDetails[];
  limit?: number;
}) {
  const limitedActivities = activities.slice(0, limit);

  // Compact icons
  const CompactIcons: Record<string, React.ReactNode> = {
    watched_movie: (
      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
        <path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z"/>
      </svg>
    ),
    reviewed_movie: (
      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    ),
    earned_badge: (
      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
      </svg>
    ),
    rated_movie: (
      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
      </svg>
    ),
  };

  if (limitedActivities.length === 0) {
    return (
      <p className="text-theme-secondary text-sm text-center py-4">
        No recent activity
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {limitedActivities.map((activity) => {
        const { activity_type, created_at, users, movies } = activity;

        return (
          <div
            key={activity.id}
            className="flex items-center gap-2 text-sm"
          >
            <span className="opacity-60 text-theme-secondary">
              {CompactIcons[activity_type]}
            </span>
            <span className="text-theme-secondary truncate">
              {users?.username || formatAddress(users?.wallet_address || '')}
              {activity_type === 'watched_movie' && ' watched '}
              {activity_type === 'reviewed_movie' && ' reviewed '}
              {activity_type === 'rated_movie' && ' rated '}
              {movies?.title && (
                <span className="text-theme">{movies.title}</span>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}
