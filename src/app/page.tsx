'use client';

/**
 * Home Page - Coffee Theme
 * 
 * Clean, elegant landing page with warm coffee tones.
 * Features trending content, quick actions, and stats.
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { MovieCard, MovieCardSkeleton, SearchBar } from '@/components';
import { useWallet } from '@/context/WalletContext';
import { getTrending, getPopularMovies, SearchResult, TMDBMovie } from '@/lib/tmdbApi';

// Coffee cup icon for branding
const CoffeeIcon = () => (
  <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M18.5 8h.5a3 3 0 010 6h-.5M18.5 8H6v10a4 4 0 004 4h4.5a4 4 0 004-4V8zM6 4h12" />
  </svg>
);

// Feature icons
const FilmIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
  </svg>
);

const ChainIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
  </svg>
);

const BadgeIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
  </svg>
);

const UsersIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
);

const ArrowRightIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
  </svg>
);

const TrendingIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
  </svg>
);

const PlayIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

// Animation variants
const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

const stagger = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

export default function HomePage() {
  const { isConnected } = useWallet();
  const [trending, setTrending] = useState<SearchResult[]>([]);
  const [popular, setPopular] = useState<TMDBMovie[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [featuredMovie, setFeaturedMovie] = useState<SearchResult | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      const [trendingData, popularData] = await Promise.all([
        getTrending('week'),
        getPopularMovies(),
      ]);
      setTrending(trendingData.slice(0, 8));
      setPopular(popularData.slice(0, 8));
      // Set featured movie from trending
      if (trendingData.length > 0) {
        setFeaturedMovie(trendingData[0]);
      }
      setIsLoading(false);
    };

    fetchData();
  }, []);

  const features = [
    {
      icon: <FilmIcon />,
      title: 'Track Everything',
      description: 'Movies, series, documentaries. Keep your watching history organized.',
    },
    {
      icon: <ChainIcon />,
      title: 'Blockchain Verified',
      description: 'Your watches are logged on Ethereum. Immutable proof of viewing.',
    },
    {
      icon: <BadgeIcon />,
      title: 'Earn Achievements',
      description: 'Collect NFT badges as you reach milestones. Show off your dedication.',
    },
    {
      icon: <UsersIcon />,
      title: 'Connect & Share',
      description: 'Find friends, share lists, and discover what others are watching.',
    },
  ];

  const stats = [
    { value: '10K+', label: 'Movies Tracked' },
    { value: '5K+', label: 'On-Chain Proofs' },
    { value: '2K+', label: 'NFT Badges' },
    { value: '500+', label: 'Active Users' },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative min-h-[85vh] flex items-center justify-center overflow-hidden">
        {/* Background Image with Overlay */}
        {featuredMovie?.backdrop_path && (
          <div className="absolute inset-0 z-0">
            <Image
              src={`https://image.tmdb.org/t/p/original${featuredMovie.backdrop_path}`}
              alt=""
              fill
              className="object-cover opacity-20"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[var(--background)] via-[var(--background)]/80 to-[var(--background)]" />
          </div>
        )}

        {/* Decorative Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-64 h-64 bg-[var(--accent-primary)]/5 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-80 h-80 bg-[var(--accent-secondary)]/5 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 py-20 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            {/* Logo Badge */}
            <motion.div 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--background-tertiary)] 
                border border-[var(--border-color)] mb-8"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <span className="text-[var(--accent-primary)]"><CoffeeIcon /></span>
              <span className="text-sm text-[var(--text-secondary)]">Blockchain-powered movie tracking</span>
            </motion.div>

            {/* Main Heading */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              <span className="text-[var(--text-primary)]">Your Watching Journey,</span>
              <br />
              <span className="gradient-text">Forever Verified</span>
            </h1>

            {/* Subtitle */}
            <p className="text-lg md:text-xl text-[var(--text-secondary)] max-w-2xl mx-auto mb-10">
              Track movies and series with blockchain proof. Earn NFT badges for achievements.
              Build your verified entertainment legacy.
            </p>

            {/* Search Bar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="max-w-xl mx-auto mb-10"
            >
              <SearchBar size="large" placeholder="Search for movies or TV series..." />
            </motion.div>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="flex flex-wrap justify-center gap-4"
            >
              {isConnected ? (
                <>
                  <Link
                    href="/watchlist"
                    className="group flex items-center gap-2 px-6 py-3 bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)]
                      text-white font-semibold rounded-xl transition-all shadow-cozy-lg hover:shadow-xl"
                  >
                    <PlayIcon />
                    My Watchlist
                    <span className="group-hover:translate-x-1 transition-transform"><ArrowRightIcon /></span>
                  </Link>
                  <Link
                    href="/badges"
                    className="flex items-center gap-2 px-6 py-3 bg-[var(--background-tertiary)] 
                      hover:bg-[var(--accent-primary)]/10 text-[var(--text-primary)] font-semibold 
                      rounded-xl border border-[var(--border-color)] hover:border-[var(--accent-primary)] transition-all"
                  >
                    <BadgeIcon />
                    View Badges
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/search"
                    className="group flex items-center gap-2 px-6 py-3 bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)]
                      text-white font-semibold rounded-xl transition-all shadow-cozy-lg hover:shadow-xl"
                  >
                    Start Exploring
                    <span className="group-hover:translate-x-1 transition-transform"><ArrowRightIcon /></span>
                  </Link>
                  <Link
                    href="/verify"
                    className="flex items-center gap-2 px-6 py-3 bg-[var(--background-tertiary)] 
                      hover:bg-[var(--accent-primary)]/10 text-[var(--text-primary)] font-semibold 
                      rounded-xl border border-[var(--border-color)] hover:border-[var(--accent-primary)] transition-all"
                  >
                    Verify a Watch
                  </Link>
                </>
              )}
            </motion.div>
          </motion.div>

          {/* Quick Stats */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto"
          >
            {stats.map((stat, i) => (
              <div key={stat.label} className="text-center">
                <div className="text-2xl md:text-3xl font-bold text-[var(--accent-primary)]">{stat.value}</div>
                <div className="text-sm text-[var(--text-muted)]">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-[var(--background-secondary)]">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            variants={stagger}
            className="text-center mb-16"
          >
            <motion.h2 variants={fadeInUp} className="text-3xl md:text-4xl font-bold mb-4">
              How It Works
            </motion.h2>
            <motion.p variants={fadeInUp} className="text-[var(--text-secondary)] max-w-2xl mx-auto">
              A simple yet powerful way to track, verify, and showcase your watching journey.
            </motion.p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="group p-6 rounded-2xl bg-[var(--background)] border border-[var(--border-color)]
                  hover:border-[var(--accent-primary)]/50 hover:shadow-cozy-lg transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]
                  flex items-center justify-center mb-4 group-hover:bg-[var(--accent-primary)] 
                  group-hover:text-white transition-colors"
                >
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-[var(--text-secondary)] text-sm leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Section */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
                <TrendingIcon />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Trending This Week</h2>
                <p className="text-sm text-[var(--text-muted)]">Most popular content right now</p>
              </div>
            </div>
            <Link
              href="/search?sort=trending"
              className="hidden sm:flex items-center gap-2 text-[var(--accent-primary)] hover:text-[var(--accent-secondary)] 
                font-medium transition-colors"
            >
              View All
              <ArrowRightIcon />
            </Link>
          </div>

          {!isLoading && trending.length === 0 ? (
            <div className="rounded-2xl p-8 text-center bg-[var(--background-secondary)] border border-[var(--warning)]/30">
              <div className="text-4xl mb-4">☕</div>
              <h3 className="text-xl font-semibold mb-2">TMDB API Key Required</h3>
              <p className="text-[var(--text-secondary)] mb-4 max-w-md mx-auto">
                To display movies and TV shows, configure your TMDB API key in the environment variables.
              </p>
              <a 
                href="https://www.themoviedb.org/settings/api" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[var(--accent-primary)] hover:underline"
              >
                Get API Key <ArrowRightIcon />
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6">
              {isLoading
                ? [...Array(8)].map((_, i) => <MovieCardSkeleton key={i} />)
                : trending.map((item) => (
                    <MovieCard
                      key={`${item.media_type}-${item.id}`}
                      content={item}
                      onAddToWatchlist={() => {}}
                      onMarkAsWatched={() => {}}
                    />
                  ))}
            </div>
          )}

          <Link
            href="/search?sort=trending"
            className="sm:hidden flex items-center justify-center gap-2 mt-6 py-3 text-[var(--accent-primary)] 
              font-medium border border-[var(--border-color)] rounded-xl hover:bg-[var(--background-secondary)]"
          >
            View All Trending
            <ArrowRightIcon />
          </Link>
        </div>
      </section>

      {/* Popular Movies Section */}
      <section className="py-20 px-4 bg-[var(--background-secondary)]">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
                <FilmIcon />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Popular Movies</h2>
                <p className="text-sm text-[var(--text-muted)]">Highly rated films to watch</p>
              </div>
            </div>
            <Link
              href="/search?type=movie&sort=popular"
              className="hidden sm:flex items-center gap-2 text-[var(--accent-primary)] hover:text-[var(--accent-secondary)] 
                font-medium transition-colors"
            >
              View All
              <ArrowRightIcon />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6">
            {isLoading
              ? [...Array(8)].map((_, i) => <MovieCardSkeleton key={i} />)
              : popular.map((movie) => (
                  <MovieCard
                    key={movie.id}
                    content={{ ...movie, media_type: 'movie' as const }}
                    onAddToWatchlist={() => {}}
                    onMarkAsWatched={() => {}}
                  />
                ))}
          </div>
        </div>
      </section>

      {/* Achievement Banner */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[var(--accent-tertiary)]/20 
            via-[var(--accent-primary)]/10 to-[var(--accent-secondary)]/20 border border-[var(--accent-primary)]/20 p-8 md:p-12"
          >
            {/* Decorative circles */}
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-[var(--accent-primary)]/10 rounded-full blur-2xl" />
            <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-[var(--accent-secondary)]/10 rounded-full blur-2xl" />
            
            <div className="relative flex flex-col lg:flex-row items-center gap-8">
              <div className="flex-1 text-center lg:text-left">
                <h2 className="text-2xl md:text-3xl font-bold mb-4">
                  Collect NFT Achievement Badges
                </h2>
                <p className="text-[var(--text-secondary)] mb-6 max-w-lg">
                  Every milestone you reach earns you a unique NFT badge minted on Ethereum. 
                  From &quot;First Watch&quot; to &quot;Century Club&quot; — showcase your dedication on-chain.
                </p>
                <Link
                  href="/badges"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)]
                    text-white font-semibold rounded-xl transition-all"
                >
                  Explore All Badges
                  <ArrowRightIcon />
                </Link>
              </div>
              
              {/* Badge Preview Icons */}
              <div className="flex gap-3 flex-wrap justify-center">
                {[
                  { emoji: '🎬', label: 'First Watch' },
                  { emoji: '🔥', label: 'Binge Master' },
                  { emoji: '💯', label: 'Century Club' },
                  { emoji: '⭐', label: 'Critic' },
                  { emoji: '🏆', label: 'Champion' },
                ].map((badge, i) => (
                  <motion.div
                    key={badge.label}
                    initial={{ scale: 0, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1, type: 'spring', bounce: 0.4 }}
                    className="w-16 h-16 md:w-20 md:h-20 bg-[var(--background)] rounded-2xl flex items-center justify-center
                      text-2xl md:text-3xl border border-[var(--border-color)] hover:border-[var(--accent-primary)] 
                      hover:scale-110 transition-all cursor-pointer shadow-cozy"
                    title={badge.label}
                  >
                    {badge.emoji}
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-[var(--background-secondary)]">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="text-5xl mb-6">☕</div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Ready to Start Your Journey?
            </h2>
            <p className="text-[var(--text-secondary)] mb-8 max-w-xl mx-auto">
              Connect your wallet and begin tracking your watches on the blockchain. 
              Every movie, every series — verified and immortalized.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link
                href="/search"
                className="px-8 py-4 bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)]
                  text-white font-semibold rounded-xl transition-all shadow-cozy-lg"
              >
                Browse Content
              </Link>
              <Link
                href="/users"
                className="px-8 py-4 bg-[var(--background)] hover:bg-[var(--background-tertiary)]
                  text-[var(--text-primary)] font-semibold rounded-xl border border-[var(--border-color)] transition-all"
              >
                Find Users
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
