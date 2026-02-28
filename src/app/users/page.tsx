'use client';

/**
 * Users Discovery Page
 * 
 * Find and discover other users on the platform.
 * Search by wallet address, username, or display name.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { useWallet } from '@/context/WalletContext';
import { supabase, isSupabaseAvailable } from '@/lib/supabaseClient';
import { formatAddress } from '@/lib/cloudProfileService';
import ChatModal from '@/components/ChatModal';

interface UserProfile {
  id: string;
  wallet_address: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  favorite_genres: string[];
  is_verified: boolean;
  created_at: string;
  // Stats
  total_watched?: number;
  on_chain_count?: number;
  badges_earned?: number;
}

export default function UsersPage() {
  const { isConnected, address: connectedAddress } = useWallet();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [featuredUsers, setFeaturedUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Chat state
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Load featured/recent users
  const loadFeaturedUsers = useCallback(async () => {
    if (!isSupabaseAvailable() || !supabase) {
      setError('Database not available');
      setIsLoading(false);
      return;
    }

    try {
      // Get users with most on-chain activity or recently active
      const { data, error: fetchError } = await supabase
        .from('users')
        .select(`
          id,
          wallet_address,
          username,
          display_name,
          avatar_url,
          bio,
          favorite_genres,
          is_verified,
          created_at
        `)
        .or('preferences->publicProfile.eq.true,preferences.is.null')
        .order('updated_at', { ascending: false })
        .limit(20);

      if (fetchError) {
        console.error('Error fetching users:', fetchError);
        setError('Failed to load users');
        return;
      }

      // Get stats for each user
      const usersWithStats = await Promise.all(
        (data || []).map(async (user) => {
          const { data: stats } = await supabase!
            .from('user_stats')
            .select('total_watched, on_chain_count, badges_earned')
            .eq('user_id', user.id)
            .single();

          return {
            ...user,
            total_watched: stats?.total_watched || 0,
            on_chain_count: stats?.on_chain_count || 0,
            badges_earned: stats?.badges_earned || 0,
          };
        })
      );

      setFeaturedUsers(usersWithStats);
      setUsers(usersWithStats);
    } catch (err) {
      console.error('Error loading users:', err);
      setError('Failed to load users');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Search users
  const searchUsers = useCallback(async (query: string) => {
    if (!isSupabaseAvailable() || !supabase) return;
    if (!query.trim()) {
      setUsers(featuredUsers);
      return;
    }

    setIsSearching(true);
    try {
      const searchLower = query.toLowerCase();
      
      // Check if it's a wallet address search
      const isWalletSearch = query.startsWith('0x') && query.length >= 6;
      
      let queryBuilder = supabase
        .from('users')
        .select(`
          id,
          wallet_address,
          username,
          display_name,
          avatar_url,
          bio,
          favorite_genres,
          is_verified,
          created_at
        `)
        .or('preferences->publicProfile.eq.true,preferences.is.null');

      if (isWalletSearch) {
        queryBuilder = queryBuilder.ilike('wallet_address', `%${searchLower}%`);
      } else {
        // Search by username or display name
        queryBuilder = queryBuilder.or(`username.ilike.%${searchLower}%,display_name.ilike.%${searchLower}%`);
      }

      const { data, error: searchError } = await queryBuilder.limit(50);

      if (searchError) {
        console.error('Search error:', searchError);
        return;
      }

      // Get stats for search results
      const usersWithStats = await Promise.all(
        (data || []).map(async (user) => {
          const { data: stats } = await supabase!
            .from('user_stats')
            .select('total_watched, on_chain_count, badges_earned')
            .eq('user_id', user.id)
            .single();

          return {
            ...user,
            total_watched: stats?.total_watched || 0,
            on_chain_count: stats?.on_chain_count || 0,
            badges_earned: stats?.badges_earned || 0,
          };
        })
      );

      setUsers(usersWithStats);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setIsSearching(false);
    }
  }, [featuredUsers]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      searchUsers(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, searchUsers]);

  // Load on mount
  useEffect(() => {
    loadFeaturedUsers();
  }, [loadFeaturedUsers]);

  // Open chat with user
  const openChat = (user: UserProfile) => {
    if (!isConnected) {
      alert('Please connect your wallet to send messages');
      return;
    }
    setSelectedUser(user);
    setIsChatOpen(true);
  };

  // User card component
  const UserCard = ({ user }: { user: UserProfile }) => {
    const isOwnProfile = connectedAddress?.toLowerCase() === user.wallet_address.toLowerCase();
    const displayName = user.display_name || user.username || formatAddress(user.wallet_address);

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gray-800/50 rounded-xl border border-gray-700 overflow-hidden hover:border-purple-500/50 transition-all"
      >
        <div className="p-4">
          <div className="flex items-start gap-4">
            {/* Avatar */}
            <Link href={`/profile/${user.wallet_address}`}>
              <div className="w-14 h-14 rounded-full overflow-hidden bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0 cursor-pointer hover:ring-2 hover:ring-purple-500 transition-all">
                {user.avatar_url ? (
                  <Image
                    src={user.avatar_url}
                    alt="Avatar"
                    width={56}
                    height={56}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-white font-bold text-xl">
                    {displayName.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
            </Link>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <Link 
                  href={`/profile/${user.wallet_address}`}
                  className="font-semibold text-white hover:text-purple-400 transition-colors truncate"
                >
                  {displayName}
                </Link>
                {user.is_verified && (
                  <svg className="w-4 h-4 text-blue-400 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
              <p className="text-gray-500 text-sm font-mono truncate">
                {formatAddress(user.wallet_address)}
              </p>
              {user.bio && (
                <p className="text-gray-400 text-sm mt-1 line-clamp-2">{user.bio}</p>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-700">
            <div className="text-center">
              <p className="text-lg font-bold text-purple-400">{user.total_watched || 0}</p>
              <p className="text-xs text-gray-500">Watched</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-green-400">{user.on_chain_count || 0}</p>
              <p className="text-xs text-gray-500">On-Chain</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-yellow-400">{user.badges_earned || 0}</p>
              <p className="text-xs text-gray-500">Badges</p>
            </div>
            
            {/* Actions */}
            <div className="ml-auto flex gap-2">
              <Link
                href={`/profile/${user.wallet_address}`}
                className="px-3 py-1.5 text-sm bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                View
              </Link>
              {isConnected && !isOwnProfile && (
                <button
                  onClick={() => openChat(user)}
                  className="px-3 py-1.5 text-sm bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  Chat
                </button>
              )}
            </div>
          </div>

          {/* Genres */}
          {user.favorite_genres && user.favorite_genres.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-3">
              {user.favorite_genres.slice(0, 3).map((genre) => (
                <span
                  key={genre}
                  className="px-2 py-0.5 text-xs bg-purple-600/20 text-purple-300 rounded-full"
                >
                  {genre}
                </span>
              ))}
              {user.favorite_genres.length > 3 && (
                <span className="px-2 py-0.5 text-xs bg-gray-700 text-gray-400 rounded-full">
                  +{user.favorite_genres.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Link href="/" className="text-gray-400 hover:text-white flex items-center gap-2 mb-4">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Home
          </Link>
          <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-3">
            <span>👥</span> Find Users
          </h1>
          <p className="text-gray-400 mt-2">
            Discover movie enthusiasts and connect with fellow watchers
          </p>
        </motion.div>

        {/* Search Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, username, or wallet address (0x...)"
              className="w-full px-5 py-4 pl-12 bg-gray-800/50 border border-gray-700 rounded-xl 
                text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 
                focus:ring-1 focus:ring-purple-500 transition-colors text-lg"
            />
            <div className="absolute left-4 top-1/2 -translate-y-1/2">
              {isSearching ? (
                <div className="w-5 h-5 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              )}
            </div>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-700 rounded-full transition-colors"
              >
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
          
          {/* Search tips */}
          <div className="flex flex-wrap gap-2 mt-3">
            <span className="text-xs text-gray-500">Search by:</span>
            <span className="text-xs px-2 py-0.5 bg-gray-800 text-gray-400 rounded">Display Name</span>
            <span className="text-xs px-2 py-0.5 bg-gray-800 text-gray-400 rounded">Username</span>
            <span className="text-xs px-2 py-0.5 bg-gray-800 text-gray-400 rounded">Wallet Address</span>
          </div>
        </motion.div>

        {/* Error State */}
        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-8 p-4 bg-red-900/30 border border-red-500/30 rounded-xl"
          >
            <p className="text-red-400">{error}</p>
            <p className="text-gray-400 text-sm mt-1">
              Make sure you've run the database schema in Supabase.
            </p>
          </motion.div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-gray-400">Loading users...</p>
            </div>
          </div>
        ) : users.length === 0 ? (
          /* Empty State */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold mb-2">
              {searchQuery ? 'No users found' : 'No users yet'}
            </h3>
            <p className="text-gray-400 mb-6">
              {searchQuery 
                ? `No users match "${searchQuery}". Try a different search.`
                : 'Be the first to create a profile!'}
            </p>
            {!searchQuery && (
              <Link
                href="/profile"
                className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 
                  text-white font-medium rounded-xl transition-colors"
              >
                Create Your Profile
              </Link>
            )}
          </motion.div>
        ) : (
          /* Users Grid */
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="mb-4 flex items-center justify-between"
            >
              <p className="text-gray-400">
                {searchQuery ? (
                  <>Found <span className="text-white font-medium">{users.length}</span> user{users.length !== 1 ? 's' : ''}</>
                ) : (
                  <>Showing <span className="text-white font-medium">{users.length}</span> recent user{users.length !== 1 ? 's' : ''}</>
                )}
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <AnimatePresence mode="popLayout">
                {users.map((user, index) => (
                  <motion.div
                    key={user.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <UserCard user={user} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </>
        )}
      </div>

      {/* Chat Modal */}
      {selectedUser && connectedAddress && (
        <ChatModal
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          currentUserAddress={connectedAddress}
          otherUserAddress={selectedUser.wallet_address}
          otherUserName={selectedUser.display_name || selectedUser.username || undefined}
          otherUserAvatar={selectedUser.avatar_url || undefined}
        />
      )}
    </div>
  );
}
