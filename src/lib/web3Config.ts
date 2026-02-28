/**
 * Web3 Configuration and Utilities
 * 
 * This file handles all blockchain interactions including:
 * - Wallet connection (MetaMask)
 * - Contract instances
 * - Transaction helpers
 */

import { ethers, BrowserProvider, Contract, JsonRpcProvider } from 'ethers';

// Extend Window interface for ethereum
declare global {
  interface Window {
    ethereum?: {
      isMetaMask?: boolean;
      request: <T = unknown>(args: { method: string; params?: unknown[] }) => Promise<T>;
      on: (event: string, callback: (...args: unknown[]) => void) => void;
      removeListener: (event: string, callback: (...args: unknown[]) => void) => void;
      removeAllListeners: (event: string) => void;
    };
  }
}

// Import contract ABIs (will be generated after deployment)
// For now, we'll use dynamic imports

// Contract addresses from environment
const WATCHLIST_CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_WATCHLIST_CONTRACT_ADDRESS || process.env.NEXT_PUBLIC_WATCHLIST_CONTRACT || '';
const BADGE_CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_BADGE_CONTRACT_ADDRESS || process.env.NEXT_PUBLIC_BADGE_NFT_CONTRACT || '';

// Debug: Log contract addresses on load (only in browser)
if (typeof window !== 'undefined') {
  console.log('🔧 Web3Config loaded');
  console.log('📍 WATCHLIST_CONTRACT_ADDRESS:', WATCHLIST_CONTRACT_ADDRESS || '(not set)');
  console.log('📍 BADGE_CONTRACT_ADDRESS:', BADGE_CONTRACT_ADDRESS || '(not set)');
}

// Check if contracts are configured
export const isContractsConfigured = (): boolean => {
  const configured = !!(WATCHLIST_CONTRACT_ADDRESS && BADGE_CONTRACT_ADDRESS);
  if (typeof window !== 'undefined') {
    console.log('🔍 isContractsConfigured:', configured);
  }
  return configured;
};

// Build Alchemy RPC URL
const ALCHEMY_API_KEY = process.env.NEXT_PUBLIC_ALCHEMY_API_KEY || '';
const ALCHEMY_RPC_URL = ALCHEMY_API_KEY 
  ? `https://eth-sepolia.g.alchemy.com/v2/${ALCHEMY_API_KEY}`
  : 'https://rpc.sepolia.org';

// Sepolia chain configuration
export const SEPOLIA_CHAIN_ID = '0xaa36a7'; // 11155111 in hex
export const SEPOLIA_CHAIN_CONFIG = {
  chainId: SEPOLIA_CHAIN_ID,
  chainName: 'Sepolia Testnet',
  nativeCurrency: {
    name: 'Sepolia ETH',
    symbol: 'SEP',
    decimals: 18,
  },
  rpcUrls: [ALCHEMY_RPC_URL],
  blockExplorerUrls: ['https://sepolia.etherscan.io'],
};

// ============================================================
// WALLET CONNECTION
// ============================================================

/**
 * Check if MetaMask is installed
 */
export const isMetaMaskInstalled = (): boolean => {
  if (typeof window === 'undefined') return false;
  return typeof window.ethereum !== 'undefined' && !!window.ethereum.isMetaMask;
};

/**
 * Connect to MetaMask wallet
 * @returns Connected wallet address or null
 */
export const connectWallet = async (): Promise<string | null> => {
  if (!isMetaMaskInstalled() || !window.ethereum) {
    alert('Please install MetaMask to use this dApp!');
    window.open('https://metamask.io/download/', '_blank');
    return null;
  }

  try {
    // Request account access
    const accounts = await window.ethereum.request<string[]>({
      method: 'eth_requestAccounts',
    });

    // Check if on correct network
    const chainId = await window.ethereum.request<string>({ method: 'eth_chainId' });
    
    if (chainId !== SEPOLIA_CHAIN_ID) {
      // Try to switch to Sepolia
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: SEPOLIA_CHAIN_ID }],
        });
      } catch (switchError: unknown) {
        // If Sepolia is not added, add it
        const error = switchError as { code: number };
        if (error.code === 4902) {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [SEPOLIA_CHAIN_CONFIG],
          });
        } else {
          throw switchError;
        }
      }
    }

    return accounts?.[0] || null;
  } catch (error) {
    console.error('Error connecting wallet:', error);
    return null;
  }
};

