/**
 * Achievement System
 * 
 * Defines all achievement badges, their requirements, and checking logic.
 * Badges are minted as NFTs when users reach milestones.
 */

import { WatchHistory } from '@/types/supabase';

// ============================================================
// BADGE TYPES & DEFINITIONS
// ============================================================

// Must match the enum in AchievementBadge.sol
export enum BadgeType {
  FIRST_WATCH = 0,
  BINGE_MASTER = 1,
  CENTURY_CLUB = 2,
  SERIES_CHAMPION = 3,
  GENRE_EXPERT = 4,
  MOVIE_BUFF = 5,
  CRITIC = 6,
  EARLY_ADOPTER = 7,
  SOCIAL_BUTTERFLY = 8,
  REWATCHER = 9,
}

export interface BadgeDefinition {
  type: BadgeType;
  name: string;
  description: string;
  imageUrl: string;
  threshold: number;
  checkFunction: (stats: UserStats) => boolean;
  progress: (stats: UserStats) => number;
  category: 'watching' | 'social' | 'special';
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
}

export interface UserStats {
  totalWatched: number;
  moviesWatched: number;
  seriesWatched: number;
  monthlyWatched: number;
  totalReviews: number;
  totalFriends: number;
  rewatchCount: number;
  genreCounts: Map<string, number>;
  completedSeries: number;
  joinDate: Date;
}

// ============================================================
// BADGE DEFINITIONS
// ============================================================

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    type: BadgeType.FIRST_WATCH,
    name: 'First Watch',
    description: 'Watched your very first movie on the platform!',
    imageUrl: '/badges/first-watch.svg',
    threshold: 1,
    checkFunction: (stats) => stats.totalWatched >= 1,
    progress: (stats) => Math.min(stats.totalWatched, 1),
    category: 'watching',
    rarity: 'common',
  },
  {
    type: BadgeType.BINGE_MASTER,
    name: 'Binge Master',
    description: 'Watched 10 movies in a single month!',
    imageUrl: '/badges/binge-master.svg',
    threshold: 10,
    checkFunction: (stats) => stats.monthlyWatched >= 10,
    progress: (stats) => stats.monthlyWatched,
    category: 'watching',
    rarity: 'uncommon',
  },
  {
    type: BadgeType.CENTURY_CLUB,
    name: 'Century Club',
    description: 'Watched 100 movies total!',
    imageUrl: '/badges/century-club.svg',
    threshold: 100,
    checkFunction: (stats) => stats.totalWatched >= 100,
    progress: (stats) => stats.totalWatched,
    category: 'watching',
    rarity: 'rare',
  },
  {
    type: BadgeType.SERIES_CHAMPION,
    name: 'Series Champion',
    description: 'Completed a full TV series!',
    imageUrl: '/badges/series-champion.svg',
    threshold: 1,
    checkFunction: (stats) => stats.completedSeries >= 1,
    progress: (stats) => stats.completedSeries,
    category: 'watching',
    rarity: 'uncommon',
  },
  {
    type: BadgeType.GENRE_EXPERT,
    name: 'Genre Expert',
    description: 'Watched 20+ movies in a single genre!',
    imageUrl: '/badges/genre-expert.svg',
    threshold: 20,
    checkFunction: (stats) => {
      for (const count of stats.genreCounts.values()) {
        if (count >= 20) return true;
      }
      return false;
    },
    progress: (stats) => {
      let max = 0;
      for (const count of stats.genreCounts.values()) {
        if (count > max) max = count;
      }
      return max;
    },
    category: 'watching',
    rarity: 'rare',
  },
  {
    type: BadgeType.MOVIE_BUFF,
    name: 'Movie Buff',
    description: 'Watched 500+ movies!',
    imageUrl: '/badges/movie-buff.svg',
    threshold: 500,
    checkFunction: (stats) => stats.totalWatched >= 500,
    progress: (stats) => stats.totalWatched,
    category: 'watching',
    rarity: 'legendary',
  },
  {
    type: BadgeType.CRITIC,
    name: 'Critic',
    description: 'Written 50+ reviews!',
    imageUrl: '/badges/critic.svg',
    threshold: 50,
    checkFunction: (stats) => stats.totalReviews >= 50,
    progress: (stats) => stats.totalReviews,
    category: 'social',
    rarity: 'epic',
  },
  {
    type: BadgeType.EARLY_ADOPTER,
    name: 'Early Adopter',
    description: 'Joined during the beta period!',
    imageUrl: '/badges/early-adopter.svg',
    threshold: 0,
    checkFunction: (stats) => {
      // Beta period: before January 1, 2026
      const betaEndDate = new Date('2026-01-01');
      return stats.joinDate < betaEndDate;
    },
    progress: () => 1,
    category: 'special',
    rarity: 'legendary',
  },
  {
    type: BadgeType.SOCIAL_BUTTERFLY,
    name: 'Social Butterfly',
    description: 'Added 10+ friends!',
    imageUrl: '/badges/social-butterfly.svg',
    threshold: 10,
    checkFunction: (stats) => stats.totalFriends >= 10,
    progress: (stats) => stats.totalFriends,
    category: 'social',
    rarity: 'uncommon',
  },
  {
    type: BadgeType.REWATCHER,
    name: 'Rewatcher',
    description: 'Rewatched 10 movies!',
    imageUrl: '/badges/rewatcher.svg',
    threshold: 10,
    checkFunction: (stats) => stats.rewatchCount >= 10,
    progress: (stats) => stats.rewatchCount,
    category: 'watching',
    rarity: 'uncommon',
  },
];

