/**
 * Profile Service
 * 
 * Handles user profile data storage and retrieval using localStorage.
 * Profile data includes display name, avatar, bio, and preferences.
 * Wallet address is the unique identifier but cannot be changed.
 * 
 * In the future, this can be extended to sync with Supabase.
 */

export interface UserProfile {
  walletAddress: string;
  displayName: string;
  avatar: string | null; // Base64 encoded image or URL
  bio: string;
  favoriteGenres: string[];
  socialLinks: {
    twitter?: string;
    discord?: string;
    letterboxd?: string;
    imdb?: string;
  };
  preferences: {
    showWatchedCount: boolean;
    showBadges: boolean;
    publicProfile: boolean;
  };
  stats: {
    totalWatched: number;
    moviesWatched: number;
    seriesWatched: number;
    joinedAt: number;
    lastUpdated: number;
  };
  createdAt: number; // Timestamp when profile was created
  updatedAt: number; // Timestamp of last update
}

const PROFILE_STORAGE_KEY = 'user_profiles';

/**
 * Get all stored profiles
 */
const getAllProfiles = (): Record<string, UserProfile> => {
  if (typeof window === 'undefined') return {};
  
  try {
    const stored = localStorage.getItem(PROFILE_STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
};

/**
 * Save all profiles to storage
 */
const saveAllProfiles = (profiles: Record<string, UserProfile>): void => {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profiles));
  } catch (error) {
    console.error('Error saving profiles:', error);
  }
};

/**
 * Get user profile by wallet address
 */
export const getProfile = (walletAddress: string): UserProfile | null => {
  if (!walletAddress) return null;
  
  const profiles = getAllProfiles();
  const normalizedAddress = walletAddress.toLowerCase();
  
  return profiles[normalizedAddress] || null;
};

/**
 * Create a new profile for a wallet address
 */
export const createProfile = (walletAddress: string): UserProfile => {
  const normalizedAddress = walletAddress.toLowerCase();
  const now = Date.now();
  
  const newProfile: UserProfile = {
    walletAddress: normalizedAddress,
    displayName: '',
    avatar: null,
    bio: '',
    favoriteGenres: [],
    socialLinks: {},
    preferences: {
      showWatchedCount: true,
      showBadges: true,
      publicProfile: true,
    },
    stats: {
      totalWatched: 0,
      moviesWatched: 0,
      seriesWatched: 0,
      joinedAt: now,
      lastUpdated: now,
    },
    createdAt: now,
    updatedAt: now,
  };
  
  const profiles = getAllProfiles();
  profiles[normalizedAddress] = newProfile;
  saveAllProfiles(profiles);
  
  return newProfile;
};

/**
 * Get or create profile for a wallet address
 */
export const getOrCreateProfile = (walletAddress: string): UserProfile => {
  const existing = getProfile(walletAddress);
  if (existing) return existing;
  return createProfile(walletAddress);
};

/**
 * Update user profile
 */
export const updateProfile = (
  walletAddress: string,
  updates: Partial<Omit<UserProfile, 'walletAddress' | 'stats' | 'createdAt'>>
): UserProfile | null => {
  if (!walletAddress) return null;
  
  const profiles = getAllProfiles();
  const normalizedAddress = walletAddress.toLowerCase();
  
  const existing = profiles[normalizedAddress];
  if (!existing) return null;
  
  const now = Date.now();
  
  const updated: UserProfile = {
    ...existing,
    ...updates,
    walletAddress: normalizedAddress, // Never change wallet address
    createdAt: existing.createdAt || now, // Preserve original creation time
    updatedAt: now,
    stats: {
      ...existing.stats,
      lastUpdated: now,
    },
  };
  
  profiles[normalizedAddress] = updated;
  saveAllProfiles(profiles);
  
  return updated;
};

/**
 * Update profile stats
 */
export const updateProfileStats = (
  walletAddress: string,
  stats: Partial<UserProfile['stats']>
): void => {
  if (!walletAddress) return;
  
  const profiles = getAllProfiles();
  const normalizedAddress = walletAddress.toLowerCase();
  
  const existing = profiles[normalizedAddress];
  if (!existing) return;
  
  profiles[normalizedAddress] = {
    ...existing,
    stats: {
      ...existing.stats,
      ...stats,
      lastUpdated: Date.now(),
    },
  };
  
  saveAllProfiles(profiles);
};