/**
 * Disconnect wallet (clear local state)
 * Note: MetaMask doesn't have a true disconnect, we just clear our app state
 */
export const disconnectWallet = (): void => {
  // Clear any local storage related to wallet
  if (typeof window !== 'undefined') {
    localStorage.removeItem('walletConnected');
    localStorage.removeItem('userAddress');
  }
};

/**
 * Get currently connected accounts
 */
export const getConnectedAccounts = async (): Promise<string[]> => {
  if (!isMetaMaskInstalled() || !window.ethereum) return [];
  
  try {
    const accounts = await window.ethereum.request<string[]>({
      method: 'eth_accounts',
    });
    return accounts || [];
  } catch (error) {
    console.error('Error getting accounts:', error);
    return [];
  }
};

/**
 * Check if wallet is connected
 */
export const isWalletConnected = async (): Promise<boolean> => {
  const accounts = await getConnectedAccounts();
  return accounts.length > 0;
};

// ============================================================
// PROVIDER AND SIGNER
// ============================================================

/**
 * Get a PUBLIC read-only provider (works without MetaMask)
 * Uses Alchemy RPC for reliable public access
 */
export const getPublicProvider = (): JsonRpcProvider => {
  return new JsonRpcProvider(ALCHEMY_RPC_URL);
};

/**
 * Get ethers provider (requires MetaMask)
 */
export const getProvider = (): BrowserProvider | null => {
  if (typeof window === 'undefined' || !window.ethereum) return null;
  return new BrowserProvider(window.ethereum);
};

/**
 * Get signer for transactions
 */
export const getSigner = async () => {
  console.log('🔑 Getting signer...');
  const provider = getProvider();
  if (!provider) {
    console.error('❌ No provider available');
    return null;
  }
  
  try {
    const signer = await provider.getSigner();
    const address = await signer.getAddress();
    console.log('✅ Got signer for address:', address);
    return signer;
  } catch (error) {
    console.error('❌ Error getting signer:', error);
    return null;
  }
};

// ============================================================
// CONTRACT INSTANCES
// ============================================================

// WatchlistRegistry ABI (core functions only - full ABI loaded from file)
const WATCHLIST_ABI = [
  'function logWatch(string memory _movieId, string memory _contentType, string memory _genre) public',
  'function batchLogWatch(string[] memory _movieIds, string[] memory _contentTypes, string[] memory _genres) public',
  'function verifyWatch(address _user, string memory _movieId) public view returns (bool watched, uint256 timestamp, string memory contentType)',
  'function getUserWatchCount(address _user) public view returns (uint256)',
  'function getUserWatchlist(address _user) public view returns (string[] memory)',
  'function getGenreCount(address _user, string memory _genre) public view returns (uint256)',
  'function getCurrentMonthWatchCount(address _user) public view returns (uint256)',
  'function getWatchEntry(address _user, string memory _movieId) public view returns (tuple(string movieId, uint256 watchedAt, bool isVerified, string contentType))',
  'event MovieWatched(address indexed user, string movieId, uint256 timestamp, string contentType)',
];

// AchievementBadge ABI (core functions only)
const BADGE_ABI = [
  'function mintBadge(address _user, uint8 _badgeType, string memory _tokenURI) public returns (uint256)',
  'function hasBadge(address _user, uint8 _badgeType) public view returns (bool)',
  'function getUserBadges(address _user) public view returns (uint256[] memory)',
  'function getUserBadgeDetails(address _user) public view returns (uint8[] memory badgeTypes, uint256[] memory earnedTimes)',
  'function getBadgeInfo(uint8 _badgeType) public view returns (tuple(string name, string description, string imageURI, uint256 threshold))',
  'function getUserBadgeCount(address _user) public view returns (uint256)',
  'function getMissingBadges(address _user) public view returns (uint8[] memory)',
  'function balanceOf(address owner) public view returns (uint256)',
  'function tokenURI(uint256 tokenId) public view returns (string memory)',
  'event BadgeMinted(address indexed user, uint256 indexed tokenId, uint8 badgeType, uint256 timestamp)',
];

