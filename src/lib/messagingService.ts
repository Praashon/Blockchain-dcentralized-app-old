/**
 * Messaging Service
 * 
 * Real-time messaging with blockchain protection against MITM attacks.
 * - Messages are signed with user's wallet
 * - Signatures are verified to ensure authenticity
 * - Real-time updates via Supabase Realtime
 */

import { supabase, isSupabaseAvailable } from './supabaseClient';
import { ethers } from 'ethers';
import { RealtimeChannel } from '@supabase/supabase-js';

// ============================================================
// TYPES
// ============================================================

export interface Message {
  id: string;
  conversation_id: string;
  sender_address: string;
  receiver_address: string;
  content: string;
  signature: string;
  message_hash: string;
  is_read: boolean;
  created_at: string;
  // Client-side validation status
  is_verified?: boolean;
}

export interface Conversation {
  id: string;
  participant_1: string;
  participant_2: string;
  last_message_at: string;
  created_at: string;
  // Enriched data
  other_participant?: string;
  other_display_name?: string;
  other_avatar?: string;
  last_message?: string;
  unread_count?: number;
}

// ============================================================
// CRYPTOGRAPHIC UTILITIES
// ============================================================

/**
 * Create a message hash for signing
 * This ensures the message content, timestamp, and sender are all verified
 */
export const createMessageHash = (
  content: string,
  timestamp: number,
  senderAddress: string,
  receiverAddress: string
): string => {
  const message = `WatchProof Message\n\nFrom: ${senderAddress.toLowerCase()}\nTo: ${receiverAddress.toLowerCase()}\nContent: ${content}\nTimestamp: ${timestamp}`;
  return ethers.keccak256(ethers.toUtf8Bytes(message));
};

/**
 * Create the message to be signed by the wallet
 */
export const createSignableMessage = (
  content: string,
  timestamp: number,
  senderAddress: string,
  receiverAddress: string
): string => {
  return `WatchProof Message\n\nFrom: ${senderAddress.toLowerCase()}\nTo: ${receiverAddress.toLowerCase()}\nContent: ${content}\nTimestamp: ${timestamp}`;
};

/**
 * Sign a message with the user's wallet
 */
export const signMessage = async (
  content: string,
  timestamp: number,
  senderAddress: string,
  receiverAddress: string
): Promise<{ signature: string; messageHash: string } | null> => {
  if (typeof window === 'undefined' || !window.ethereum) {
    console.error('MetaMask not available');
    return null;
  }

  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    
    const signableMessage = createSignableMessage(content, timestamp, senderAddress, receiverAddress);
    const signature = await signer.signMessage(signableMessage);
    const messageHash = createMessageHash(content, timestamp, senderAddress, receiverAddress);
    
    return { signature, messageHash };
  } catch (error) {
    console.error('Error signing message:', error);
    return null;
  }
};

/**
 * Verify a message signature
 * Returns true if the signature is valid and matches the sender
 */
export const verifyMessageSignature = (
  content: string,
  timestamp: number,
  senderAddress: string,
  receiverAddress: string,
  signature: string
): boolean => {
  try {
    const signableMessage = createSignableMessage(
      content,
      timestamp,
      senderAddress,
      receiverAddress
    );
    
    const recoveredAddress = ethers.verifyMessage(signableMessage, signature);
    return recoveredAddress.toLowerCase() === senderAddress.toLowerCase();
  } catch (error) {
    console.error('Error verifying signature:', error);
    return false;
  }
};

/**
 * Verify a message object
 */
export const verifyMessage = (message: Message): boolean => {
  try {
    // Extract timestamp from created_at
    const timestamp = new Date(message.created_at).getTime();
    
    return verifyMessageSignature(
      message.content,
      timestamp,
      message.sender_address,
      message.receiver_address,
      message.signature
    );
  } catch (error) {
    console.error('Error verifying message:', error);
    return false;
  }
};

// ============================================================
// CONVERSATION MANAGEMENT
// ============================================================

/**
 * Get or create a conversation between two addresses
 * Ensures consistent ordering of participants
 */
