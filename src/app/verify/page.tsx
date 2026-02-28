'use client';

/**
 * Verify Page
 * 
 * Verify blockchain proofs of watching.
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { verifyWatch } from '@/lib/web3Config';
import { formatAddress } from '@/utils/helpers';

interface VerificationResult {
  success: boolean;
  contentId?: number;
  contentHash?: string;
  timestamp?: number;
  error?: string;
}

export default function VerifyPage() {
  const [walletAddress, setWalletAddress] = useState('');
  const [contentId, setContentId] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);

  // Handle verification
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!walletAddress || !contentId) return;

    setIsVerifying(true);
    setResult(null);

    try {
      const verified = await verifyWatch(walletAddress, contentId);
      
      if (verified && verified.watched) {
        setResult({
          success: true,
          contentId: parseInt(contentId),
          contentHash: `${contentId}-verified`,
          timestamp: verified.timestamp * 1000 || Date.now(),
        });
      } else {
        setResult({
          success: false,
          error: 'No watch record found for this content and wallet combination.',
        });
      }
    } catch (error) {
      console.error('Verification error:', error);
      setResult({
        success: false,
        error: 'Error verifying on blockchain. Please check your inputs and try again.',
      });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="text-6xl mb-4">🔍</div>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">
            Verify Proof of Watching
          </h1>
          <p className="text-gray-400 max-w-xl mx-auto">
            Verify that a specific movie or TV series watch has been recorded on the 
            Ethereum blockchain. Enter the wallet address and content ID to check.
          </p>
        </motion.div>

        {/* Verification Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gray-800/50 rounded-2xl p-6 md:p-8 border border-gray-700 mb-8"
        >
          <form onSubmit={handleVerify} className="space-y-6">
            {/* Wallet Address Input */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Wallet Address
              </label>
              <input
                type="text"
                value={walletAddress}
                onChange={(e) => setWalletAddress(e.target.value)}
                placeholder="0x..."
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 
                  text-white placeholder-gray-500 focus:outline-none focus:border-purple-500
                  transition-colors"
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                The Ethereum wallet address of the user who logged the watch
              </p>
            </div>

            {/* Content ID Input */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                TMDB Content ID
              </label>
              <input
                type="number"
                value={contentId}
                onChange={(e) => setContentId(e.target.value)}
                placeholder="e.g., 550 (Fight Club)"
                className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 
                  text-white placeholder-gray-500 focus:outline-none focus:border-purple-500
                  transition-colors"
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                The TMDB ID of the movie or TV series (found in the URL on themoviedb.org)
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isVerifying || !walletAddress || !contentId}
              className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 
                hover:from-purple-700 hover:to-pink-700 disabled:from-gray-600 
                disabled:to-gray-600 text-white font-semibold rounded-xl 
                transition-all transform hover:scale-[1.02] disabled:scale-100
                disabled:cursor-not-allowed"
            >
              {isVerifying ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Verifying on Blockchain...
                </span>
              ) : (
                'Verify Watch'
              )}
            </button>
          </form>
        </motion.div>

        {/* Verification Result */}
        {result && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`rounded-2xl p-6 md:p-8 border ${
              result.success
                ? 'bg-green-900/20 border-green-500/30'
                : 'bg-red-900/20 border-red-500/30'
            }`}
          >
            <div className="flex items-start gap-4">
              <div className="text-4xl">
                {result.success ? '✅' : '❌'}
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold mb-2">
                  {result.success ? 'Verified!' : 'Not Verified'}
                </h3>
                
                {result.success ? (
                  <div className="space-y-3">
                    <p className="text-gray-300">
                      This watch has been verified on the Ethereum blockchain.
                    </p>
                    
                    <div className="bg-black/30 rounded-lg p-4 space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Wallet:</span>
                        <code className="text-purple-400">{formatAddress(walletAddress)}</code>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Content ID:</span>
                        <span className="text-white">{result.contentId}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Status:</span>
                        <span className="text-green-400">Verified ✓</span>
                      </div>
                    </div>

                    <Link
                      href={`/profile/${walletAddress}`}
                      className="inline-block text-purple-400 hover:text-purple-300 text-sm"
                    >
                      View Full Profile →
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-gray-300">{result.error}</p>
                    <p className="text-sm text-gray-400">
                      This could mean the watch hasn&apos;t been logged on-chain, or the 
                      wallet/content ID combination is incorrect.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* Info Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-12 grid md:grid-cols-2 gap-6"
        >
          <div className="bg-gray-800/30 rounded-2xl p-6 border border-gray-700">
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <span>⛓️</span> What is Proof of Watching?
            </h3>
            <p className="text-gray-400 text-sm">
              Proof of Watching is a blockchain record that verifies when a user 
              has watched a specific movie or TV series. This record is immutable 
              and publicly verifiable on the Ethereum network.
            </p>
          </div>

          <div className="bg-gray-800/30 rounded-2xl p-6 border border-gray-700">
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <span>🔐</span> How Does It Work?
            </h3>
            <p className="text-gray-400 text-sm">
              When a user marks content as watched, a transaction is sent to our 
              smart contract on the Ethereum blockchain. This creates a permanent 
              record linking the wallet address to the content ID.
            </p>
          </div>

          <div className="bg-gray-800/30 rounded-2xl p-6 border border-gray-700">
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <span>🎯</span> Finding the Content ID
            </h3>
            <p className="text-gray-400 text-sm">
              The Content ID is the TMDB ID of the movie or TV show. You can find 
              it in the URL when viewing content on{' '}
              <a 
                href="https://www.themoviedb.org" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-purple-400 hover:underline"
              >
                themoviedb.org
              </a>
              . For example, in &quot;/movie/550&quot;, 550 is the Content ID.
            </p>
          </div>

          <div className="bg-gray-800/30 rounded-2xl p-6 border border-gray-700">
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <span>🌐</span> Network Information
            </h3>
            <p className="text-gray-400 text-sm">
              This dApp runs on the Sepolia testnet for demonstration purposes. 
              All transactions are test transactions and don&apos;t require real ETH. 
              Get test ETH from a{' '}
              <a 
                href="https://sepoliafaucet.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-purple-400 hover:underline"
              >
                Sepolia faucet
              </a>
              .
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
