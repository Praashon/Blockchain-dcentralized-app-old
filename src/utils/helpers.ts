/**
 * Helper Utilities
 * 
 * Common helper functions used throughout the application.
 */

import { format, formatDistanceToNow, isValid } from 'date-fns';

// ============================================================
// DATE FORMATTING
// ============================================================

/**
 * Format date for display
 */
export const formatDate = (date: string | Date | null): string => {
  if (!date) return 'Unknown';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (!isValid(d)) return 'Invalid date';
  return format(d, 'MMM d, yyyy');
};

/**
 * Format date with time
 */
export const formatDateTime = (date: string | Date | null): string => {
  if (!date) return 'Unknown';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (!isValid(d)) return 'Invalid date';
  return format(d, 'MMM d, yyyy h:mm a');
};

/**
 * Format relative time (e.g., "2 hours ago")
 */
export const formatRelativeTime = (date: string | Date | null): string => {
  if (!date) return 'Unknown';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (!isValid(d)) return 'Invalid date';
  return formatDistanceToNow(d, { addSuffix: true });
};

/**
 * Format year from date
 */
export const getYear = (date: string | null): number | null => {
  if (!date) return null;
  const d = new Date(date);
  return isValid(d) ? d.getFullYear() : null;
};

// ============================================================
// STRING FORMATTING
// ============================================================

/**
 * Truncate text with ellipsis
 */
export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
};

/**
 * Format wallet address for display (0x1234...5678)
 */
export const formatAddress = (address: string | null): string => {
  if (!address) return '';
  if (address.length < 10) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

/**
 * Capitalize first letter
 */
export const capitalize = (str: string): string => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

/**
 * Convert to title case
 */
export const toTitleCase = (str: string): string => {
  return str
    .toLowerCase()
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

/**
 * Generate slug from string
 */
export const slugify = (str: string): string => {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// ============================================================
// NUMBER FORMATTING
// ============================================================

/**
 * Format number with commas
 */
export const formatNumber = (num: number): string => {
  return num.toLocaleString();
};

/**
 * Format currency
 */
export const formatCurrency = (
  amount: number,
  currency: string = 'USD'
): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
};

/**
 * Format percentage
 */
export const formatPercentage = (value: number, decimals: number = 1): string => {
  return `${value.toFixed(decimals)}%`;
};

/**
 * Format rating (1-5 stars or 1-10 score)
 */
export const formatRating = (rating: number | null, maxRating: number = 5): string => {
  if (rating === null) return 'Not rated';
  return `${rating}/${maxRating}`;
};

/**
 * Convert 10-point rating to 5-star
 */
export const convertTo5Star = (rating: number): number => {
  return Math.round((rating / 10) * 5 * 10) / 10;
};

// ============================================================
// ARRAY UTILITIES
// ============================================================

/**
 * Remove duplicates from array
 */
export const uniqueArray = <T>(arr: T[]): T[] => {
  return [...new Set(arr)];
};

/**
 * Group array by key
 */
export const groupBy = <T>(arr: T[], key: keyof T): Record<string, T[]> => {
  return arr.reduce((groups, item) => {
    const value = String(item[key]);
    return {
      ...groups,
      [value]: [...(groups[value] || []), item],
    };
  }, {} as Record<string, T[]>);
};

/**
 * Sort array by key
 */
export const sortBy = <T>(
  arr: T[],
  key: keyof T,
  order: 'asc' | 'desc' = 'asc'
): T[] => {
  return [...arr].sort((a, b) => {
    const valueA = a[key];
    const valueB = b[key];

    if (valueA < valueB) return order === 'asc' ? -1 : 1;
    if (valueA > valueB) return order === 'asc' ? 1 : -1;
    return 0;
  });
};

/**
 * Shuffle array
 */
export const shuffleArray = <T>(arr: T[]): T[] => {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// ============================================================
// VALIDATION
// ============================================================

/**
 * Validate Ethereum address
 */
export const isValidEthAddress = (address: string): boolean => {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
};

/**
 * Validate email
 */
export const isValidEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

/**
 * Validate username (3-30 chars, alphanumeric + underscore)
 */
export const isValidUsername = (username: string): boolean => {
  return /^[a-zA-Z0-9_]{3,30}$/.test(username);
};

/**
 * Check if string is empty or whitespace
 */
export const isEmpty = (str: string | null | undefined): boolean => {
  return !str || str.trim().length === 0;
};

// ============================================================
// URL UTILITIES
// ============================================================

/**
 * Get Etherscan URL for address
 */
export const getEtherscanAddressUrl = (
  address: string,
  network: 'mainnet' | 'sepolia' = 'sepolia'
): string => {
  const base = network === 'mainnet' ? 'etherscan.io' : 'sepolia.etherscan.io';
  return `https://${base}/address/${address}`;
};

/**
 * Get Etherscan URL for transaction
 */
export const getEtherscanTxUrl = (
  txHash: string,
  network: 'mainnet' | 'sepolia' = 'sepolia'
): string => {
  const base = network === 'mainnet' ? 'etherscan.io' : 'sepolia.etherscan.io';
  return `https://${base}/tx/${txHash}`;
};

/**
 * Get OpenSea URL for NFT
 */
export const getOpenSeaUrl = (
  contractAddress: string,
  tokenId: number,
  network: 'mainnet' | 'sepolia' = 'sepolia'
): string => {
  const base = network === 'mainnet' ? 'opensea.io' : 'testnets.opensea.io';
  return `https://${base}/assets/${network}/${contractAddress}/${tokenId}`;
};

// ============================================================
// STORAGE UTILITIES
// ============================================================

/**
 * Safe localStorage get
 */
export const getFromStorage = <T>(key: string, defaultValue: T): T => {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
};

/**
 * Safe localStorage set
 */
export const setToStorage = <T>(key: string, value: T): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('Error saving to localStorage:', error);
  }
};

/**
 * Remove from localStorage
 */
export const removeFromStorage = (key: string): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error('Error removing from localStorage:', error);
  }
};