export const getOrCreateConversation = async (
  address1: string,
  address2: string
): Promise<Conversation | null> => {
  if (!isSupabaseAvailable() || !supabase) {
    console.error('Supabase not available');
    return null;
  }

  // Ensure consistent ordering (smaller address first)
  const [participant_1, participant_2] = [address1.toLowerCase(), address2.toLowerCase()].sort();

  try {
    // Try to get existing conversation
    const { data: existing, error: fetchError } = await supabase
      .from('conversations')
      .select('*')
      .eq('participant_1', participant_1)
      .eq('participant_2', participant_2)
      .single();

    if (existing && !fetchError) {
      return existing as Conversation;
    }

    // If error is not "no rows found", log it
    if (fetchError && fetchError.code !== 'PGRST116') {
      console.error('Error fetching conversation:', fetchError.message || fetchError.code || JSON.stringify(fetchError));
    }

    // Create new conversation
    const { data: newConvo, error: createError } = await supabase
      .from('conversations')
      .insert({
        participant_1,
        participant_2,
      })
      .select()
      .single();

    if (createError) {
      // Provide more detailed error info
      const errorDetails = createError.message || createError.code || createError.hint || 'Unknown error';
      console.error('Error creating conversation:', errorDetails);
      
      // If it's a unique constraint violation, try fetching again
      if (createError.code === '23505') {
        const { data: retryData } = await supabase
          .from('conversations')
          .select('*')
          .eq('participant_1', participant_1)
          .eq('participant_2', participant_2)
          .single();
        return retryData as Conversation | null;
      }
      
      // Check if table doesn't exist
      if (createError.code === '42P01' || errorDetails.includes('does not exist')) {
        console.error('The conversations table does not exist. Please run the schema.sql in your Supabase dashboard.');
      }
      
      return null;
    }

    return newConvo as Conversation;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Error in getOrCreateConversation:', errorMessage);
    return null;
  }
};

/**
 * Get all conversations for a user with enriched data
 */