// ============================================================
// ACHIEVEMENT CHECKING FUNCTIONS
// ============================================================

/**
 * Get badge definition by type
 */
export const getBadgeDefinition = (type: BadgeType): BadgeDefinition | undefined => {
  return BADGE_DEFINITIONS.find((b) => b.type === type);
};

/**
 * Get all badge definitions
 */
export const getAllBadgeDefinitions = (): BadgeDefinition[] => {
  return BADGE_DEFINITIONS;
};

/**
 * Check which new badges a user has earned
 * @param stats Current user statistics
 * @param earnedBadges Already earned badge types
 * @returns Array of newly earned badge types
 */
export const checkNewBadges = (
  stats: UserStats,
  earnedBadges: BadgeType[]
): BadgeType[] => {
  const newBadges: BadgeType[] = [];

  for (const badge of BADGE_DEFINITIONS) {
    // Skip if already earned
    if (earnedBadges.includes(badge.type)) continue;

    // Check if criteria is met
    if (badge.checkFunction(stats)) {
      newBadges.push(badge.type);
    }
  }

  return newBadges;
};

/**
 * Calculate user statistics from watch history
 */
export const calculateUserStats = (
  watchHistory: WatchHistory[],
  reviewCount: number,
  friendCount: number,
  joinDate: Date
): UserStats => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // Count genres
  const genreCounts = new Map<string, number>();
  let moviesWatched = 0;
  let seriesWatched = 0;
  let monthlyWatched = 0;
  let rewatchCount = 0;

  for (const entry of watchHistory) {
    if (entry.status !== 'completed') continue;

    // This would need the movie data to count properly
    // For now, we'll count all as movies
    moviesWatched++;

    // Count monthly watches
    const watchedDate = new Date(entry.watched_at);
    if (watchedDate >= startOfMonth) {
      monthlyWatched++;
    }

    // Count rewatches
    if (entry.rewatch_count > 0) {
      rewatchCount += entry.rewatch_count;
    }
  }

  return {
    totalWatched: moviesWatched + seriesWatched,
    moviesWatched,
    seriesWatched,
    monthlyWatched,
    totalReviews: reviewCount,
    totalFriends: friendCount,
    rewatchCount,
    genreCounts,
    completedSeries: seriesWatched, // Simplified - would need more logic
    joinDate,
  };
};

/**
 * Get badge progress for display
 */
export const getBadgeProgress = (
  badge: BadgeDefinition,
  stats: UserStats
): { current: number; target: number; percentage: number } => {
  const current = badge.progress(stats);
  const target = badge.threshold;
  const percentage = target > 0 ? Math.min((current / target) * 100, 100) : 100;

  return { current, target, percentage };
};

/**
 * Get badge rarity color
 */
export const getBadgeRarityColor = (rarity: BadgeDefinition['rarity']): string => {
  switch (rarity) {
    case 'common':
      return 'text-gray-400 border-gray-400';
    case 'uncommon':
      return 'text-green-400 border-green-400';
    case 'rare':
      return 'text-blue-400 border-blue-400';
    case 'epic':
      return 'text-purple-400 border-purple-400';
    case 'legendary':
      return 'text-yellow-400 border-yellow-400';
    default:
      return 'text-gray-400 border-gray-400';
  }
};

