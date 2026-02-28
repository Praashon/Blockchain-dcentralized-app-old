/**
 * Mint Badge Script
 * 
 * Utility script to manually mint achievement badges for testing
 * 
 * Usage:
 * npx hardhat run scripts/mint-badge.js --network sepolia
 */

const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

// Badge types enum (must match contract)
const BadgeType = {
  FIRST_WATCH: 0,
  BINGE_MASTER: 1,
  CENTURY_CLUB: 2,
  SERIES_CHAMPION: 3,
  GENRE_EXPERT: 4,
  MOVIE_BUFF: 5,
  CRITIC: 6,
  EARLY_ADOPTER: 7,
  SOCIAL_BUTTERFLY: 8,
  REWATCHER: 9,
};

async function main() {
  console.log("🎖️  Badge Minting Script\n");

  // Load deployment info
  const deploymentsPath = path.join(
    __dirname,
    "..",
    "deployments",
    `${hre.network.name}.json`
  );

  if (!fs.existsSync(deploymentsPath)) {
    console.error("❌ No deployment found for network:", hre.network.name);
    console.error("   Please deploy contracts first using: npm run deploy");
    process.exit(1);
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentsPath, "utf8"));
  const badgeAddress = deployment.contracts.AchievementBadge;

  console.log("📍 Badge Contract Address:", badgeAddress);

  // Get contract instance
  const AchievementBadge = await hre.ethers.getContractFactory("AchievementBadge");
  const badge = AchievementBadge.attach(badgeAddress);

  // Get signer
  const [signer] = await hre.ethers.getSigners();
  console.log("👤 Minting from account:", signer.address);

  // ============================================================
  // Configuration - Change these values for different badges
  // ============================================================
  
  // Address to receive the badge (change this to target user)
  const recipientAddress = process.env.RECIPIENT_ADDRESS || signer.address;
  
  // Badge type to mint (change this to mint different badges)
  const badgeTypeToMint = BadgeType.FIRST_WATCH;
  
  // Custom token URI (optional - leave empty for default)
  const customTokenURI = "";

  // ============================================================
  // Check if user already has this badge
  // ============================================================
  const hasBadge = await badge.hasBadge(recipientAddress, badgeTypeToMint);
  
  if (hasBadge) {
    console.log("\n⚠️  User already has this badge type!");
    const badgeInfo = await badge.getBadgeInfo(badgeTypeToMint);
    console.log(`   Badge: ${badgeInfo.name}`);
    process.exit(0);
  }

  // ============================================================
  // Mint the badge
  // ============================================================
  console.log("\n🔄 Minting badge...");
  
  const tx = await badge.mintBadge(
    recipientAddress,
    badgeTypeToMint,
    customTokenURI
  );
  
  console.log("📝 Transaction hash:", tx.hash);
  
  // Wait for confirmation
  const receipt = await tx.wait();
  console.log("✅ Transaction confirmed in block:", receipt.blockNumber);

  // Get the minted token ID from events
  const mintEvent = receipt.logs.find(
    (log) => log.fragment?.name === "BadgeMinted"
  );
  
  if (mintEvent) {
    const tokenId = mintEvent.args.tokenId;
    console.log("\n🎉 Badge minted successfully!");
    console.log("   Token ID:", tokenId.toString());
    console.log("   Recipient:", recipientAddress);
    
    // Get badge info
    const badgeInfo = await badge.getBadgeInfo(badgeTypeToMint);
    console.log("   Badge Name:", badgeInfo.name);
    console.log("   Description:", badgeInfo.description);
  }

  // Show user's total badges
  const totalBadges = await badge.getUserBadgeCount(recipientAddress);
  console.log("\n📊 User's total badges:", totalBadges.toString());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Minting failed:", error);
    process.exit(1);
  });
