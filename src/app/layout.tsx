import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { WalletProvider } from '@/context/WalletContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { Navbar } from '@/components';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'WatchProof - Decentralized Movie Watchlist with NFT Badges',
  description: 'Track your movie and series watching history on the blockchain. Earn NFT badges for achievements and share verified proof of viewing.',
  keywords: ['movies', 'watchlist', 'blockchain', 'NFT', 'Web3', 'decentralized'],
  authors: [{ name: 'WatchProof Team' }],
  openGraph: {
    title: 'WatchProof - Decentralized Movie Watchlist',
    description: 'Track movies on blockchain, earn NFT badges for achievements',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.className} bg-theme text-theme min-h-screen transition-colors duration-300`}>
        <ThemeProvider>
          <WalletProvider>
            <Navbar />
            <main className="pt-16">
              {children}
            </main>
            
            {/* Footer */}
            <footer className="border-t border-theme mt-20">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                  <div className="flex items-center gap-2">
                    <svg className="w-8 h-8 text-purple-500" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z"/>
                    </svg>
                    <span className="font-bold text-lg bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
                      WatchProof
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-6 text-sm text-theme-secondary">
                    <a href="https://github.com" target="_blank" rel="noopener noreferrer" 
                      className="hover:text-purple-500 transition-colors">
                      GitHub
                    </a>
                    <a href="https://sepolia.etherscan.io" target="_blank" rel="noopener noreferrer"
                      className="hover:text-purple-500 transition-colors">
                      Etherscan
                    </a>
                    <span>Powered by TMDB</span>
                  </div>
                  
                  <p className="text-sm text-theme-muted">
                    © {new Date().getFullYear()} WatchProof. Built on Sepolia Testnet.
                  </p>
                </div>
              </div>
            </footer>
          </WalletProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
