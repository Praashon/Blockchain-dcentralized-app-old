'use client';

/**
 * Messages Inbox Page
 * 
 * View all conversations and messages.
 * Features real-time updates for new messages.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useWallet } from '@/context/WalletContext';
import ChatModal from '@/components/ChatModal';
import {
  Conversation,
  getUserConversations,
  subscribeToUserMessages,
  Message,
} from '@/lib/messagingService';
import { formatAddress } from '@/lib/cloudProfileService';

export default function InboxPage() {
  const router = useRouter();
  const { isConnected, address: walletAddress } = useWallet();
  
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Load conversations
  const loadConversations = useCallback(async () => {
    if (!walletAddress) return;

    setIsLoading(true);
    try {
      const convos = await getUserConversations(walletAddress);
      setConversations(convos);
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setIsLoading(false);
    }
  }, [walletAddress]);

  // Subscribe to new messages
  useEffect(() => {
    if (!walletAddress) return;

    const unsubscribe = subscribeToUserMessages(walletAddress, (newMessage: Message) => {
      // Refresh conversations when new message arrives
      loadConversations();
    });

    return () => {
      unsubscribe();
    };
  }, [walletAddress, loadConversations]);

  // Load on mount
  useEffect(() => {
    if (isConnected && walletAddress) {
      loadConversations();
    }
  }, [isConnected, walletAddress, loadConversations]);

  // Handle opening a conversation
  const openConversation = (convo: Conversation) => {
    setSelectedConversation(convo);
    setIsChatOpen(true);
  };

  // Format time
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
      return 'Yesterday';
    } else if (days < 7) {
      return date.toLocaleDateString([], { weekday: 'short' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  // Not connected state
  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center p-8 bg-gray-800/50 rounded-2xl border border-gray-700 max-w-md"
        >
          <div className="text-6xl mb-4">🔒</div>
          <h1 className="text-2xl font-bold mb-2">Connect Wallet</h1>
          <p className="text-gray-400 mb-6">
            Please connect your wallet to view your messages.
          </p>
          <Link
            href="/"
            className="inline-block px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 
              hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-xl 
              transition-all"
          >
            Go to Home
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-2xl mx-auto">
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
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <span>💬</span> Messages
            </h1>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/20 rounded-full">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              <span className="text-green-400 text-sm font-medium">Live</span>
            </div>
          </div>
          <p className="text-gray-400 mt-2">
            Blockchain-signed messages for secure communication
          </p>
        </motion.div>

        {/* Security Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6 p-4 bg-purple-900/20 border border-purple-500/30 rounded-xl"
        >
          <div className="flex items-start gap-3">
            <svg className="w-6 h-6 text-purple-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <div>
              <h3 className="font-semibold text-purple-300">End-to-End Verified</h3>
              <p className="text-sm text-gray-400 mt-1">
                Every message is signed with the sender's wallet. A green shield indicates the signature is verified and the message is authentic.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Conversations List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gray-800/50 rounded-2xl border border-gray-700 overflow-hidden"
        >
          {isLoading ? (
            <div className="p-8 text-center">
              <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-gray-400">Loading conversations...</p>
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-6xl mb-4">📭</div>
              <h3 className="text-xl font-semibold mb-2">No messages yet</h3>
              <p className="text-gray-400 mb-6">
                Start a conversation by visiting someone's profile and clicking "Message"
              </p>
              <Link
                href="/search"
                className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 
                  text-white font-medium rounded-xl transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                Find Users
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-700">
              {conversations.map((convo) => (
                <motion.button
                  key={convo.id}
                  onClick={() => openConversation(convo)}
                  className="w-full p-4 hover:bg-gray-700/50 transition-colors text-left flex items-center gap-4"
                  whileHover={{ x: 4 }}
                >
                  {/* Avatar */}
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                      {convo.other_avatar ? (
                        <Image
                          src={convo.other_avatar}
                          alt="Avatar"
                          width={48}
                          height={48}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-white font-bold text-lg">
                          {(convo.other_display_name || convo.other_participant || '?').charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    {/* Unread indicator */}
                    {convo.unread_count && convo.unread_count > 0 && (
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs font-bold">
                          {convo.unread_count > 9 ? '9+' : convo.unread_count}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-semibold text-white truncate">
                        {convo.other_display_name || formatAddress(convo.other_participant || '')}
                      </h4>
                      <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                        {formatTime(convo.last_message_at)}
                      </span>
                    </div>
                    <p className={`text-sm truncate ${convo.unread_count && convo.unread_count > 0 ? 'text-white font-medium' : 'text-gray-400'}`}>
                      {convo.last_message || 'No messages yet'}
                    </p>
                  </div>

                  {/* Arrow */}
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </motion.button>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* Chat Modal */}
      {selectedConversation && walletAddress && (
        <ChatModal
          isOpen={isChatOpen}
          onClose={() => {
            setIsChatOpen(false);
            loadConversations(); // Refresh to update unread counts
          }}
          currentUserAddress={walletAddress}
          otherUserAddress={selectedConversation.other_participant || ''}
          otherUserName={selectedConversation.other_display_name || undefined}
          otherUserAvatar={selectedConversation.other_avatar || undefined}
        />
      )}
    </div>
  );
}
