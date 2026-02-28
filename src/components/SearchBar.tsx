'use client';

/**
 * SearchBar Component
 * 
 * Real-time search input with autocomplete dropdown for movies/series.
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { searchMulti, getImageUrl, SearchResult } from '@/lib/tmdbApi';
import { debounce } from '@/utils/helpers';

interface SearchBarProps {
  onSelect?: (result: SearchResult) => void;
  onSearch?: (query: string) => void;
  placeholder?: string;
  showDropdown?: boolean;
  className?: string;
  size?: 'small' | 'medium' | 'large';
}

export default function SearchBar({
  onSelect,
  onSearch,
  placeholder = 'Search movies, TV series...',
  showDropdown = true,
  className = '',
  size = 'medium',
}: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Debounced search
  const debouncedSearch = useRef(
    debounce(async (searchQuery: string) => {
      if (searchQuery.length < 2) {
        setResults([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      const { results: searchResults } = await searchMulti(searchQuery);
      setResults(searchResults.slice(0, 8)); // Limit to 8 results
      setIsLoading(false);
    }, 300)
  ).current;

  useEffect(() => {
    debouncedSearch(query);
  }, [query, debouncedSearch]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        !inputRef.current?.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => 
          prev < results.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && results[selectedIndex]) {
          handleSelect(results[selectedIndex]);
        } else if (query.trim()) {
          router.push(`/search?q=${encodeURIComponent(query)}`);
          setIsOpen(false);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        break;
    }
  };

  const handleSelect = (result: SearchResult) => {
    if (onSelect) {
      onSelect(result);
    } else {
      const type = result.media_type === 'movie' ? 'movie' : 'series';
      router.push(`/${type}/${result.id}`);
    }
    setQuery('');
    setIsOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      if (onSearch) {
        onSearch(query);
      } else {
        router.push(`/search?q=${encodeURIComponent(query)}`);
      }
      setIsOpen(false);
    }
  };

  const sizeClasses = {
    small: 'h-10 text-sm',
    medium: 'h-12 text-base',
    large: 'h-14 text-lg',
  };

  return (
    <div className={`relative ${className}`}>
      <form onSubmit={handleSubmit}>
        <div className="relative">
          {/* Search Icon */}
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
            {isLoading ? (
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            )}
          </div>

          {/* Input */}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
              setSelectedIndex(-1);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={`w-full ${sizeClasses[size]} pl-12 pr-4 bg-gray-800 border border-gray-700 
              rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 
              focus:ring-2 focus:ring-purple-500/20 transition-all`}
          />

          {/* Clear Button */}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults([]);
                inputRef.current?.focus();
              }}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>
      </form>

      {/* Dropdown Results */}
      {showDropdown && (
        <AnimatePresence>
          {isOpen && (query.length >= 2 || results.length > 0) && (
            <motion.div
              ref={dropdownRef}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-full left-0 right-0 mt-2 bg-gray-900 border border-gray-700 
                rounded-xl shadow-xl overflow-hidden z-50 max-h-96 overflow-y-auto"
            >
              {results.length > 0 ? (
                <>
                  {results.map((result, index) => {
                    const title = result.title || result.name;
                    const year = result.release_date || result.first_air_date;
                    const posterUrl = result.poster_path
                      ? getImageUrl(result.poster_path, 'w92')
                      : '/placeholder-poster.svg';

                    return (
                      <button
                        key={`${result.media_type}-${result.id}`}
                        onClick={() => handleSelect(result)}
                        onMouseEnter={() => setSelectedIndex(index)}
                        className={`w-full flex items-center gap-3 p-3 hover:bg-gray-800 
                          transition-colors text-left ${
                            selectedIndex === index ? 'bg-gray-800' : ''
                          }`}
                      >
                        {/* Poster */}
                        <div className="w-10 h-14 relative flex-shrink-0 rounded overflow-hidden bg-gray-800">
                          <Image
                            src={posterUrl}
                            alt={title || 'Poster'}
                            fill
                            className="object-cover"
                            sizes="40px"
                          />
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-white font-medium truncate">{title}</p>
                          <div className="flex items-center gap-2 text-sm text-gray-400">
                            <span className={`px-1.5 py-0.5 rounded text-xs ${
                              result.media_type === 'movie' 
                                ? 'bg-purple-600/30 text-purple-400' 
                                : 'bg-blue-600/30 text-blue-400'
                            }`}>
                              {result.media_type === 'movie' ? 'Movie' : 'Series'}
                            </span>
                            {year && (
                              <span>{new Date(year).getFullYear()}</span>
                            )}
                            {result.vote_average > 0 && (
                              <span className="flex items-center gap-0.5">
                                <span className="text-yellow-400">★</span>
                                {result.vote_average.toFixed(1)}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}

                  {/* See All Results Link */}
                  <Link
                    href={`/search?q=${encodeURIComponent(query)}`}
                    onClick={() => setIsOpen(false)}
                    className="block w-full p-3 text-center text-purple-400 hover:bg-gray-800 
                      border-t border-gray-700 transition-colors"
                  >
                    See all results for &quot;{query}&quot;
                  </Link>
                </>
              ) : query.length >= 2 && !isLoading ? (
                <div className="p-6 text-center text-gray-400">
                  <p>No results found for &quot;{query}&quot;</p>
                  <p className="text-sm mt-1">Try a different search term</p>
                </div>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
