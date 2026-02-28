'use client';

import { useState, useEffect, useRef, ChangeEvent, useCallback } from 'react';
import { useWallet } from '@/context/WalletContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Camera, Edit3, Save, X, Trophy, Download,
  Film, Tv, Star, Clock, Coffee, Sparkles, Share2, Check,
  ChevronRight, Award
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { supabase, isSupabaseAvailable } from '@/lib/supabaseClient';
import { uploadAvatar, getPublicProfile } from '@/lib/cloudProfileService';
import { getUserWatchCount, getUserBadgeCount } from '@/lib/web3Config';
import { getLocalWatchlistStats } from '@/lib/localWatchlist';

// Toast Component
function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error' | 'info'; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className={`fixed bottom-6 right-6 px-5 py-3 rounded-2xl shadow-2xl z-50 backdrop-blur-xl ${
        type === 'success' ? 'bg-emerald-500/90' :
        type === 'error' ? 'bg-red-500/90' : 'bg-amber-500/90'
      } text-white font-medium`}
    >
      {message}
    </motion.div>
  );
}

interface Profile {
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  favoriteGenres: string[];
}

interface Stats {
  movies: number;
  series: number;
  hours: number;
  rating: number;
  onChain: number;
  badges: number;
  watchlist: number;
}

const GENRES = ['Action', 'Comedy', 'Drama', 'Horror', 'Sci-Fi', 'Romance', 'Thriller', 'Animation', 'Documentary', 'Fantasy'];

export default function ProfilePage() {
  const { address, isConnected } = useWallet();
  const [profile, setProfile] = useState<Profile>({ displayName: '', bio: '', avatarUrl: null, favoriteGenres: [] });
  const [stats, setStats] = useState<Stats>({ movies: 0, series: 0, hours: 0, rating: 0, onChain: 0, badges: 0, watchlist: 0 });
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Profile>(profile);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info') => {
    setToast({ message, type });
  }, []);

  // Generate avatar color from address
  const getAvatarGradient = (addr: string) => {
    const hue1 = parseInt(addr.slice(2, 8), 16) % 360;
    const hue2 = (hue1 + 40) % 360;
    return `linear-gradient(135deg, hsl(${hue1}, 60%, 45%), hsl(${hue2}, 60%, 35%))`;
  };

  useEffect(() => {
    const loadData = async () => {
      if (!address) return;
      
      // Load profile from localStorage first
      const saved = localStorage.getItem(`profile_${address}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        setProfile(parsed);
        setEditForm(parsed);
      }
      
      // Try to load from cloud
      try {
        const cloudProfile = await getPublicProfile(address);
        if (cloudProfile) {
          const merged = {
            displayName: cloudProfile.display_name || '',
            bio: cloudProfile.bio || '',
            avatarUrl: cloudProfile.avatar_url,
            favoriteGenres: cloudProfile.favorite_genres || []
          };
          setProfile(merged);
          setEditForm(merged);
        }
      } catch (e) {
        console.log('No cloud profile found');
      }
      
      // Load local stats from watchproof_watchlist
      const localStats = getLocalWatchlistStats();
      const watchlistData = JSON.parse(localStorage.getItem('watchproof_watchlist') || '[]');
      const ratings = watchlistData.map((i: any) => i.rating || 0).filter((r: number) => r > 0);
      const avgRating = ratings.length ? ratings.reduce((a: number, b: number) => a + b, 0) / ratings.length : 0;
      const completedItems = watchlistData.filter((i: any) => i.status === 'completed');
      const hours = Math.round((localStats.movies * 120 + localStats.series * 450) / 60);
      
      // Load blockchain stats
      let onChain = 0;
      let badges = 0;
      try {
        onChain = await getUserWatchCount(address);
        badges = await getUserBadgeCount(address);
      } catch (e) {
        console.log('Could not fetch on-chain stats');
      }
      
      setStats({ 
        movies: localStats.movies, 
        series: localStats.series, 
        hours, 
        rating: avgRating,
        onChain,
        badges,
        watchlist: localStats.total
      });
      setIsLoading(false);
    };
    
    loadData();
  }, [address]);

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !address) return;
    
    if (file.size > 2 * 1024 * 1024) {
      showToast('Image must be under 2MB', 'error');
      return;
    }
    
    try {
      const url = await uploadAvatar(address, file);
      setEditForm(prev => ({ ...prev, avatarUrl: url }));
      showToast('Avatar uploaded!', 'success');
    } catch {
      showToast('Upload failed', 'error');
    }
  };

  const handleSave = () => {
    setProfile(editForm);
    localStorage.setItem(`profile_${address}`, JSON.stringify(editForm));
    setIsEditing(false);
    showToast('Profile saved!', 'success');
  };

  const copyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/profile/${address}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    showToast('Link copied!', 'success');
  };

  const exportData = () => {
    const data = {
      profile,
      watchedMovies: JSON.parse(localStorage.getItem('watchedMovies') || '[]'),
      watchedSeries: JSON.parse(localStorage.getItem('watchedSeries') || '[]'),
      exportDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cinelog-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    showToast('Data exported!', 'success');
  };

  // Not connected
  if (!isConnected) {
    return (
      <div className="min-h-screen bg-theme-primary flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center">
            <Coffee className="w-10 h-10 text-amber-500" />
          </div>
          <h1 className="text-2xl font-bold text-theme-primary mb-3">Connect to Continue</h1>
          <p className="text-theme-secondary mb-6 max-w-xs mx-auto">
            Your profile and watch history await
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-full font-semibold hover:shadow-lg hover:shadow-amber-500/25 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            Get Started
          </Link>
        </motion.div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-theme-primary flex items-center justify-center">
        <div className="w-10 h-10 border-3 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-theme-primary">
      {/* Subtle background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-20 right-1/4 w-[500px] h-[500px] bg-amber-500/[0.03] rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-1/4 w-[400px] h-[400px] bg-orange-500/[0.03] rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-2xl mx-auto px-4 py-12">
        {/* Profile Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          {/* Avatar */}
          <div className="relative inline-block mb-5">
            <div className="w-28 h-28 rounded-full overflow-hidden ring-4 ring-theme-primary shadow-2xl relative">
              {(isEditing ? editForm.avatarUrl : profile.avatarUrl) ? (
                <Image
                  src={(isEditing ? editForm.avatarUrl : profile.avatarUrl)!}
                  alt="Avatar"
                  fill
                  className="object-cover rounded-full"
                />
              ) : (
                <div 
                  className="w-full h-full flex items-center justify-center text-white font-bold text-3xl"
                  style={{ background: getAvatarGradient(address || '0x0000') }}
                >
                  {(profile.displayName || 'C')[0].toUpperCase()}
                </div>
              )}
            </div>
            {isEditing && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 w-9 h-9 bg-amber-500 rounded-full flex items-center justify-center shadow-lg hover:bg-amber-400 transition-colors"
              >
                <Camera className="w-4 h-4 text-white" />
              </button>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
          </div>

          {/* Name & Bio */}
          {isEditing ? (
            <div className="space-y-3 max-w-sm mx-auto">
              <input
                value={editForm.displayName}
                onChange={(e) => setEditForm(p => ({ ...p, displayName: e.target.value }))}
                placeholder="Your name"
                className="w-full text-center text-2xl font-bold bg-transparent border-b-2 border-amber-500/30 focus:border-amber-500 outline-none text-theme-primary pb-2"
              />
              <textarea
                value={editForm.bio}
                onChange={(e) => setEditForm(p => ({ ...p, bio: e.target.value }))}
                placeholder="A short bio..."
                rows={2}
                className="w-full text-center text-theme-secondary bg-transparent resize-none outline-none"
              />
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-theme-primary mb-1">
                {profile.displayName || 'Cinephile'}
              </h1>
              <p className="text-theme-secondary text-sm max-w-xs mx-auto">
                {profile.bio || 'Movie enthusiast exploring the world of cinema'}
              </p>
            </>
          )}

          {/* Wallet */}
          <p className="text-theme-muted text-xs font-mono mt-3">
            {address?.slice(0, 6)}...{address?.slice(-4)}
          </p>

          {/* Action Buttons */}
          <div className="flex items-center justify-center gap-3 mt-5">
            {isEditing ? (
              <>
                <button
                  onClick={() => { setEditForm(profile); setIsEditing(false); }}
                  className="px-5 py-2.5 rounded-full border border-theme text-theme-secondary hover:bg-theme-secondary/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white font-medium flex items-center gap-2 hover:shadow-lg hover:shadow-amber-500/25 transition-all"
                >
                  <Save className="w-4 h-4" />
                  Save
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-5 py-2.5 rounded-full border border-theme text-theme-primary hover:border-amber-500/50 transition-colors flex items-center gap-2"
                >
                  <Edit3 className="w-4 h-4" />
                  Edit
                </button>
                <button
                  onClick={copyLink}
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white font-medium flex items-center gap-2 hover:shadow-lg hover:shadow-amber-500/25 transition-all"
                >
                  {copiedLink ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                  {copiedLink ? 'Copied!' : 'Share'}
                </button>
              </>
            )}
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-3 gap-3 mb-8"
        >
          {[
            { icon: Film, value: stats.movies, label: 'Movies' },
            { icon: Tv, value: stats.series, label: 'Series' },
            { icon: Clock, value: `${stats.hours}h`, label: 'Watched' },
            { icon: Sparkles, value: stats.onChain, label: 'On-Chain' },
            { icon: Award, value: stats.badges, label: 'Badges' },
            { icon: Star, value: stats.rating.toFixed(1), label: 'Rating' }
          ].map(({ icon: Icon, value, label }) => (
            <div key={label} className="bg-theme-card/50 backdrop-blur-sm rounded-2xl p-4 text-center border border-theme/50">
              <Icon className="w-5 h-5 mx-auto mb-2 text-amber-500" />
              <p className="text-xl font-bold text-theme-primary">{value}</p>
              <p className="text-xs text-theme-muted">{label}</p>
            </div>
          ))}
        </motion.div>

        {/* Favorite Genres - Only in edit mode or if has genres */}
        <AnimatePresence>
          {(isEditing || profile.favoriteGenres.length > 0) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-8"
            >
              <h3 className="text-sm font-medium text-theme-secondary mb-3">
                {isEditing ? 'Pick your favorites' : 'Favorite Genres'}
              </h3>
              <div className="flex flex-wrap gap-2">
                {(isEditing ? GENRES : profile.favoriteGenres).map(genre => {
                  const isSelected = editForm.favoriteGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      onClick={() => isEditing && setEditForm(p => ({
                        ...p,
                        favoriteGenres: isSelected
                          ? p.favoriteGenres.filter(g => g !== genre)
                          : [...p.favoriteGenres, genre]
                      }))}
                      disabled={!isEditing}
                      className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                        isSelected || !isEditing
                          ? 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                          : 'bg-theme-secondary/5 text-theme-secondary border border-transparent hover:border-amber-500/30'
                      }`}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick Links */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-2"
        >
          <Link
            href="/watchlist"
            className="flex items-center justify-between p-4 bg-theme-card/50 backdrop-blur-sm rounded-2xl border border-theme/50 hover:border-amber-500/30 transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <Film className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <p className="font-medium text-theme-primary">My Watchlist</p>
                <p className="text-xs text-theme-muted">{stats.watchlist} items</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-theme-muted group-hover:text-amber-500 transition-colors" />
          </Link>

          <Link
            href="/badges"
            className="flex items-center justify-between p-4 bg-theme-card/50 backdrop-blur-sm rounded-2xl border border-theme/50 hover:border-amber-500/30 transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center">
                <Trophy className="w-5 h-5 text-orange-500" />
              </div>
              <div>
                <p className="font-medium text-theme-primary">Achievements</p>
                <p className="text-xs text-theme-muted">View your badges</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-theme-muted group-hover:text-amber-500 transition-colors" />
          </Link>

          <button
            onClick={exportData}
            className="w-full flex items-center justify-between p-4 bg-theme-card/50 backdrop-blur-sm rounded-2xl border border-theme/50 hover:border-amber-500/30 transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <Download className="w-5 h-5 text-emerald-500" />
              </div>
              <div className="text-left">
                <p className="font-medium text-theme-primary">Export Data</p>
                <p className="text-xs text-theme-muted">Download your history</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-theme-muted group-hover:text-amber-500 transition-colors" />
          </button>
        </motion.div>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      </AnimatePresence>
    </div>
  );
}
