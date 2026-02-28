'use client';

/**
 * Wallet Context Provider
 * 
 * Provides wallet connection state and functions throughout the app.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  connectWallet as web3Connect,
  getConnectedAccounts,
  setupWalletListeners,
  removeWalletListeners,
  isMetaMaskInstalled,
  formatAddress,
  getWalletBalance,
} from '@/lib/web3Config';
import { getOrCreateUser, getUserByWallet } from '@/lib/supabaseClient';
import { User } from '@/types/supabase';

interface WalletContextType {
  // State
  address: string | null;
  user: User | null;
  balance: string;
  isConnecting: boolean;
  isConnected: boolean;
  
  // Actions
  connect: () => Promise<void>;
  disconnect: () => void;
  refreshUser: () => Promise<void>;
  
  // Helpers
  formattedAddress: string;
  hasMetaMask: boolean;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [balance, setBalance] = useState<string>('0');
  const [isConnecting, setIsConnecting] = useState(false);

  // Check for existing connection on mount
  useEffect(() => {
    const checkConnection = async () => {
      const accounts = await getConnectedAccounts();
      if (accounts.length > 0) {
        setAddress(accounts[0]);
        await loadUserData(accounts[0]);
        await loadBalance(accounts[0]);
      }
    };

    checkConnection();

    // Setup listeners
    setupWalletListeners({
      onAccountsChanged: (accounts: unknown) => {
        const accs = accounts as string[];
        if (accs.length === 0) {
          handleDisconnect();
        } else {
          setAddress(accs[0]);
          loadUserData(accs[0]);
          loadBalance(accs[0]);
        }
      },
      onChainChanged: () => {
        // Reload page on chain change
        window.location.reload();
      },
      onDisconnect: handleDisconnect,
    });

    return () => {
      removeWalletListeners();
    };
  }, []);

  const loadUserData = async (walletAddress: string) => {
    const { user: userData } = await getOrCreateUser(walletAddress);
    setUser(userData);
  };

  const loadBalance = async (walletAddress: string) => {
    const bal = await getWalletBalance(walletAddress);
    setBalance(parseFloat(bal).toFixed(4));
  };

  const refreshUser = useCallback(async () => {
    if (address) {
      const { user: userData } = await getUserByWallet(address);
      setUser(userData);
    }
  }, [address]);

  const connect = async () => {
    setIsConnecting(true);
    try {
      const walletAddress = await web3Connect();
      if (walletAddress) {
        setAddress(walletAddress);
        await loadUserData(walletAddress);
        await loadBalance(walletAddress);
      }
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = () => {
    setAddress(null);
    setUser(null);
    setBalance('0');
  };

  const disconnect = () => {
    handleDisconnect();
  };

  const value: WalletContextType = {
    address,
    user,
    balance,
    isConnecting,
    isConnected: !!address,
    connect,
    disconnect,
    refreshUser,
    formattedAddress: formatAddress(address || ''),
    hasMetaMask: typeof window !== 'undefined' && isMetaMaskInstalled(),
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}