/**
 * Get badge category icon
 */
export const getBadgeCategoryIcon = (category: BadgeDefinition['category']): string => {
  switch (category) {
    case 'watching':
      return '🎬';
    case 'social':
      return '👥';
    case 'special':
      return '⭐';
    default:
      return '🏆';
  }
};

// ============================================================
// NFT METADATA GENERATION
// ============================================================

/**
 * Generate NFT metadata for a badge
 */
export const generateBadgeMetadata = (
  badge: BadgeDefinition,
  earnedAt: Date,
  ownerAddress: string
) => {
  return {
    name: badge.name,
    description: badge.description,
    image: badge.imageUrl,
    external_url: `https://yourapp.com/badges/${badge.type}`,
    attributes: [
      {
        trait_type: 'Badge Type',
        value: badge.name,
      },
      {
        trait_type: 'Category',
        value: badge.category,
      },
      {
        trait_type: 'Rarity',
        value: badge.rarity,
      },
      {
        trait_type: 'Earned Date',
        value: earnedAt.toISOString(),
      },
      {
        trait_type: 'Original Owner',
        value: ownerAddress,
      },
    ],
  };
};

// ============================================================
// ALIAS EXPORTS (for compatibility with page imports)
// ============================================================

// Alias for BADGE_DEFINITIONS
export const ACHIEVEMENTS = BADGE_DEFINITIONS;

// Achievement type alias
export type Achievement = BadgeDefinition;

/**
 * Check eligible achievements for a user based on their stats
 */
export const checkEligibleAchievements = async (
  walletAddress: string,
  stats?: {
    totalWatched: number;
    moviesWatched: number;
    tvWatched: number;
  }
): Promise<BadgeDefinition[]> => {
  // Get stats if not provided
  const userStats = stats || { totalWatched: 0, moviesWatched: 0, tvWatched: 0 };
  
  // Find badges that are eligible based on stats
  const eligible = BADGE_DEFINITIONS.filter((badge) => {
    const progress = getAchievementProgress(badge, {
      totalWatched: userStats.totalWatched,
      moviesWatched: userStats.moviesWatched,
      tvWatched: userStats.tvWatched,
      genreCount: 0,
      friendCount: 0,
    });
    return progress >= 100;
  });
  
  return eligible;
};

/**
 * Mint an achievement badge
 */
export const mintAchievementBadge = async (walletAddress: string, badge: BadgeDefinition): Promise<void> => {
  // In a real implementation, this would interact with the smart contract
  console.log(`Minting badge ${badge.name} for ${walletAddress}`);
};

/**
 * Get achievement progress percentage
 */
export const getAchievementProgress = (
  achievement: BadgeDefinition,
  stats: {
    totalWatched: number;
    moviesWatched: number;
    tvWatched: number;
    genreCount: number;
    friendCount: number;
  }
): number => {
  const { threshold } = achievement;
  
  switch (achievement.type) {
    case BadgeType.FIRST_WATCH:
      return Math.min((stats.totalWatched / 1) * 100, 100);
    case BadgeType.BINGE_MASTER:
      return Math.min((stats.totalWatched / 10) * 100, 100);
    case BadgeType.CENTURY_CLUB:
      return Math.min((stats.totalWatched / 100) * 100, 100);
    case BadgeType.MOVIE_BUFF:
      return Math.min((stats.moviesWatched / 50) * 100, 100);
    case BadgeType.SERIES_CHAMPION:
      return Math.min((stats.tvWatched / 25) * 100, 100);
    case BadgeType.GENRE_EXPERT:
      return Math.min((stats.genreCount / 5) * 100, 100);
    case BadgeType.SOCIAL_BUTTERFLY:
      return Math.min((stats.friendCount / 10) * 100, 100);
    default:
      return 0;
  }
};

export default {
  BadgeType,
  BADGE_DEFINITIONS,
  ACHIEVEMENTS,
  getBadgeDefinition,
  getAllBadgeDefinitions,
  checkNewBadges,
  calculateUserStats,
  getBadgeProgress,
  getBadgeRarityColor,
  getBadgeCategoryIcon,
  generateBadgeMetadata,
  checkEligibleAchievements,
  mintAchievementBadge,
  getAchievementProgress,
};
