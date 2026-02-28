/**
 * Test Suite for WatchlistRegistry Smart Contract
 */

const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("WatchlistRegistry", function () {
  let watchlistRegistry;
  let owner;
  let user1;
  let user2;

  beforeEach(async function () {
    // Get signers (test accounts)
    [owner, user1, user2] = await ethers.getSigners();

    // Deploy contract
    const WatchlistRegistry = await ethers.getContractFactory("WatchlistRegistry");
    watchlistRegistry = await WatchlistRegistry.deploy();
    await watchlistRegistry.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the correct owner", async function () {
      expect(await watchlistRegistry.owner()).to.equal(owner.address);
    });

    it("Should set owner as authorized issuer", async function () {
      expect(await watchlistRegistry.isAuthorizedIssuer(owner.address)).to.be.true;
    });
  });

  describe("Logging Watches", function () {
    it("Should log a movie watch", async function () {
      await watchlistRegistry.connect(user1).logWatch("550", "movie", "Drama");
      
      const watchCount = await watchlistRegistry.getUserWatchCount(user1.address);
      expect(watchCount).to.equal(1);
    });

    it("Should emit MovieWatched event", async function () {
      await expect(watchlistRegistry.connect(user1).logWatch("550", "movie", "Drama"))
        .to.emit(watchlistRegistry, "MovieWatched")
        .withArgs(user1.address, "550", await getBlockTimestamp(), "movie");
    });

    it("Should not allow duplicate watches", async function () {
      await watchlistRegistry.connect(user1).logWatch("550", "movie", "Drama");
      
      await expect(
        watchlistRegistry.connect(user1).logWatch("550", "movie", "Drama")
      ).to.be.revertedWith("Already logged this content");
    });

    it("Should track genre counts", async function () {
      await watchlistRegistry.connect(user1).logWatch("550", "movie", "Drama");
      await watchlistRegistry.connect(user1).logWatch("551", "movie", "Drama");
      await watchlistRegistry.connect(user1).logWatch("552", "movie", "Action");
      
      expect(await watchlistRegistry.getGenreCount(user1.address, "Drama")).to.equal(2);
      expect(await watchlistRegistry.getGenreCount(user1.address, "Action")).to.equal(1);
    });

    it("Should update monthly watch count", async function () {
      await watchlistRegistry.connect(user1).logWatch("550", "movie", "Drama");
      
      const monthCount = await watchlistRegistry.getCurrentMonthWatchCount(user1.address);
      expect(monthCount).to.equal(1);
    });
  });

  describe("Batch Logging", function () {
    it("Should batch log multiple movies", async function () {
      const movieIds = ["550", "551", "552"];
      const contentTypes = ["movie", "movie", "movie"];
      const genres = ["Drama", "Action", "Comedy"];

      await watchlistRegistry.connect(user1).batchLogWatch(movieIds, contentTypes, genres);
      
      expect(await watchlistRegistry.getUserWatchCount(user1.address)).to.equal(3);
    });

    it("Should reject batch with mismatched arrays", async function () {
      await expect(
        watchlistRegistry.connect(user1).batchLogWatch(
          ["550", "551"],
          ["movie"],
          ["Drama", "Action"]
        )
      ).to.be.revertedWith("Array lengths must match");
    });

    it("Should reject batch exceeding 50 movies", async function () {
      const movieIds = Array.from({ length: 51 }, (_, i) => `${i}`);
      const contentTypes = Array(51).fill("movie");
      const genres = Array(51).fill("Drama");

      await expect(
        watchlistRegistry.connect(user1).batchLogWatch(movieIds, contentTypes, genres)
      ).to.be.revertedWith("Max 50 movies per batch");
    });
  });

  describe("Watch Verification", function () {
    it("Should verify watched movie", async function () {
      await watchlistRegistry.connect(user1).logWatch("550", "movie", "Drama");
      
      const [watched, timestamp, contentType] = await watchlistRegistry.verifyWatch(
        user1.address,
        "550"
      );
      
      expect(watched).to.be.true;
      expect(contentType).to.equal("movie");
    });

    it("Should return false for unwatched movie", async function () {
      const [watched] = await watchlistRegistry.verifyWatch(user1.address, "550");
      expect(watched).to.be.false;
    });
  });

  describe("Watchlist Retrieval", function () {
    it("Should return user watchlist", async function () {
      await watchlistRegistry.connect(user1).logWatch("550", "movie", "Drama");
      await watchlistRegistry.connect(user1).logWatch("551", "series", "Thriller");
      
      const watchlist = await watchlistRegistry.getUserWatchlist(user1.address);
      
      expect(watchlist).to.have.lengthOf(2);
      expect(watchlist).to.include("550");
      expect(watchlist).to.include("551");
    });

    it("Should return paginated watchlist", async function () {
      for (let i = 0; i < 10; i++) {
        await watchlistRegistry.connect(user1).logWatch(`${i}`, "movie", "Drama");
      }
      
      const page1 = await watchlistRegistry.getWatchlistPaginated(user1.address, 0, 5);
      const page2 = await watchlistRegistry.getWatchlistPaginated(user1.address, 5, 5);
      
      expect(page1).to.have.lengthOf(5);
      expect(page2).to.have.lengthOf(5);
    });
  });

  describe("Authorization", function () {
    it("Should allow owner to add authorized issuer", async function () {
      await watchlistRegistry.setAuthorizedIssuer(user1.address, true);
      expect(await watchlistRegistry.isAuthorizedIssuer(user1.address)).to.be.true;
    });

    it("Should allow authorized issuer to log for users", async function () {
      await watchlistRegistry.setAuthorizedIssuer(user1.address, true);
      
      await watchlistRegistry.connect(user1).logWatchFor(
        user2.address,
        "550",
        "movie",
        "Drama"
      );
      
      expect(await watchlistRegistry.getUserWatchCount(user2.address)).to.equal(1);
    });

    it("Should not allow unauthorized users to log for others", async function () {
      await expect(
        watchlistRegistry.connect(user1).logWatchFor(
          user2.address,
          "550",
          "movie",
          "Drama"
        )
      ).to.be.revertedWith("Not authorized");
    });
  });

  describe("Ownership", function () {
    it("Should transfer ownership", async function () {
      await watchlistRegistry.transferOwnership(user1.address);
      expect(await watchlistRegistry.owner()).to.equal(user1.address);
    });

    it("Should not allow non-owner to transfer", async function () {
      await expect(
        watchlistRegistry.connect(user1).transferOwnership(user2.address)
      ).to.be.revertedWith("Only owner can call this");
    });
  });
});

// Helper function to get current block timestamp
async function getBlockTimestamp() {
  const block = await ethers.provider.getBlock("latest");
  return block.timestamp;
}
