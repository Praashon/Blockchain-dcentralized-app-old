'use client';

/**
 * BadgeCard Component
 * 
 * Displays an achievement badge with progress and metadata.
 */

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { 
  BadgeDefinition, 
  getBadgeProgress, 
  getBadgeRarityColor, 
  getBadgeCategoryIcon,
  UserStats 
} from '@/utils/achievements';
import { formatDate, getEtherscanTxUrl } from '@/utils/helpers';

// Badge Icons as SVG components
const BadgeIcons: Record<number, React.ReactNode> = {
  0: ( // First Watch
    <svg className="w-full h-full" fill="currentColor" viewBox="0 0 24 24">
      <path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z"/>
    </svg>
  ),
  1: ( // Streak
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" />
    </svg>
  ),
  2: ( // Century
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
    </svg>
  ),
  3: ( // Medal
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
  ),
  4: ( // Genre Master
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  5: ( // Director Fan
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  ),
  6: ( // Reviewer
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
    </svg>
  ),
  7: ( // Star
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
    </svg>
  ),
  8: ( // Early Adopter
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  ),
  9: ( // Binge Watcher
    <svg className="w-full h-full" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  ),
};

interface BadgeCardProps {
  badge: BadgeDefinition | Omit<BadgeDefinition, 'checkFunction' | 'progress'>;
  isEarned: boolean;
  earnedAt?: Date | string;
  tokenId?: number;
  transactionHash?: string;
  userStats?: UserStats;
  progress?: number;
  showProgress?: boolean;
  size?: 'small' | 'medium' | 'large';
  onMint?: () => void;
  canClaim?: boolean;
  isMinting?: boolean;
}

export default function BadgeCard({
  badge,
  isEarned,
  earnedAt,
  tokenId,
  transactionHash,
  userStats,
  progress: progressProp,
  showProgress = true,
  size = 'medium',
  onMint,
  canClaim,
  isMinting,
}: BadgeCardProps) {
  const rarityColor = getBadgeRarityColor(badge.rarity);
  const categoryIcon = getBadgeCategoryIcon(badge.category);
  
  // Use progressProp if provided, otherwise calculate from userStats
  const progress = progressProp !== undefined
    ? { current: Math.round(progressProp * badge.threshold / 100), target: badge.threshold, percentage: progressProp }
    : userStats && 'progress' in badge && typeof badge.progress === 'function'
    ? getBadgeProgress(badge as BadgeDefinition, userStats)
    : { current: 0, target: badge.threshold, percentage: 0 };

  const sizeClasses = {
    small: 'w-32 p-3',
    medium: 'w-44 p-4',
    large: 'w-56 p-5',
  };

  const iconSizes = {
    small: 'text-3xl',
    medium: 'text-5xl',
    large: 'text-6xl',
  };

  return (
    <motion.div
      whileHover={{ y: -5, scale: 1.02 }}
      className={`${sizeClasses[size]} rounded-xl border-2 ${
        isEarned ? rarityColor : 'border-gray-700 opacity-50'
      } bg-gray-900/50 backdrop-blur-sm flex flex-col items-center text-center relative overflow-hidden`}
    >
      {/* Glow Effect for Earned Badges */}
      {isEarned && (
        <div 
          className={`absolute inset-0 bg-gradient-to-b ${
            badge.rarity === 'legendary' ? 'from-yellow-500/20' :
            badge.rarity === 'epic' ? 'from-purple-500/20' :
            badge.rarity === 'rare' ? 'from-blue-500/20' :
            badge.rarity === 'uncommon' ? 'from-green-500/20' :
            'from-gray-500/20'
          } to-transparent pointer-events-none`}
        />
      )}

      {/* Category Icon */}
      <div className="absolute top-2 left-2 text-sm opacity-60">
        {categoryIcon}
      </div>

      {/* Rarity Badge */}
      <div className={`absolute top-2 right-2 px-2 py-0.5 rounded text-xs font-medium capitalize ${rarityColor} bg-gray-800`}>
        {badge.rarity}
      </div>

      {/* Badge Icon/Image */}
      <div className={`${iconSizes[size]} mb-3 ${isEarned ? '' : 'grayscale opacity-50'} text-current`}>
        <div className={`${size === 'small' ? 'w-8 h-8' : size === 'medium' ? 'w-12 h-12' : 'w-16 h-16'}`}>
          {BadgeIcons[badge.type] || BadgeIcons[0]}
        </div>
      </div>

      {/* Badge Name */}
      <h3 className={`font-bold ${size === 'small' ? 'text-sm' : 'text-base'} text-white mb-1`}>
        {badge.name}
      </h3>

      {/* Badge Description */}
      <p className={`text-gray-400 ${size === 'small' ? 'text-xs' : 'text-sm'} mb-3 line-clamp-2`}>
        {badge.description}
      </p>

      {/* Progress Bar (for unearned badges) */}
      {!isEarned && showProgress && badge.threshold > 0 && userStats && (
        <div className="w-full mb-3">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>{progress.current}</span>
            <span>{progress.target}</span>
          </div>
          <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress.percentage}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className={`h-full ${
                badge.rarity === 'legendary' ? 'bg-yellow-500' :
                badge.rarity === 'epic' ? 'bg-purple-500' :
                badge.rarity === 'rare' ? 'bg-blue-500' :
                badge.rarity === 'uncommon' ? 'bg-green-500' :
                'bg-gray-500'
              }`}
            />
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {progress.percentage.toFixed(0)}% complete
          </p>
        </div>
      )}

      {/* Earned Date & NFT Info */}
      {isEarned && (
        <div className="w-full space-y-2">
          <p className="text-xs text-gray-400">
            Earned: {earnedAt ? formatDate(earnedAt) : 'Unknown'}
          </p>

          {tokenId !== undefined && (
            <p className="text-xs text-purple-400">
              Token #{tokenId}
            </p>
          )}

          {transactionHash && (
            <a
              href={getEtherscanTxUrl(transactionHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300"
            >
              <span>View on Etherscan</span>
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          )}
        </div>
      )}

      {/* Locked Overlay */}
      {!isEarned && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-xl">
          <div className="text-4xl opacity-50">🔒</div>
        </div>
      )}
    </motion.div>
  );
}

// Skeleton loader for BadgeCard
export function BadgeCardSkeleton({ size = 'medium' }: { size?: 'small' | 'medium' | 'large' }) {
  const sizeClasses = {
    small: 'w-32 h-40',
    medium: 'w-44 h-52',
    large: 'w-56 h-64',
  };

  return (
    <div className={`${sizeClasses[size]} rounded-xl bg-gray-800 animate-pulse`} />
  );
}
