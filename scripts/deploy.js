/**
 * Deployment Script for Watchlist dApp Smart Contracts
 * 
 * Usage:
 * - Sepolia: npx hardhat run scripts/deploy.js --network sepolia
 */

import hre from "hardhat";
import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log("🚀 Starting deployment...\n");
  
  // Get network connection
  const connection = await hre.network.connect();
  
  // Create ethers provider from hardhat connection
  const provider = new ethers.BrowserProvider(connection.provider);
  
  // Get deployer signer
  const deployer = await provider.getSigner(0);
  const deployerAddress = await deployer.getAddress();
  console.log("📍 Deploying contracts with account:", deployerAddress);
  
  const balance = await provider.getBalance(deployerAddress);
  console.log("💰 Account balance:", ethers.formatEther(balance), "ETH\n");

  // Compile and get artifacts
  console.log("📝 Compiling contracts...\n");

  // Deploy WatchlistRegistry
  console.log("📝 Deploying WatchlistRegistry...");
  const watchlistArtifact = await hre.artifacts.readArtifact("WatchlistRegistry");
  
  const WatchlistFactory = new ethers.ContractFactory(
    watchlistArtifact.abi,
    watchlistArtifact.bytecode,
    deployer
  );
  
  const watchlistRegistry = await WatchlistFactory.deploy();
  await watchlistRegistry.waitForDeployment();
  
  const watchlistAddress = await watchlistRegistry.getAddress();
  console.log("✅ WatchlistRegistry deployed to:", watchlistAddress);

  // Deploy AchievementBadge
  console.log("\n🎖️  Deploying AchievementBadge...");
  const badgeArtifact = await hre.artifacts.readArtifact("AchievementBadge");
  
  const BadgeFactory = new ethers.ContractFactory(
    badgeArtifact.abi,
    badgeArtifact.bytecode,
    deployer
  );
  
  const achievementBadge = await BadgeFactory.deploy();
  await achievementBadge.waitForDeployment();
  
  const badgeAddress = await achievementBadge.getAddress();
  console.log("✅ AchievementBadge deployed to:", badgeAddress);

  // Save deployment addresses
  const deploymentInfo = {
    network: "sepolia",
    deployer: deployerAddress,
    timestamp: new Date().toISOString(),
    contracts: {
      WatchlistRegistry: watchlistAddress,
      AchievementBadge: badgeAddress,
    },
  };

  // Save to deployments folder
  const deploymentsDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }
  
  const deploymentPath = path.join(deploymentsDir, "sepolia.json");
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
  console.log(`\n📄 Deployment info saved to: ${deploymentPath}`);

  // Summary
  console.log("\n" + "=".repeat(60));
  console.log("🎉 DEPLOYMENT COMPLETE!");
  console.log("=".repeat(60));
  console.log("\nContract Addresses:");
  console.log(`  WatchlistRegistry: ${watchlistAddress}`);
  console.log(`  AchievementBadge:  ${badgeAddress}`);
  console.log("\n⚠️  Copy these to your .env.local:");
  console.log(`NEXT_PUBLIC_WATCHLIST_CONTRACT_ADDRESS=${watchlistAddress}`);
  console.log(`NEXT_PUBLIC_BADGE_CONTRACT_ADDRESS=${badgeAddress}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
