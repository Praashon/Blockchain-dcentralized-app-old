# 🎬 Decentralized Movie/Series Watchlist dApp

A blockchain-powered movie and TV series tracking application with NFT achievement badges. Track your watches, verify them on the Ethereum blockchain, and earn unique NFT badges for your viewing milestones.

![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=flat-square&logo=typescript)
![Solidity](https://img.shields.io/badge/Solidity-0.8.20-363636?style=flat-square&logo=solidity)
![Ethereum](https://img.shields.io/badge/Ethereum-Sepolia-627EEA?style=flat-square&logo=ethereum)

## ✨ Features

- 🔐 **MetaMask Wallet Authentication** - Connect your wallet to start tracking
- 🎬 **Movie & TV Search** - Search millions of titles via TMDB API
- 📝 **Personal Watchlist** - Track what you want to watch and have watched
- ⛓️ **Blockchain Verification** - Log watches on-chain for immutable proof
- 🏆 **NFT Achievement Badges** - Earn ERC-721 badges for milestones
- 👤 **Public Profiles** - Share your verified watching history
- 🔍 **Watch Verification** - Anyone can verify your proof of watching

## 🛠️ Tech Stack

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe development
- **TailwindCSS** - Utility-first CSS
- **Framer Motion** - Smooth animations
- **Web3.js** - Ethereum interactions

### Backend & Database
- **Supabase** - PostgreSQL database & authentication
- **TMDB API** - Movie and TV series data

### Blockchain
- **Solidity** - Smart contract development
- **Hardhat** - Development environment
- **OpenZeppelin** - Secure contract libraries
- **Sepolia Testnet** - Ethereum test network

## 📁 Project Structure

```
watchlist-dapp/
├── contracts/                  # Smart contracts
│   ├── WatchlistRegistry.sol   # Watch tracking contract
│   └── AchievementBadge.sol    # ERC-721 NFT badges
├── scripts/                    # Deployment scripts
│   ├── deploy.js
│   └── mint-badge.js
├── test/                       # Contract tests
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── page.tsx            # Home page
│   │   ├── watchlist/          # Watchlist page
│   │   ├── badges/             # Badges page
│   │   ├── search/             # Search page
│   │   ├── verify/             # Verification page
│   │   └── profile/[address]/  # Public profiles
│   ├── components/             # React components
│   ├── context/                # React contexts
│   ├── lib/                    # Utilities & APIs
│   ├── types/                  # TypeScript types
│   └── utils/                  # Helper functions
├── hardhat.config.js
└── package.json
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- MetaMask browser extension
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd watchlist-dapp
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   
   Fill in your API keys:
   - `NEXT_PUBLIC_TMDB_API_KEY` - Get from [TMDB](https://www.themoviedb.org/settings/api)
   - `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Get from [Supabase](https://supabase.com)
   - `NEXT_PUBLIC_ALCHEMY_API_KEY` - Get from [Alchemy](https://dashboard.alchemy.com/)

4. **Set up Supabase database**
   
   Create the following tables in your Supabase project:
   
   ```sql
   -- Users table
   CREATE TABLE users (
     id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
     wallet_address TEXT UNIQUE NOT NULL,
     username TEXT,
     avatar_url TEXT,
     bio TEXT,
     created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
   );

   -- Watch history table
   CREATE TABLE watch_history (
     id SERIAL PRIMARY KEY,
     user_wallet TEXT NOT NULL REFERENCES users(wallet_address),
     tmdb_id INTEGER NOT NULL,
     media_type TEXT NOT NULL,
     status TEXT DEFAULT 'watchlist',
     watched_at TIMESTAMP WITH TIME ZONE,
     on_chain BOOLEAN DEFAULT FALSE,
     tx_hash TEXT,
     created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
   );

   -- User stats table
   CREATE TABLE user_stats (
     wallet_address TEXT PRIMARY KEY REFERENCES users(wallet_address),
     total_watched INTEGER DEFAULT 0,
     movies_watched INTEGER DEFAULT 0,
     tv_watched INTEGER DEFAULT 0,
     on_chain_count INTEGER DEFAULT 0,
     badges_earned INTEGER DEFAULT 0,
     friend_count INTEGER DEFAULT 0
   );
   ```

5. **Run the development server**
   ```bash
   npm run dev
   ```
   
   Open [http://localhost:3000](http://localhost:3000)

## 📜 Smart Contract Deployment

### Compile contracts
```bash
npx hardhat compile
```

### Run tests
```bash
npx hardhat test
```

### Deploy to Sepolia
```bash
npx hardhat run scripts/deploy.js --network sepolia
```

After deployment, update the contract addresses in `.env.local`:
- `NEXT_PUBLIC_WATCHLIST_CONTRACT_ADDRESS`
- `NEXT_PUBLIC_BADGE_CONTRACT_ADDRESS`

### Verify on Etherscan
```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS> <CONSTRUCTOR_ARGS>
```

## 🎮 Usage

1. **Connect Wallet** - Click "Connect Wallet" to link your MetaMask
2. **Search Content** - Use the search bar to find movies or TV shows
3. **Add to Watchlist** - Click the + button on any movie card
4. **Mark as Watched** - Click the checkmark to log a watch
5. **Verify On-Chain** - Confirm the transaction to record on blockchain
6. **Earn Badges** - Complete milestones to unlock NFT badges
7. **Share Profile** - Share your verified watching history

## 🏆 Achievement Badges

| Badge | Requirement | Description |
|-------|-------------|-------------|
| 🎬 First Watch | 1 watch | Your first logged watch |
| 🔟 Enthusiast | 10 watches | Completed 10 watches |
| 💯 Century Club | 100 watches | 100 movies/shows watched |
| 🎥 Movie Buff | 50 movies | 50 movies watched |
| 📺 Series Addict | 25 TV shows | 25 TV series watched |
| 🌍 Explorer | 5 genres | Watch content from 5+ genres |
| 👥 Social | 10 friends | Connect with 10 friends |

## 🔧 Available Scripts

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint

# Smart Contracts
npx hardhat compile  # Compile contracts
npx hardhat test     # Run contract tests
npx hardhat node     # Start local node
```

## 🌐 Network Information

This dApp is configured for **Sepolia Testnet**:
- Chain ID: 11155111
- Currency: SepoliaETH
- Block Explorer: https://sepolia.etherscan.io

Get test ETH from:
- [Sepolia Faucet](https://sepoliafaucet.com)
- [Alchemy Faucet](https://sepoliafaucet.com)

## 📄 License

MIT License - feel free to use this project for learning or your portfolio!

## 🙏 Acknowledgments

- [TMDB](https://www.themoviedb.org/) for movie data API
- [OpenZeppelin](https://openzeppelin.com/) for secure contract libraries
- [Alchemy](https://www.alchemy.com/) for blockchain infrastructure

---

Built with ❤️ for BCA Portfolio Project