export const getUserConversations = async (
  userAddress: string
): Promise<Conversation[]> => {
  if (!isSupabaseAvailable() || !supabase) {
    return [];
  }

  const address = userAddress.toLowerCase();

  try {
    // Get conversations where user is either participant
    const { data: conversations, error } = await supabase
      .from('conversations')
      .select('*')
      .or(`participant_1.eq.${address},participant_2.eq.${address}`)
      .order('last_message_at', { ascending: false });

    if (error || !conversations) {
      console.error('Error fetching conversations:', error);
      return [];
    }

    // Enrich with other participant info and unread count
    const enriched = await Promise.all(
      conversations.map(async (convo) => {
        const otherAddress = convo.participant_1 === address 
          ? convo.participant_2 
          : convo.participant_1;

        // Get other user's profile
        const { data: profile } = await supabase!
          .from('users')
          .select('display_name, avatar_url')
          .eq('wallet_address', otherAddress)
          .single();

        // Get unread count
        const { count: unreadCount } = await supabase!
          .from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('conversation_id', convo.id)
          .eq('receiver_address', address)
          .eq('is_read', false);

        // Get last message
        const { data: lastMsg } = await supabase!
          .from('messages')
          .select('content')
          .eq('conversation_id', convo.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        return {
          ...convo,
          other_participant: otherAddress,
          other_display_name: profile?.display_name || null,
          other_avatar: profile?.avatar_url || null,
          unread_count: unreadCount || 0,
          last_message: lastMsg?.content || null,
        } as Conversation;
      })
    );

    return enriched;
  } catch (error) {
    console.error('Error in getUserConversations:', error);
    return [];
  }
};

// ============================================================
// MESSAGE OPERATIONS
// ============================================================

/**
 * Send a signed message
 */
export const sendMessage = async (
  senderAddress: string,
  receiverAddress: string,
  content: string
): Promise<Message | null> => {
  if (!isSupabaseAvailable() || !supabase) {
    console.error('Supabase not available');
    return null;
  }

  try {
    // Get or create conversation
    const conversation = await getOrCreateConversation(senderAddress, receiverAddress);
    if (!conversation) {
      console.error('Failed to get/create conversation');
      return null;
    }

    // Get current timestamp
    const timestamp = Date.now();

    // Sign the message with wallet
    const signResult = await signMessage(content, timestamp, senderAddress, receiverAddress);
    if (!signResult) {
      console.error('Failed to sign message');
      return null;
    }

    // Insert message
    const { data: message, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversation.id,
        sender_address: senderAddress.toLowerCase(),
        receiver_address: receiverAddress.toLowerCase(),
        content,
        signature: signResult.signature,
        message_hash: signResult.messageHash,
        created_at: new Date(timestamp).toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error('Error sending message:', error);
      return null;
    }

    // Update conversation's last_message_at
    await supabase
      .from('conversations')
      .update({ last_message_at: new Date(timestamp).toISOString() })
      .eq('id', conversation.id);

    return message as Message;
  } catch (error) {
    console.error('Error in sendMessage:', error);
    return null;
  }
};

/**
 * Get messages for a conversation
 */
export const getConversationMessages = async (
  conversationId: string,
  limit: number = 50
): Promise<Message[]> => {
  if (!isSupabaseAvailable() || !supabase) {
    return [];
  }

  try {
    const { data: messages, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) {
      console.error('Error fetching messages:', error);
      return [];
    }

    // Verify each message signature
    const verifiedMessages = (messages || []).map((msg) => ({
      ...msg,
      is_verified: verifyMessage(msg),
    }));

    return verifiedMessages as Message[];
  } catch (error) {
    console.error('Error in getConversationMessages:', error);
    return [];
  }
};

/**
 * Mark messages as read
 */
export const markMessagesAsRead = async (
  conversationId: string,
  readerAddress: string
): Promise<boolean> => {
  if (!isSupabaseAvailable() || !supabase) {
    return false;
  }

  try {
    const { error } = await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('conversation_id', conversationId)
      .eq('receiver_address', readerAddress.toLowerCase())
      .eq('is_read', false);

    return !error;
  } catch (error) {
    console.error('Error marking messages as read:', error);
    return false;
  }
};

/**
 * Get total unread message count for a user
 */
export const getUnreadCount = async (userAddress: string): Promise<number> => {
  if (!isSupabaseAvailable() || !supabase) {
    return 0;
  }

  try {
    const { count, error } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('receiver_address', userAddress.toLowerCase())
      .eq('is_read', false);

    if (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }

    return count || 0;
  } catch (error) {
    console.error('Error in getUnreadCount:', error);
    return 0;
  }
};

// ============================================================
// REAL-TIME SUBSCRIPTIONS
// ============================================================

/**
 * Subscribe to new messages for a conversation
 * Returns unsubscribe function
 */
export const subscribeToConversation = (
  conversationId: string,
  onNewMessage: (message: Message) => void
): (() => void) => {
  if (!isSupabaseAvailable() || !supabase) {
    return () => {};
  }

  const channel = supabase
    .channel(`messages:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => {
        const newMessage = payload.new as Message;
        // Verify the message
        newMessage.is_verified = verifyMessage(newMessage);
        onNewMessage(newMessage);
      }
    )
    .subscribe();

  // Return unsubscribe function
  return () => {
    supabase?.removeChannel(channel);
  };
};

/**
 * Subscribe to all new messages for a user
 * Useful for notifications
 */
export const subscribeToUserMessages = (
  userAddress: string,
  onNewMessage: (message: Message) => void
): (() => void) => {
  if (!isSupabaseAvailable() || !supabase) {
    return () => {};
  }

  const channel = supabase
    .channel(`user_messages:${userAddress}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `receiver_address=eq.${userAddress.toLowerCase()}`,
      },
      (payload) => {
        const newMessage = payload.new as Message;
        newMessage.is_verified = verifyMessage(newMessage);
        onNewMessage(newMessage);
      }
    )
    .subscribe();

  return () => {
    supabase?.removeChannel(channel);
  };
};

// ============================================================
// EXPORTS
// ============================================================

export { isSupabaseAvailable };