/**
 * Update avatar image
 * @param walletAddress User's wallet address
 * @param imageData Base64 encoded image data
 */
export const updateAvatar = (walletAddress: string, imageData: string | null): boolean => {
  if (!walletAddress) return false;
  
  const profiles = getAllProfiles();
  const normalizedAddress = walletAddress.toLowerCase();
  
  const existing = profiles[normalizedAddress];
  if (!existing) return false;
  
  profiles[normalizedAddress] = {
    ...existing,
    avatar: imageData,
    stats: {
      ...existing.stats,
      lastUpdated: Date.now(),
    },
  };
  
  saveAllProfiles(profiles);
  return true;
};

/**
 * Get display name or shortened wallet address
 */
export const getDisplayName = (profile: UserProfile | null, walletAddress?: string): string => {
  if (profile?.displayName) {
    return profile.displayName;
  }
  
  const address = profile?.walletAddress || walletAddress;
  if (address) {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }
  
  return 'Anonymous';
};

/**
 * Get avatar URL or generate a default one
 */
export const getAvatarUrl = (profile: UserProfile | null, walletAddress?: string): string => {
  if (profile?.avatar) {
    return profile.avatar;
  }
  
  // Generate a gradient avatar based on wallet address
  const address = profile?.walletAddress || walletAddress || '0x0000';
  const colors = generateAvatarColors(address);
  
  // Return a data URL for an SVG gradient avatar
  return `data:image/svg+xml,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${colors[0]};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${colors[1]};stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill="url(#grad)"/>
      <text x="50" y="60" font-size="40" fill="white" text-anchor="middle" font-family="Arial, sans-serif">
        ${(profile?.displayName || address).charAt(0).toUpperCase()}
      </text>
    </svg>
  `)}`;
};

/**
 * Generate gradient colors from wallet address
 */
const generateAvatarColors = (address: string): [string, string] => {
  const hash = address.toLowerCase().replace('0x', '');
  
  // Use different parts of the address for different colors
  const hue1 = parseInt(hash.slice(0, 6), 16) % 360;
  const hue2 = (hue1 + 60 + (parseInt(hash.slice(6, 12), 16) % 60)) % 360;
  
  return [
    `hsl(${hue1}, 70%, 50%)`,
    `hsl(${hue2}, 70%, 40%)`,
  ];
};

/**
 * Available genres for selection
 */
export const AVAILABLE_GENRES = [
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Family',
  'Fantasy',
  'History',
  'Horror',
  'Music',
  'Mystery',
  'Romance',
  'Science Fiction',
  'Thriller',
  'War',
  'Western',
];

/**
 * Delete user profile
 */
export const deleteProfile = (walletAddress: string): boolean => {
  if (!walletAddress) return false;
  
  const profiles = getAllProfiles();
  const normalizedAddress = walletAddress.toLowerCase();
  
  if (!profiles[normalizedAddress]) return false;
  
  delete profiles[normalizedAddress];
  saveAllProfiles(profiles);
  
  return true;
};

/**
 * Export profile data (for backup)
 */
export const exportProfile = (walletAddress: string): string | null => {
  const profile = getProfile(walletAddress);
  if (!profile) return null;
  
  return JSON.stringify(profile, null, 2);
};

/**
 * Import profile data (from backup)
 */
export const importProfile = (walletAddress: string, data: string): boolean => {
  try {
    const imported = JSON.parse(data) as UserProfile;
    
    // Ensure wallet address matches
    if (imported.walletAddress.toLowerCase() !== walletAddress.toLowerCase()) {
      return false;
    }
    
    const profiles = getAllProfiles();
    profiles[walletAddress.toLowerCase()] = {
      ...imported,
      walletAddress: walletAddress.toLowerCase(),
      stats: {
        ...imported.stats,
        lastUpdated: Date.now(),
      },
    };
    
    saveAllProfiles(profiles);
    return true;
  } catch {
    return false;
  }
};
