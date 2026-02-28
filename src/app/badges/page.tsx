'use client';

/**
 * Badges Page
 * 
 * Displays user's earned NFT badges and available achievements.
 */

import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { BadgeCard } from '@/components';
import { useWallet } from '@/context/WalletContext';
import { getLocalWatchlist } from '@/lib/localWatchlist';
import { getUserWatchCount } from '@/lib/web3Config';
import { 
  ACHIEVEMENTS, 
  checkEligibleAchievements, 
  mintAchievementBadge,
  getAchievementProgress,
  BadgeDefinition 
} from '@/utils/achievements';

interface BadgeStatus {
  type: number;
  name: string;
  description: string;
  imageUrl: string;
  threshold: number;
  category: 'watching' | 'social' | 'special';
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  earned: boolean;
  earnedAt?: string;
  tokenId?: number;
  progress: number;
  canClaim: boolean;
  id: number;
}

export default function BadgesPage() {
  const { isConnected, address } = useWallet();
  const [badges, setBadges] = useState<BadgeStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [mintingId, setMintingId] = useState<number | null>(null);
  const [userStats, setUserStats] = useState({
    totalWatched: 0,
    moviesWatched: 0,
    tvWatched: 0,
    onChainCount: 0,
  });

  // Fetch badge status
  const fetchBadgeStatus = useCallback(async () => {
    if (!address) return;

    setIsLoading(true);
    try {
      // Get stats from local watchlist
      const localWatchlist = getLocalWatchlist();
      const watchedItems = localWatchlist.filter(item => item.watchedAt);
      const moviesWatched = watchedItems.filter(item => item.mediaType === 'movie').length;
      const tvWatched = watchedItems.filter(item => item.mediaType === 'tv').length;
      const totalWatched = watchedItems.length;
      
      console.log('📊 Badge stats:', { totalWatched, moviesWatched, tvWatched, watchedItems });
      
      // Get on-chain watch count
      let onChainCount = 0;
      try {
        onChainCount = await getUserWatchCount(address);
      } catch (err) {
        console.warn('Could not fetch on-chain count:', err);
      }
      
      setUserStats({
        totalWatched,
        moviesWatched,
        tvWatched,
        onChainCount,
      });

      // Get eligible achievements with stats
      const eligible = await checkEligibleAchievements(address, {
        totalWatched,
        moviesWatched,
        tvWatched,
      });
      const eligibleIds = new Set(eligible.map((a) => a.type));
      console.log('🏆 Eligible badges:', eligible.map(e => e.name));

      // Build badge status list
      const badgeStatuses: BadgeStatus[] = ACHIEVEMENTS.map((achievement) => {
        const progress = getAchievementProgress(achievement, {
          totalWatched,
          moviesWatched,
          tvWatched,
          genreCount: 0, // Not tracked yet
          friendCount: 0, // Not tracked yet
        });

        return {
          id: achievement.type,
          type: achievement.type,
          name: achievement.name,
          description: achievement.description,
          imageUrl: achievement.imageUrl,
          threshold: achievement.threshold,
          category: achievement.category,
          rarity: achievement.rarity,
          earned: progress >= 100,
          progress,
          canClaim: eligibleIds.has(achievement.type) && progress >= 100,
        };
      });

      setBadges(badgeStatuses);
    } catch (error) {
      console.error('Error fetching badge status:', error);
    } finally {
      setIsLoading(false);
    }
  }, [address]);

  useEffect(() => {
    if (isConnected && address) {
      fetchBadgeStatus();
    } else {
      setIsLoading(false);
    }
  }, [isConnected, address, fetchBadgeStatus]);

  // Handle badge minting
  const handleMintBadge = async (badge: BadgeStatus) => {
    if (!address || mintingId !== null) return;

    setMintingId(badge.id);
    try {
      // Convert BadgeStatus back to BadgeDefinition for the mint function
      const badgeDef: BadgeDefinition = ACHIEVEMENTS.find(a => a.type === badge.type) || ACHIEVEMENTS[0];
      await mintAchievementBadge(address, badgeDef);
      await fetchBadgeStatus();
    } catch (error) {
      console.error('Error minting badge:', error);
    } finally {
      setMintingId(null);
    }
  };

  // Stats display
  const earnedCount = badges.filter((b) => b.earned).length;
  const totalBadges = badges.length;

  // Not connected state
  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-md"
        >
          <svg className="w-16 h-16 mx-auto mb-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
          </svg>
          <h1 className="text-2xl md:text-3xl font-bold mb-4">
            Connect Your Wallet
          </h1>
          <p className="text-theme-secondary mb-8">
            Connect your MetaMask wallet to view and earn achievement badges.
          </p>
          <Link
            href="/"
            className="inline-block px-6 py-3 bg-purple-600 hover:bg-purple-700 
              text-white font-semibold rounded-xl transition-colors"
          >
            Go Home
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Achievement Badges</h1>
          <p className="text-gray-400">
            Earn NFT badges for your movie-watching milestones.
          </p>
        </motion.div>

        {/* Progress Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gradient-to-r from-purple-900/30 to-pink-900/30 rounded-2xl p-6 mb-8 border border-purple-500/20"
        >
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            {/* Badge Progress Ring */}
            <div className="flex-shrink-0">
              <div className="relative w-32 h-32">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    className="text-gray-700"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="url(#gradient)"
                    strokeWidth="8"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={`${(earnedCount / totalBadges) * 352} 352`}
                  />
                  <defs>
                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#a855f7" />
                      <stop offset="100%" stopColor="#ec4899" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-2xl font-bold">{earnedCount}/{totalBadges}</div>
                    <div className="text-xs text-gray-400">Badges</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Watched', value: userStats.totalWatched, icon: (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )},
                { label: 'Movies', value: userStats.moviesWatched, icon: (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z"/>
                  </svg>
                )},
                { label: 'TV Shows', value: userStats.tvWatched, icon: (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                )},
                { label: 'On-Chain', value: userStats.onChainCount, icon: (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                )},
              ].map((stat) => (
                <div key={stat.label} className="text-center md:text-left">
                  <div className="flex items-center justify-center md:justify-start gap-2 mb-1">
                    <span className="text-purple-400">{stat.icon}</span>
                    <span className="text-theme-secondary text-sm">{stat.label}</span>
                  </div>
                  <div className="text-xl font-bold">{stat.value}</div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Earned Badges Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <svg className="w-6 h-6 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
            Earned Badges
          </h2>

          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="aspect-square bg-theme-tertiary rounded-2xl animate-pulse"
                />
              ))}
            </div>
          ) : badges.filter((b) => b.earned).length === 0 ? (
            <div className="bg-theme-tertiary rounded-2xl p-8 text-center border border-theme">
              <svg className="w-12 h-12 mx-auto mb-4 text-theme-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="text-lg font-semibold mb-2">No badges earned yet</h3>
              <p className="text-theme-secondary">
                Start watching movies and TV shows to earn your first badge!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {badges
                .filter((b) => b.earned)
                .map((badge, index) => (
                  <motion.div
                    key={badge.id}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <BadgeCard
                      badge={badge}
                      isEarned={true}
                      progress={100}
                      onMint={() => {}}
                    />
                  </motion.div>
                ))}
            </div>
          )}
        </motion.div>

        {/* Available Badges Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <span>🔓</span> Available Badges
          </h2>

          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="aspect-square bg-gray-800 rounded-2xl animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {badges
                .filter((b) => !b.earned)
                .map((badge, index) => (
                  <motion.div
                    key={badge.id}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <BadgeCard
                      badge={badge}
                      isEarned={false}
                      progress={badge.progress}
                      canClaim={badge.canClaim}
                      onMint={() => handleMintBadge(badge)}
                      isMinting={mintingId === badge.id}
                    />
                  </motion.div>
                ))}
            </div>
          )}
        </motion.div>

        {/* Badge Info */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-12 bg-gray-800/30 rounded-2xl p-6 border border-gray-700"
        >
          <h3 className="text-lg font-semibold mb-4">About Achievement Badges</h3>
          <div className="grid md:grid-cols-2 gap-6 text-gray-400 text-sm">
            <div>
              <h4 className="font-medium text-white mb-2">What are badges?</h4>
              <p>
                Achievement badges are NFTs (Non-Fungible Tokens) minted on the Ethereum 
                blockchain. Each badge represents a milestone in your movie-watching journey 
                and serves as verifiable proof of your achievements.
              </p>
            </div>
            <div>
              <h4 className="font-medium text-white mb-2">How do I earn badges?</h4>
              <p>
                Badges are earned by reaching specific milestones, such as watching your 
                first movie, completing 10 watches, or exploring different genres. Once 
                eligible, you can mint the badge as an NFT to your wallet.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