/**
 * Get WatchlistRegistry contract instance
 */
export const getWatchlistContract = async () => {
  console.log('🔧 Getting WatchlistContract...');
  console.log('📍 Address:', WATCHLIST_CONTRACT_ADDRESS);
  
  if (!WATCHLIST_CONTRACT_ADDRESS) {
    console.error('❌ WATCHLIST_CONTRACT_ADDRESS not set');
    return null;
  }
  
  const signer = await getSigner();
  if (!signer) {
    console.error('❌ Could not get signer');
    return null;
  }
  
  console.log('✅ Got signer, creating contract instance');
  return new Contract(WATCHLIST_CONTRACT_ADDRESS, WATCHLIST_ABI, signer);
};

/**
 * Get WatchlistRegistry contract for read-only operations
 * Uses PUBLIC provider - works without MetaMask!
 */
export const getWatchlistContractReadOnly = () => {
  if (!WATCHLIST_CONTRACT_ADDRESS) return null;
  
  // Use public provider for read-only operations (works without MetaMask)
  const provider = getPublicProvider();
  return new Contract(WATCHLIST_CONTRACT_ADDRESS, WATCHLIST_ABI, provider);
};

/**
 * Get AchievementBadge contract instance
 */
export const getBadgeContract = async () => {
  const signer = await getSigner();
  if (!signer || !BADGE_CONTRACT_ADDRESS) return null;
  
  return new Contract(BADGE_CONTRACT_ADDRESS, BADGE_ABI, signer);
};

/**
 * Get AchievementBadge contract for read-only operations
 * Uses PUBLIC provider - works without MetaMask!
 */
export const getBadgeContractReadOnly = () => {
  if (!BADGE_CONTRACT_ADDRESS) return null;
  
  // Use public provider for read-only operations (works without MetaMask)
  const provider = getPublicProvider();
  return new Contract(BADGE_CONTRACT_ADDRESS, BADGE_ABI, provider);
};

// ============================================================
// WATCHLIST FUNCTIONS
// ============================================================

/**
 * Log a movie/series as watched on-chain
 */
export const logWatchOnChain = async (
  movieId: string,
  contentType: 'movie' | 'series',
  genre: string
): Promise<{ success: boolean; txHash?: string; error?: string }> => {
  try {
    console.log('🎬 logWatchOnChain called:', { movieId, contentType, genre });
    console.log('📍 Contract address:', WATCHLIST_CONTRACT_ADDRESS);
    
    // First check if MetaMask is installed
    if (!isMetaMaskInstalled() || !window.ethereum) {
      return { success: false, error: 'MetaMask not installed' };
    }
    
    // Ensure we're connected and have permission
    const accounts = await window.ethereum.request<string[]>({
      method: 'eth_requestAccounts',
    });
    console.log('👤 Connected account:', accounts?.[0]);
    
    if (!accounts || accounts.length === 0) {
      return { success: false, error: 'No wallet connected' };
    }
    
    // Check network
    const chainId = await window.ethereum.request<string>({ method: 'eth_chainId' });
    console.log('🔗 Current chain:', chainId);
    
    if (chainId !== SEPOLIA_CHAIN_ID) {
      // Try to switch to Sepolia
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: SEPOLIA_CHAIN_ID }],
        });
      } catch (switchError: unknown) {
        const error = switchError as { code: number };
        if (error.code === 4902) {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [SEPOLIA_CHAIN_CONFIG],
          });
        } else {
          return { success: false, error: 'Please switch to Sepolia testnet' };
        }
      }
    }
    
    const contract = await getWatchlistContract();
    if (!contract) {
      console.error('❌ Contract not available');
      return { success: false, error: 'Contract not available. Check contract address.' };
    }
    console.log('✅ Contract instance created');

    // Check if already watched (to give better error message)
    try {
      const readContract = getWatchlistContractReadOnly();
      if (readContract) {
        const isAlreadyWatched = await readContract.verifyWatch(accounts[0], movieId);
        if (isAlreadyWatched && isAlreadyWatched[0]) {
          console.log('⚠️ Already logged this content on-chain');
          return { success: false, error: 'You have already logged this content on-chain!' };
        }
      }
    } catch (checkError) {
      console.log('Could not pre-check watch status, continuing...');
    }

    console.log('📝 Calling logWatch on contract...');
    const tx = await contract.logWatch(movieId, contentType, genre);
    console.log('⏳ Transaction sent:', tx.hash);
    
    const receipt = await tx.wait();
    console.log('✅ Transaction confirmed:', receipt.hash);

    return {
      success: true,
      txHash: receipt.hash,
    };
  } catch (error: unknown) {
    const err = error as { reason?: string; message: string; code?: number | string };
    console.error('❌ Error logging watch:', error);
    
    // Check for user rejection
    if (err.code === 4001 || err.code === 'ACTION_REJECTED') {
      return { success: false, error: 'Transaction rejected by user' };
    }
    
    // Check for revert with reason
    if (err.code === 'CALL_EXCEPTION') {
      // Check if it's a duplicate watch error
      if (err.message?.includes('Already logged') || err.reason?.includes('Already logged')) {
        return { success: false, error: 'You have already logged this content on-chain!' };
      }
      return { success: false, error: 'Transaction reverted. You may have already logged this content.' };
    }
    
    return {
      success: false,
      error: err.reason || err.message || 'Unknown error occurred',
    };
  }
};

