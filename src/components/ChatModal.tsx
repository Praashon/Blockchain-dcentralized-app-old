'use client';

/**
 * Chat Modal Component
 * 
 * Real-time chat interface with blockchain-signed messages.
 * Features:
 * - Real-time message updates via WebSocket
 * - Wallet signature for each message (MITM protection)
 * - Message verification status display
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import {
  Message,
  sendMessage,
  getConversationMessages,
  getOrCreateConversation,
  subscribeToConversation,
  markMessagesAsRead,
  verifyMessage,
} from '@/lib/messagingService';
import { formatAddress } from '@/lib/cloudProfileService';

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserAddress: string;
  otherUserAddress: string;
  otherUserName?: string;
  otherUserAvatar?: string;
}

export default function ChatModal({
  isOpen,
  onClose,
  currentUserAddress,
  otherUserAddress,
  otherUserName,
  otherUserAvatar,
}: ChatModalProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Load conversation and messages
  const loadConversation = useCallback(async () => {
    if (!currentUserAddress || !otherUserAddress) return;

    setIsLoading(true);
    setError(null);

    try {
      // Get or create conversation
      const convo = await getOrCreateConversation(currentUserAddress, otherUserAddress);
      
      if (!convo) {
        setError('Failed to load conversation. The conversations/messages tables may not exist in Supabase. Please run the schema.sql file in your Supabase SQL Editor.');
        setIsLoading(false);
        return;
      }

      setConversationId(convo.id);

      // Load existing messages
      const existingMessages = await getConversationMessages(convo.id);
      setMessages(existingMessages);

      // Mark messages as read
      await markMessagesAsRead(convo.id, currentUserAddress);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      console.error('Error loading conversation:', errorMessage);
      setError(`Failed to load messages: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  }, [currentUserAddress, otherUserAddress]);

  // Subscribe to real-time updates
  useEffect(() => {
    if (!conversationId || !isOpen) return;

    const unsubscribe = subscribeToConversation(conversationId, (newMsg) => {
      setMessages((prev) => {
        // Check if message already exists
        if (prev.some((m) => m.id === newMsg.id)) {
          return prev;
        }
        return [...prev, newMsg];
      });

      // Mark as read if we're the receiver
      if (newMsg.receiver_address.toLowerCase() === currentUserAddress.toLowerCase()) {
        markMessagesAsRead(conversationId, currentUserAddress);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [conversationId, isOpen, currentUserAddress]);

  // Load conversation when modal opens
  useEffect(() => {
    if (isOpen) {
      loadConversation();
      inputRef.current?.focus();
    }
  }, [isOpen, loadConversation]);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Handle sending a message
  const handleSend = async () => {
    if (!newMessage.trim() || isSending || !currentUserAddress) return;

    const content = newMessage.trim();
    setNewMessage('');
    setIsSending(true);
    setError(null);

    try {
      const sentMessage = await sendMessage(currentUserAddress, otherUserAddress, content);
      
      if (!sentMessage) {
        setError('Failed to send message. Make sure you have MetaMask connected.');
        setNewMessage(content); // Restore message
        return;
      }

      // Message will be added via real-time subscription
      // But add it immediately for responsiveness
      setMessages((prev) => {
        if (prev.some((m) => m.id === sentMessage.id)) {
          return prev;
        }
        return [...prev, { ...sentMessage, is_verified: true }];
      });
    } catch (err) {
      console.error('Error sending message:', err);
      setError('Failed to send message');
      setNewMessage(content);
    } finally {
      setIsSending(false);
    }
  };

  // Handle key press
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Format timestamp
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' }) + 
           ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: 'spring', damping: 25 }}
          className="w-full max-w-lg bg-gray-900 rounded-2xl shadow-2xl overflow-hidden border border-gray-700"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center gap-3 p-4 border-b border-gray-700 bg-gray-800/50">
            {/* Avatar */}
            <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              {otherUserAvatar ? (
                <Image
                  src={otherUserAvatar}
                  alt="Avatar"
                  width={40}
                  height={40}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-white font-bold">
                  {(otherUserName || otherUserAddress).charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            
            {/* Name & Address */}
            <div className="flex-1">
              <h3 className="font-semibold text-white">
                {otherUserName || formatAddress(otherUserAddress)}
              </h3>
              <p className="text-xs text-gray-400">
                {formatAddress(otherUserAddress)}
              </p>
            </div>

            {/* Security Badge */}
            <div className="flex items-center gap-1 px-2 py-1 bg-green-500/20 rounded-full">
              <svg className="w-3 h-3 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span className="text-xs text-green-400 font-medium">Signed</span>
            </div>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Messages Area */}
          <div className="h-96 overflow-y-auto p-4 space-y-3 bg-gray-900/50">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500">
                <svg className="w-16 h-16 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p>No messages yet</p>
                <p className="text-sm mt-1">Send a blockchain-signed message!</p>
              </div>
            ) : (
              messages.map((msg) => {
                const isOwn = msg.sender_address.toLowerCase() === currentUserAddress.toLowerCase();
                
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                        isOwn
                          ? 'bg-purple-600 text-white rounded-br-md'
                          : 'bg-gray-700 text-white rounded-bl-md'
                      }`}
                    >
                      <p className="break-words">{msg.content}</p>
                      <div className={`flex items-center gap-1 mt-1 text-xs ${
                        isOwn ? 'text-purple-200' : 'text-gray-400'
                      }`}>
                        <span>{formatTime(msg.created_at)}</span>
                        {/* Verification status */}
                        {msg.is_verified ? (
                          <svg className="w-3 h-3 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        ) : msg.is_verified === false ? (
                          <span title="Signature verification failed!">
                            <svg className="w-3 h-3 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Error Display */}
          {error && (
            <div className="px-4 py-2 bg-red-500/20 border-t border-red-500/30">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Input Area */}
          <div className="p-4 border-t border-gray-700 bg-gray-800/50">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type a message..."
                disabled={isSending}
                className="flex-1 px-4 py-3 bg-gray-700 border border-gray-600 rounded-xl text-white 
                  placeholder-gray-400 focus:outline-none focus:border-purple-500 focus:ring-1 
                  focus:ring-purple-500 disabled:opacity-50 transition-colors"
              />
              <button
                onClick={handleSend}
                disabled={!newMessage.trim() || isSending}
                className="p-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 
                  disabled:cursor-not-allowed rounded-xl transition-colors"
              >
                {isSending ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                )}
              </button>
            </div>
            
            {/* Security Note */}
            <p className="text-xs text-gray-500 mt-2 text-center">
              🔐 Messages are signed with your wallet for authenticity
            </p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
