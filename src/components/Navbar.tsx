'use client';

/**
 * Navbar Component
 * 
 * Main navigation bar with logo, navigation links, theme toggle, and wallet connection.
 */

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, Search, Users, Archive, Award, Shield, Sun, Moon, MessageCircle } from 'lucide-react';
import WalletConnect from './WalletConnect';
import { ExpandableTabs } from './ui/expandable-tabs';
import { useWallet } from '@/context/WalletContext';
import { useTheme } from '@/context/ThemeContext';
import { getProfile, getDisplayName, UserProfile } from '@/lib/profileService';
import { getUnreadCount, subscribeToUserMessages, isSupabaseAvailable } from '@/lib/messagingService';

// SVG Icons for mobile navigation
const HomeIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
  </svg>
);

const SearchIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const WatchlistIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
  </svg>
);

const BadgeIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
  </svg>
);

const VerifyIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
  </svg>
);

const SunIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
);

const MoonIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
  </svg>
);

const UsersIconSVG = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
);

// Mobile nav links using SVG icons
const navLinks = [
  { href: '/', label: 'Home', icon: HomeIcon },
  { href: '/search', label: 'Search', icon: SearchIcon },
  { href: '/users', label: 'Users', icon: UsersIconSVG },
  { href: '/watchlist', label: 'Watchlist', icon: WatchlistIcon },
  { href: '/badges', label: 'Badges', icon: BadgeIcon },
  { href: '/verify', label: 'Verify', icon: VerifyIcon },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isConnected, user, formattedAddress, disconnect } = useWallet();
  const { theme, toggleTheme, isDark } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  
  // Expandable tabs configuration
  const tabs = useMemo(() => [
    { title: 'Home', icon: Home, href: '/' },
    { title: 'Search', icon: Search, href: '/search' },
    { type: 'separator' as const },
    { title: 'Users', icon: Users, href: '/users' },
    { title: 'Watchlist', icon: Archive, href: '/watchlist' },
    { type: 'separator' as const },
    { title: 'Badges', icon: Award, href: '/badges' },
    { title: 'Verify', icon: Shield, href: '/verify' },
  ], []);
  
  // Handle tab click for navigation
  const handleTabClick = (href: string) => {
    router.push(href);
  };
  
  // Load profile when wallet is connected
  useEffect(() => {
    if (isConnected && user?.wallet_address) {
      const userProfile = getProfile(user.wallet_address);
      setProfile(userProfile);
    } else {
      setProfile(null);
    }
  }, [isConnected, user?.wallet_address]);
  
  // Load and subscribe to unread message count
  useEffect(() => {
    if (!isConnected || !user?.wallet_address || !isSupabaseAvailable()) {
      setUnreadCount(0);
      return;
    }
    
    // Initial load
    getUnreadCount(user.wallet_address).then(setUnreadCount);
    
    // Subscribe to new messages
    const unsubscribe = subscribeToUserMessages(user.wallet_address, () => {
      getUnreadCount(user.wallet_address).then(setUnreadCount);
    });
    
    return () => {
      unsubscribe();
    };
  }, [isConnected, user?.wallet_address]);

  // Get display name from profile or fallback
  const displayName = profile ? getDisplayName(profile, user?.wallet_address) : (user?.username || formattedAddress);
  
  // Get avatar initial
  const avatarInitial = (profile?.displayName || user?.username || user?.wallet_address || '?')[0].toUpperCase();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-theme-nav backdrop-blur-sm border-b border-theme">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <motion.div
              whileHover={{ scale: 1.1 }}
              transition={{ duration: 0.3 }}
              className="text-[var(--accent-primary)]"
            >
              <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M18.5 8h.5a3 3 0 010 6h-.5M18.5 8H6v10a4 4 0 004 4h4.5a4 4 0 004-4V8zM6 4h12" />
              </svg>
            </motion.div>
            <span className="text-xl font-bold gradient-text hidden sm:inline">
              WatchProof
            </span>
          </Link>

          {/* Desktop Navigation - Expandable Tabs */}
          <div className="hidden md:flex items-center">
            <ExpandableTabs 
              tabs={tabs}
              onTabClick={handleTabClick}
              activeColor="text-[var(--accent-primary)]"
              className="border-[var(--border-color)] bg-[var(--background-secondary)]/50"
            />
          </div>

          {/* Right Side - Theme Toggle, Profile & Wallet */}
          <div className="flex items-center gap-3">
            {/* Messages Icon (only when connected) */}
            {isConnected && user && (
              <Link
                href="/inbox"
                className="relative p-2 rounded-lg bg-[var(--background-tertiary)] hover:bg-[var(--accent-primary)]/20 transition-colors"
                title="Messages"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" 
                  />
                </svg>
                {/* Unread badge */}
                {unreadCount > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs 
                      font-bold rounded-full flex items-center justify-center"
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </motion.span>
                )}
              </Link>
            )}
            
            {/* Theme Toggle */}
            <motion.button
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-[var(--background-tertiary)] hover:bg-[var(--accent-primary)]/20 transition-colors"
              whileTap={{ scale: 0.95 }}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <motion.div
                initial={false}
                animate={{ rotate: isDark ? 0 : 180 }}
                transition={{ duration: 0.3 }}
                className="text-[var(--accent-primary)]"
              >
                {isDark ? <MoonIcon /> : <SunIcon />}
              </motion.div>
            </motion.button>

            {isConnected && user && (
              <Link
                href="/profile"
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg 
                  bg-[var(--background-tertiary)] hover:bg-[var(--accent-primary)]/20 transition-colors"
              >
                {profile?.avatar ? (
                  <Image
                    src={profile.avatar}
                    alt="Avatar"
                    width={24}
                    height={24}
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <div 
                    className="w-6 h-6 rounded-full flex items-center justify-center text-xs text-white"
                    style={{
                      background: `linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))`,
                    }}
                  >
                    {avatarInitial}
                  </div>
                )}
                <span className="text-sm text-[var(--text-secondary)] max-w-[100px] truncate">
                  {displayName}
                </span>
              </Link>
            )}
            
            <WalletConnect showBalance />

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-theme-tertiary transition-colors"
            >
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {mobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-theme bg-theme-secondary"
          >
            <div className="px-4 py-2 space-y-1">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                const IconComponent = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors
                      ${isActive 
                        ? 'bg-[var(--accent-primary)]/20 text-[var(--accent-primary)]' 
                        : 'text-[var(--text-secondary)] hover:bg-[var(--background-tertiary)] hover:text-[var(--text-primary)]'
                      }`}
                  >
                    <IconComponent />
                    <span className="font-medium">{link.label}</span>
                  </Link>
                );
              })}

              {/* Mobile Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="flex items-center gap-3 px-4 py-3 rounded-lg transition-colors w-full
                  text-[var(--text-secondary)] hover:bg-[var(--background-tertiary)] hover:text-[var(--text-primary)]"
              >
                {isDark ? <MoonIcon /> : <SunIcon />}
                <span className="font-medium">{isDark ? 'Dark Mode' : 'Light Mode'}</span>
              </button>

              {isConnected && user && (
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg text-[var(--text-secondary)] 
                    hover:bg-[var(--background-tertiary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  {profile?.avatar ? (
                    <Image
                      src={profile.avatar}
                      alt="Avatar"
                      width={32}
                      height={32}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div 
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white"
                      style={{
                        background: `linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))`,
                      }}
                    >
                      {avatarInitial}
                    </div>
                  )}
                  <span className="font-medium">{displayName}</span>
                </Link>
              )}

              {/* Logout Button for Mobile */}
              {isConnected && (
                <button
                  onClick={() => {
                    disconnect();
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg w-full
                    text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  <span className="font-medium">Disconnect Wallet</span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