/**
 * Batch log multiple movies as watched
 */
export const batchLogWatchOnChain = async (
  movies: Array<{ movieId: string; contentType: string; genre: string }>
): Promise<{ success: boolean; txHash?: string; error?: string }> => {
  try {
    const contract = await getWatchlistContract();
    if (!contract) {
      return { success: false, error: 'Contract not available' };
    }

    const movieIds = movies.map((m) => m.movieId);
    const contentTypes = movies.map((m) => m.contentType);
    const genres = movies.map((m) => m.genre);

    const tx = await contract.batchLogWatch(movieIds, contentTypes, genres);
    const receipt = await tx.wait();

    return {
      success: true,
      txHash: receipt.hash,
    };
  } catch (error: unknown) {
    const err = error as { reason?: string; message: string };
    console.error('Error batch logging:', error);
    return {
      success: false,
      error: err.reason || err.message,
    };
  }
};

/**
 * Verify if a user has watched a movie
 */
export const verifyWatch = async (
  userAddress: string,
  movieId: string
): Promise<{ watched: boolean; timestamp: number; contentType: string } | null> => {
  try {
    console.log('🔍 Verifying watch:', { userAddress, movieId });
    
    // Try using Alchemy provider for more reliable reads
    let contract;
    if (ALCHEMY_API_KEY) {
      const { JsonRpcProvider, Contract: EthersContract } = await import('ethers');
      const alchemyProvider = new JsonRpcProvider(ALCHEMY_RPC_URL);
      contract = new EthersContract(WATCHLIST_CONTRACT_ADDRESS, WATCHLIST_ABI, alchemyProvider);
      console.log('📡 Using Alchemy provider for verification');
    } else {
      contract = getWatchlistContractReadOnly();
      console.log('📡 Using browser provider for verification');
    }
    
    if (!contract) {
      console.error('❌ Contract not available for verification');
      return null;
    }

    console.log('📝 Calling verifyWatch on contract...');
    const result = await contract.verifyWatch(userAddress, movieId);
    console.log('📊 Result:', { watched: result[0], timestamp: Number(result[1]), contentType: result[2] });
    
    return {
      watched: result[0],
      timestamp: Number(result[1]),
      contentType: result[2],
    };
  } catch (error) {
    console.error('❌ Error verifying watch:', error);
    return null;
  }
};

/**
 * Get user's total watch count
 */
export const getUserWatchCount = async (userAddress: string): Promise<number> => {
  try {
    const contract = getWatchlistContractReadOnly();
    if (!contract) return 0;

    const count = await contract.getUserWatchCount(userAddress);
    return Number(count);
  } catch (error) {
    console.error('Error getting watch count:', error);
    return 0;
  }
};

/**
 * Get user's complete watchlist from blockchain
 */