// ============================================================
// MISC UTILITIES
// ============================================================

/**
 * Delay execution
 */
export const delay = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

/**
 * Copy text to clipboard
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(textArea);
    }
  }
};

/**
 * Debounce function
 */
export const debounce = <T extends (...args: Parameters<T>) => ReturnType<T>>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

/**
 * Generate random color
 */
export const generateRandomColor = (): string => {
  const colors = [
    '#FF6B6B',
    '#4ECDC4',
    '#45B7D1',
    '#96CEB4',
    '#FFEAA7',
    '#DDA0DD',
    '#98D8C8',
    '#F7DC6F',
    '#BB8FCE',
    '#85C1E9',
  ];
  return colors[Math.floor(Math.random() * colors.length)];
};

/**
 * Generate avatar from address
 */
export const generateAvatar = (address: string): string => {
  // Use a service like DiceBear for avatar generation
  return `https://api.dicebear.com/7.x/identicon/svg?seed=${address}`;
};

/**
 * Get genre color
 */
export const getGenreColor = (genre: string): string => {
  const genreColors: Record<string, string> = {
    Action: '#FF6B6B',
    Adventure: '#4ECDC4',
    Animation: '#45B7D1',
    Comedy: '#96CEB4',
    Crime: '#2C3E50',
    Documentary: '#95A5A6',
    Drama: '#9B59B6',
    Family: '#F39C12',
    Fantasy: '#8E44AD',
    History: '#D35400',
    Horror: '#1A1A1A',
    Music: '#E74C3C',
    Mystery: '#34495E',
    Romance: '#FF69B4',
    'Science Fiction': '#00CED1',
    'TV Movie': '#7F8C8D',
    Thriller: '#C0392B',
    War: '#2E4053',
    Western: '#D2691E',
  };
  return genreColors[genre] || '#6B7280';
};

/**
 * Get status badge color
 */
export const getStatusColor = (
  status: 'watching' | 'completed' | 'plan_to_watch' | 'dropped'
): string => {
  const colors = {
    watching: 'bg-blue-500',
    completed: 'bg-green-500',
    plan_to_watch: 'bg-yellow-500',
    dropped: 'bg-red-500',
  };
  return colors[status] || 'bg-gray-500';
};

/**
 * Get status display text
 */
export const getStatusText = (
  status: 'watching' | 'completed' | 'plan_to_watch' | 'dropped'
): string => {
  const texts = {
    watching: 'Watching',
    completed: 'Completed',
    plan_to_watch: 'Plan to Watch',
    dropped: 'Dropped',
  };
  return texts[status] || status;
};

export default {
  formatDate,
  formatDateTime,
  formatRelativeTime,
  getYear,
  truncateText,
  formatAddress,
  capitalize,
  toTitleCase,
  slugify,
  formatNumber,
  formatCurrency,
  formatPercentage,
  formatRating,
  convertTo5Star,
  uniqueArray,
  groupBy,
  sortBy,
  shuffleArray,
  isValidEthAddress,
  isValidEmail,
  isValidUsername,
  isEmpty,
  getEtherscanAddressUrl,
  getEtherscanTxUrl,
  getOpenSeaUrl,
  getFromStorage,
  setToStorage,
  removeFromStorage,
  delay,
  copyToClipboard,
  debounce,
  generateRandomColor,
  generateAvatar,
  getGenreColor,
  getStatusColor,
  getStatusText,
};
