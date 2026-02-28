'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useWallet } from '@/context/WalletContext';
import ChatModal from '@/components/ChatModal';
import { 
  ArrowLeft, Copy, Check, MessageCircle, Film, Trophy, Award, 
  Calendar, ExternalLink, Share2, User, ChevronDown
} from 'lucide-react';
import { 
  getPublicProfile, 
  getPublicStats, 
  CloudProfile, 
  CloudProfileStats,
  formatAddress,
} from '@/lib/cloudProfileService';
import { getUserWatchCount, getUserBadgeCount } from '@/lib/web3Config';
import { ACHIEVEMENTS, BadgeType, BadgeDefinition, getAchievementProgress } from '@/utils/achievements';

// Badge Card Component
const BadgeCard = ({ badge, isEarned, progress }: { badge: BadgeDefinition; isEarned: boolean; progress: number }) => {
  const progressPercent = Math.min((progress / badge.threshold) * 100, 100);
  
  return (
    <div className={`p-4 rounded-xl border transition-all ${
      isEarned 
        ? 'bg-amber-500/10 border-amber-500/30' 
        : 'bg-theme-secondary/5 border-theme/50'
    }`}>
      <div className="flex items-center gap-3">
        <span className={`text-2xl ${!isEarned && 'grayscale opacity-50'}`}>
          {isEarned ? '🏆' : '🔒'}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`font-medium text-sm ${isEarned ? 'text-theme-primary' : 'text-theme-muted'}`}>
              {badge.name}
            </span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
              badge.rarity === 'legendary' ? 'bg-amber-500/20 text-amber-400' :
              badge.rarity === 'epic' ? 'bg-purple-500/20 text-purple-400' :
              badge.rarity === 'rare' ? 'bg-blue-500/20 text-blue-400' :
              badge.rarity === 'uncommon' ? 'bg-emerald-500/20 text-emerald-400' :
              'bg-theme-secondary/20 text-theme-muted'
            }`}>
              {badge.rarity}
            </span>
          </div>
          {!isEarned && (
            <div className="mt-2">
              <div className="h-1 bg-theme-secondary/20 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-amber-500/50 rounded-full transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-[10px] text-theme-muted mt-1">{progress}/{badge.threshold}</p>
            </div>
          )}
        </div>
        {isEarned && <Check className="w-4 h-4 text-emerald-400" />}
      </div>
    </div>
  );
};

export default function PublicProfilePage() {
  const params = useParams();
  const profileAddress = params.address as string;
  const { isConnected, address: connectedAddress } = useWallet();
  
  const [profile, setProfile] = useState<CloudProfile | null>(null);
  const [stats, setStats] = useState<CloudProfileStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showAllBadges, setShowAllBadges] = useState(false);
  
  const [onChainWatchCount, setOnChainWatchCount] = useState(0);
  const [badgeCount, setBadgeCount] = useState(0);
  const [earnedBadges, setEarnedBadges] = useState<BadgeType[]>([]);
  const [achievementStats, setAchievementStats] = useState({
    totalWatched: 0, moviesWatched: 0, tvWatched: 0, genreCount: 0, friendCount: 0
  });
  
  const [isChatOpen, setIsChatOpen] = useState(false);

  const fetchProfile = useCallback(async () => {
    if (!profileAddress) return;
    setIsLoading(true);
    setNotFound(false);
    
    try {
      setIsOwnProfile(connectedAddress?.toLowerCase() === profileAddress.toLowerCase());
      
      const cloudProfile = await getPublicProfile(profileAddress);
      const cloudStats = await getPublicStats(profileAddress);
      
      if (cloudProfile) {
        setProfile(cloudProfile);
        setStats(cloudStats);
      }

      let watchCount = 0;
      let badges = 0;
      
      try {
        watchCount = await getUserWatchCount(profileAddress);
        setOnChainWatchCount(watchCount);
        badges = await getUserBadgeCount(profileAddress);
        setBadgeCount(badges);
        
        const totalWatched = cloudStats?.total_watched || watchCount;
        const statsForAchievements = {
          totalWatched,
          moviesWatched: cloudStats?.movies_watched || Math.floor(totalWatched * 0.6),
          tvWatched: cloudStats?.series_watched || Math.floor(totalWatched * 0.4),
          genreCount: 0,
          friendCount: 0,
        };
        
        setAchievementStats(statsForAchievements);
        
        const eligible = ACHIEVEMENTS.filter((badge) => {
          const progress = getAchievementProgress(badge, statsForAchievements);
          return progress >= 100;
        }).map((badge) => badge.type);
        
        setEarnedBadges(eligible);
      } catch (error) {
        console.error('Error loading on-chain stats:', error);
      }
      
      if (!cloudProfile && watchCount === 0 && badges === 0) {
        setNotFound(true);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      setNotFound(true);
    } finally {
      setIsLoading(false);
    }
  }, [profileAddress, connectedAddress]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const copyAddress = () => {
    navigator.clipboard.writeText(profileAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareProfile = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-theme-primary flex items-center justify-center">
        <div className="w-10 h-10 border-3 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-theme-primary flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-sm"
        >
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-theme-secondary/10 flex items-center justify-center">
            <User className="w-10 h-10 text-theme-muted" />
          </div>
          <h1 className="text-2xl font-bold text-theme-primary mb-2">Profile Not Found</h1>
          <p className="text-theme-secondary mb-4">This wallet has no activity yet.</p>
          <p className="text-xs font-mono text-theme-muted mb-6 bg-theme-secondary/10 px-3 py-2 rounded-lg">
            {formatAddress(profileAddress)}
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-full font-semibold"
          >
            Go Home
          </Link>
        </motion.div>
      </div>
    );
  }

  const displayName = profile?.display_name || formatAddress(profileAddress);
  const earnedBadgesList = ACHIEVEMENTS.filter(a => earnedBadges.includes(a.type));
  const lockedBadges = ACHIEVEMENTS.filter(a => !earnedBadges.includes(a.type));

  return (
    <div className="min-h-screen bg-theme-primary">
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-20 right-1/4 w-[500px] h-[500px] bg-amber-500/[0.03] rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-1/4 w-[400px] h-[400px] bg-orange-500/[0.03] rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-2xl mx-auto px-4 py-8">
        {/* Back Button */}
        <Link 
          href="/" 
          className="inline-flex items-center gap-2 text-theme-secondary hover:text-theme-primary transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">Back</span>
        </Link>

        {/* Profile Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          {/* Avatar */}
          <div className="relative inline-block mb-4">
            <div className="w-24 h-24 rounded-full overflow-hidden ring-4 ring-theme-primary shadow-2xl">
              {profile?.avatar_url ? (
                <Image src={profile.avatar_url} alt="Avatar" fill className="object-cover" />
              ) : (
                <div 
                  className="w-full h-full flex items-center justify-center text-3xl font-bold text-white"
                  style={{
                    background: `linear-gradient(135deg, hsl(${parseInt(profileAddress.slice(2, 8), 16) % 360}, 60%, 45%), hsl(${(parseInt(profileAddress.slice(2, 8), 16) + 40) % 360}, 60%, 35%))`,
                  }}
                >
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
          </div>

          {/* Name */}
          <h1 className="text-2xl font-bold text-theme-primary mb-1">{displayName}</h1>
          
          {/* Wallet */}
          <button
            onClick={copyAddress}
            className="inline-flex items-center gap-1.5 text-theme-muted text-xs font-mono hover:text-theme-secondary transition-colors"
          >
            {formatAddress(profileAddress)}
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          </button>

          {/* Bio */}
          {profile?.bio && (
            <p className="text-theme-secondary text-sm mt-3 max-w-md mx-auto">{profile.bio}</p>
          )}

          {/* Genres */}
          {profile?.favorite_genres && profile.favorite_genres.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              {profile.favorite_genres.map((genre: string) => (
                <span key={genre} className="px-3 py-1 bg-amber-500/10 text-amber-500 text-xs rounded-full border border-amber-500/20">
                  {genre}
                </span>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-center gap-3 mt-5">
            {isOwnProfile ? (
              <Link
                href="/profile"
                className="px-5 py-2.5 rounded-full border border-theme text-theme-primary hover:border-amber-500/50 transition-colors text-sm font-medium"
              >
                Edit Profile
              </Link>
            ) : isConnected && connectedAddress && (
              <button
                onClick={() => setIsChatOpen(true)}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white font-medium flex items-center gap-2 text-sm hover:shadow-lg hover:shadow-amber-500/25 transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                Message
              </button>
            )}
            <button
              onClick={shareProfile}
              className="px-5 py-2.5 rounded-full border border-theme text-theme-primary hover:border-amber-500/50 transition-colors text-sm font-medium flex items-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              Share
            </button>
          </div>

          {/* Social Links */}
          {profile?.social_links && Object.values(profile.social_links).some(v => v) && (
            <div className="flex justify-center gap-2 mt-4">
              {profile.social_links.twitter && (
                <a href={`https://twitter.com/${profile.social_links.twitter}`} target="_blank" rel="noopener noreferrer"
                  className="p-2 rounded-lg bg-theme-secondary/5 border border-theme/50 hover:border-amber-500/30 transition-colors">
                  <svg className="w-4 h-4 text-theme-secondary" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
              )}
              {profile.social_links.discord && (
                <div className="p-2 rounded-lg bg-theme-secondary/5 border border-theme/50" title={profile.social_links.discord}>
                  <svg className="w-4 h-4 text-theme-secondary" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.04.001-.088-.041-.104a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.373-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.009c.121.099.247.198.373.292a.077.077 0 0 1-.006.127c-.598.349-1.22.645-1.873.891a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z" />
                  </svg>
                </div>
              )}
            </div>
          )}
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-4 gap-3 mb-8"
        >
          {[
            { icon: Film, value: onChainWatchCount, label: 'On-Chain', color: 'text-amber-500' },
            { icon: Trophy, value: earnedBadges.length, label: 'Badges', color: 'text-orange-500' },
            { icon: Award, value: badgeCount, label: 'NFTs', color: 'text-yellow-500' },
            { icon: Calendar, value: profile?.created_at ? new Date(profile.created_at).getFullYear() : '2025', label: 'Joined', color: 'text-emerald-500' }
          ].map(({ icon: Icon, value, label, color }) => (
            <div key={label} className="bg-theme-card/50 backdrop-blur-sm rounded-2xl p-4 text-center border border-theme/50">
              <Icon className={`w-5 h-5 mx-auto mb-2 ${color}`} />
              <p className="text-xl font-bold text-theme-primary">{value}</p>
              <p className="text-[10px] text-theme-muted">{label}</p>
            </div>
          ))}
        </motion.div>

        {/* Achievements */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-theme-primary flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              Achievements
            </h2>
            <span className="text-xs text-theme-muted">{earnedBadges.length}/{ACHIEVEMENTS.length}</span>
          </div>

          {/* Progress Bar */}
          <div className="mb-4 p-3 bg-theme-card/50 backdrop-blur-sm rounded-xl border border-theme/50">
            <div className="flex justify-between text-xs text-theme-muted mb-2">
              <span>Progress</span>
              <span>{earnedBadges.length} / {ACHIEVEMENTS.length}</span>
            </div>
            <div className="h-2 bg-theme-secondary/20 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(earnedBadges.length / ACHIEVEMENTS.length) * 100}%` }}
                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full"
              />
            </div>
          </div>

          {/* Earned Badges */}
          {earnedBadgesList.length > 0 && (
            <div className="space-y-2 mb-4">
              <h3 className="text-sm font-medium text-emerald-400 flex items-center gap-2">
                <Check className="w-4 h-4" /> Earned ({earnedBadgesList.length})
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {earnedBadgesList.map((badge) => (
                  <BadgeCard key={badge.type} badge={badge} isEarned={true} progress={badge.threshold} />
                ))}
              </div>
            </div>
          )}

          {/* Locked Badges */}
          {lockedBadges.length > 0 && (
            <div className="border border-theme/50 rounded-xl overflow-hidden">
              <button
                onClick={() => setShowAllBadges(!showAllBadges)}
                className="w-full p-3 bg-theme-card/30 hover:bg-theme-card/50 transition-colors flex items-center justify-between"
              >
                <span className="text-sm text-theme-muted flex items-center gap-2">
                  🔒 Locked ({lockedBadges.length})
                </span>
                <ChevronDown className={`w-4 h-4 text-theme-muted transition-transform ${showAllBadges ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {showAllBadges && (
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: 'auto' }}
                    exit={{ height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="p-3 grid grid-cols-1 gap-2">
                      {lockedBadges.map((badge) => (
                        <BadgeCard 
                          key={badge.type} 
                          badge={badge} 
                          isEarned={false} 
                          progress={getAchievementProgress(badge, achievementStats)} 
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </motion.div>

        {/* On-Chain Verification */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="p-4 bg-theme-card/50 backdrop-blur-sm rounded-2xl border border-theme/50"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
              <Check className="w-5 h-5 text-emerald-500" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-theme-primary text-sm">Verified On-Chain</p>
              <p className="text-xs text-theme-muted">
                {onChainWatchCount} watch{onChainWatchCount !== 1 ? 'es' : ''} recorded on Sepolia
              </p>
            </div>
            <a 
              href={`https://sepolia.etherscan.io/address/${profileAddress}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg hover:bg-theme-secondary/10 transition-colors"
            >
              <ExternalLink className="w-4 h-4 text-theme-muted" />
            </a>
          </div>
        </motion.div>
      </div>

      {/* Chat Modal */}
      {connectedAddress && (
        <ChatModal
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          currentUserAddress={connectedAddress}
          otherUserAddress={profileAddress}
          otherUserName={profile?.display_name || undefined}
          otherUserAvatar={profile?.avatar_url || undefined}
        />
      )}
    </div>
  );
}