export const getUserWatchlistFromChain = async (
  userAddress: string
): Promise<string[]> => {
  try {
    const contract = getWatchlistContractReadOnly();
    if (!contract) return [];

    return await contract.getUserWatchlist(userAddress);
  } catch (error) {
    console.error('Error getting watchlist:', error);
    return [];
  }
};

// ============================================================
// BADGE FUNCTIONS
// ============================================================

/**
 * Get user's badge count
 */
export const getUserBadgeCount = async (userAddress: string): Promise<number> => {
  try {
    const contract = getBadgeContractReadOnly();
    if (!contract) return 0;

    const count = await contract.getUserBadgeCount(userAddress);
    return Number(count);
  } catch (error) {
    console.error('Error getting badge count:', error);
    return 0;
  }
};

/**
 * Check if user has a specific badge
 */
export const checkUserBadge = async (
  userAddress: string,
  badgeType: number
): Promise<boolean> => {
  try {
    const contract = getBadgeContractReadOnly();
    if (!contract) return false;

    return await contract.hasBadge(userAddress, badgeType);
  } catch (error) {
    console.error('Error checking badge:', error);
    return false;
  }
};

/**
 * Get all badges owned by user
 */
export const getUserBadgesFromChain = async (
  userAddress: string
): Promise<{ badgeTypes: number[]; earnedTimes: number[] } | null> => {
  try {
    const contract = getBadgeContractReadOnly();
    if (!contract) return null;

    const result = await contract.getUserBadgeDetails(userAddress);
    return {
      badgeTypes: result[0].map((b: bigint) => Number(b)),
      earnedTimes: result[1].map((t: bigint) => Number(t)),
    };
  } catch (error) {
    console.error('Error getting user badges:', error);
    return null;
  }
};

/**
 * Get badge info by type
 */
export const getBadgeInfo = async (
  badgeType: number
): Promise<{ name: string; description: string; imageURI: string; threshold: number } | null> => {
  try {
    const contract = getBadgeContractReadOnly();
    if (!contract) return null;

    const info = await contract.getBadgeInfo(badgeType);
    return {
      name: info.name,
      description: info.description,
      imageURI: info.imageURI,
      threshold: Number(info.threshold),
    };
  } catch (error) {
    console.error('Error getting badge info:', error);
    return null;
  }
};

// ============================================================
// UTILITY FUNCTIONS
// ============================================================

/**
 * Format wallet address for display (0x1234...5678)
 */
export const formatAddress = (address: string): string => {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

/**
 * Get Etherscan link for address
 */
export const getEtherscanAddressLink = (address: string): string => {
  return `https://sepolia.etherscan.io/address/${address}`;
};

/**
 * Get Etherscan link for transaction
 */
export const getEtherscanTxLink = (txHash: string): string => {
  return `https://sepolia.etherscan.io/tx/${txHash}`;
};

/**
 * Get wallet balance
 */
export const getWalletBalance = async (address: string): Promise<string> => {
  const provider = getProvider();
  if (!provider) return '0';
  
  const balance = await provider.getBalance(address);
  return ethers.formatEther(balance);
};

// ============================================================
// EVENT LISTENERS
// ============================================================

/**
 * Setup wallet event listeners
 */
export const setupWalletListeners = (callbacks: {
  onAccountsChanged?: (accounts: unknown) => void;
  onChainChanged?: (chainId: unknown) => void;
  onDisconnect?: () => void;
}) => {
  if (typeof window === 'undefined' || !window.ethereum) return;

  if (callbacks.onAccountsChanged) {
    window.ethereum.on('accountsChanged', callbacks.onAccountsChanged);
  }

  if (callbacks.onChainChanged) {
    window.ethereum.on('chainChanged', callbacks.onChainChanged);
  }

  if (callbacks.onDisconnect) {
    window.ethereum.on('disconnect', callbacks.onDisconnect);
  }
};

/**
 * Remove wallet event listeners
 */
export const removeWalletListeners = () => {
  if (typeof window === 'undefined' || !window.ethereum) return;
  
  window.ethereum.removeAllListeners('accountsChanged');
  window.ethereum.removeAllListeners('chainChanged');
  window.ethereum.removeAllListeners('disconnect');
};
