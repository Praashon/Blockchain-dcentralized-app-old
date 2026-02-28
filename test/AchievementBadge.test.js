/**
 * Test Suite for AchievementBadge NFT Smart Contract
 */

const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("AchievementBadge", function () {
  let achievementBadge;
  let owner;
  let user1;
  let user2;
  let minter;

  // Badge types enum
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

  beforeEach(async function () {
    [owner, user1, user2, minter] = await ethers.getSigners();

    const AchievementBadge = await ethers.getContractFactory("AchievementBadge");
    achievementBadge = await AchievementBadge.deploy();
    await achievementBadge.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the correct name and symbol", async function () {
      expect(await achievementBadge.name()).to.equal("WatchlistBadge");
      expect(await achievementBadge.symbol()).to.equal("WBADGE");
    });

    it("Should set deployer as owner", async function () {
      expect(await achievementBadge.owner()).to.equal(owner.address);
    });

    it("Should set owner as authorized minter", async function () {
      expect(await achievementBadge.authorizedMinters(owner.address)).to.be.true;
    });

    it("Should initialize badge info", async function () {
      const firstWatchInfo = await achievementBadge.getBadgeInfo(BadgeType.FIRST_WATCH);
      expect(firstWatchInfo.name).to.equal("First Watch");
      expect(firstWatchInfo.threshold).to.equal(1);
    });
  });

  describe("Minting", function () {
    it("Should mint a badge for a user", async function () {
      await achievementBadge.mintBadge(user1.address, BadgeType.FIRST_WATCH, "");
      
      expect(await achievementBadge.balanceOf(user1.address)).to.equal(1);
      expect(await achievementBadge.hasBadge(user1.address, BadgeType.FIRST_WATCH)).to.be.true;
    });

    it("Should emit BadgeMinted event", async function () {
      await expect(achievementBadge.mintBadge(user1.address, BadgeType.FIRST_WATCH, ""))
        .to.emit(achievementBadge, "BadgeMinted")
        .withArgs(user1.address, 1, BadgeType.FIRST_WATCH, await getBlockTimestamp());
    });

    it("Should not allow duplicate badge types for same user", async function () {
      await achievementBadge.mintBadge(user1.address, BadgeType.FIRST_WATCH, "");
      
      await expect(
        achievementBadge.mintBadge(user1.address, BadgeType.FIRST_WATCH, "")
      ).to.be.revertedWith("User already has this badge");
    });

    it("Should allow same badge type for different users", async function () {
      await achievementBadge.mintBadge(user1.address, BadgeType.FIRST_WATCH, "");
      await achievementBadge.mintBadge(user2.address, BadgeType.FIRST_WATCH, "");
      
      expect(await achievementBadge.hasBadge(user1.address, BadgeType.FIRST_WATCH)).to.be.true;
      expect(await achievementBadge.hasBadge(user2.address, BadgeType.FIRST_WATCH)).to.be.true;
    });

    it("Should allow multiple badge types for same user", async function () {
      await achievementBadge.mintBadge(user1.address, BadgeType.FIRST_WATCH, "");
      await achievementBadge.mintBadge(user1.address, BadgeType.BINGE_MASTER, "");
      
      expect(await achievementBadge.balanceOf(user1.address)).to.equal(2);
    });

    it("Should set custom token URI", async function () {
      const customURI = "ipfs://QmCustomURI";
      await achievementBadge.mintBadge(user1.address, BadgeType.FIRST_WATCH, customURI);
      
      expect(await achievementBadge.tokenURI(1)).to.equal(customURI);
    });
  });

  describe("Batch Minting", function () {
    it("Should batch mint multiple badges", async function () {
      const badgeTypes = [BadgeType.FIRST_WATCH, BadgeType.BINGE_MASTER, BadgeType.CENTURY_CLUB];
      
      await achievementBadge.batchMintBadges(user1.address, badgeTypes);
      
      expect(await achievementBadge.balanceOf(user1.address)).to.equal(3);
    });

    it("Should skip already owned badges in batch", async function () {
      await achievementBadge.mintBadge(user1.address, BadgeType.FIRST_WATCH, "");
      
      const badgeTypes = [BadgeType.FIRST_WATCH, BadgeType.BINGE_MASTER];
      await achievementBadge.batchMintBadges(user1.address, badgeTypes);
      
      expect(await achievementBadge.balanceOf(user1.address)).to.equal(2);
    });

    it("Should reject batch exceeding 10 badges", async function () {
      const badgeTypes = Array(11).fill(0).map((_, i) => i % 10);
      
      await expect(
        achievementBadge.batchMintBadges(user1.address, badgeTypes)
      ).to.be.revertedWith("Max 10 badges per batch");
    });
  });

  describe("Authorization", function () {
    it("Should allow owner to add minter", async function () {
      await achievementBadge.setAuthorizedMinter(minter.address, true);
      expect(await achievementBadge.authorizedMinters(minter.address)).to.be.true;
    });

    it("Should allow authorized minter to mint", async function () {
      await achievementBadge.setAuthorizedMinter(minter.address, true);
      
      await achievementBadge.connect(minter).mintBadge(
        user1.address,
        BadgeType.FIRST_WATCH,
        ""
      );
      
      expect(await achievementBadge.balanceOf(user1.address)).to.equal(1);
    });

    it("Should not allow unauthorized address to mint", async function () {
      await expect(
        achievementBadge.connect(user1).mintBadge(
          user2.address,
          BadgeType.FIRST_WATCH,
          ""
        )
      ).to.be.revertedWith("Not authorized to mint");
    });
  });

  describe("Badge Retrieval", function () {
    it("Should return user badges", async function () {
      await achievementBadge.mintBadge(user1.address, BadgeType.FIRST_WATCH, "");
      await achievementBadge.mintBadge(user1.address, BadgeType.BINGE_MASTER, "");
      
      const badges = await achievementBadge.getUserBadges(user1.address);
      
      expect(badges).to.have.lengthOf(2);
      expect(badges[0]).to.equal(1);
      expect(badges[1]).to.equal(2);
    });

    it("Should return badge details", async function () {
      await achievementBadge.mintBadge(user1.address, BadgeType.FIRST_WATCH, "");
      
      const [badgeTypes, earnedTimes] = await achievementBadge.getUserBadgeDetails(user1.address);
      
      expect(badgeTypes[0]).to.equal(BadgeType.FIRST_WATCH);
      expect(earnedTimes[0]).to.be.gt(0);
    });

    it("Should return missing badges", async function () {
      await achievementBadge.mintBadge(user1.address, BadgeType.FIRST_WATCH, "");
      
      const missing = await achievementBadge.getMissingBadges(user1.address);
      
      expect(missing).to.have.lengthOf(9); // 10 total - 1 earned = 9 missing
      expect(missing).to.not.include(BadgeType.FIRST_WATCH);
    });

    it("Should get badge by token ID", async function () {
      await achievementBadge.mintBadge(user1.address, BadgeType.FIRST_WATCH, "");
      
      const badge = await achievementBadge.getBadgeByTokenId(1);
      
      expect(badge.badgeType).to.equal(BadgeType.FIRST_WATCH);
      expect(badge.originalOwner).to.equal(user1.address);
    });
  });

  describe("Admin Functions", function () {
    it("Should update badge info", async function () {
      await achievementBadge.updateBadgeInfo(
        BadgeType.FIRST_WATCH,
        "Updated First Watch",
        "New description",
        "ipfs://QmNewImage",
        5
      );
      
      const info = await achievementBadge.getBadgeInfo(BadgeType.FIRST_WATCH);
      
      expect(info.name).to.equal("Updated First Watch");
      expect(info.description).to.equal("New description");
      expect(info.threshold).to.equal(5);
    });

    it("Should emit BadgeInfoUpdated event", async function () {
      await expect(
        achievementBadge.updateBadgeInfo(
          BadgeType.FIRST_WATCH,
          "Updated",
          "Desc",
          "uri",
          1
        )
      ).to.emit(achievementBadge, "BadgeInfoUpdated")
       .withArgs(BadgeType.FIRST_WATCH);
    });
  });

  describe("Statistics", function () {
    it("Should track total badges minted", async function () {
      await achievementBadge.mintBadge(user1.address, BadgeType.FIRST_WATCH, "");
      await achievementBadge.mintBadge(user2.address, BadgeType.FIRST_WATCH, "");
      
      expect(await achievementBadge.getTotalBadgesMinted()).to.equal(2);
    });

    it("Should track user badge count", async function () {
      await achievementBadge.mintBadge(user1.address, BadgeType.FIRST_WATCH, "");
      await achievementBadge.mintBadge(user1.address, BadgeType.BINGE_MASTER, "");
      
      expect(await achievementBadge.getUserBadgeCount(user1.address)).to.equal(2);
    });
  });
});

// Helper function
async function getBlockTimestamp() {
  const block = await ethers.provider.getBlock("latest");
  return block.timestamp;
}
