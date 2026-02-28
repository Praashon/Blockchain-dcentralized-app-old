// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title AchievementBadge
 * @author Decentralized Watchlist dApp
 * @notice ERC-721 NFT contract for minting achievement badges
 * @dev Implements NFT badges that users earn for viewing milestones
 * 
 * KEY CONCEPTS FOR BEGINNERS:
 * - ERC-721: The standard for NFTs (Non-Fungible Tokens) on Ethereum
 * - OpenZeppelin: A library of secure, audited smart contracts
 * - tokenURI: A link to metadata (image, name, description) stored off-chain
 * - Ownable: Only the contract owner can perform certain actions
 */

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract AchievementBadge is ERC721, ERC721URIStorage, ERC721Enumerable, Ownable {
    
    // ============================================================
    // DATA STRUCTURES
    // ============================================================
    
    /**
     * @notice Enum representing all possible badge types
     * @dev Each badge has specific earning criteria
     * 
     * FIRST_WATCH      - First movie/series logged (1 watch)
     * BINGE_MASTER     - Watched 10 movies in a single month
     * CENTURY_CLUB     - Watched 100 movies total
     * SERIES_CHAMPION  - Completed a full series
     * GENRE_EXPERT     - Watched 20+ movies in one genre
     * MOVIE_BUFF       - Watched 500+ movies total
     * CRITIC           - Written 50+ reviews
     * EARLY_ADOPTER    - Joined during beta period
     * SOCIAL_BUTTERFLY - Added 10+ friends
     * REWATCHER        - Rewatched 10 movies
     */
    enum BadgeType {
        FIRST_WATCH,       // 0
        BINGE_MASTER,      // 1
        CENTURY_CLUB,      // 2
        SERIES_CHAMPION,   // 3
        GENRE_EXPERT,      // 4
        MOVIE_BUFF,        // 5
        CRITIC,            // 6
        EARLY_ADOPTER,     // 7
        SOCIAL_BUTTERFLY,  // 8
        REWATCHER          // 9
    }
    
    /**
     * @notice Struct containing badge metadata
     */
    struct Badge {
        BadgeType badgeType;    // Type of the badge
        uint256 earnedAt;       // When it was earned (timestamp)
        string metadata;        // Additional metadata (JSON or IPFS hash)
        address originalOwner;  // Who originally earned this badge
    }
    
    /**
     * @notice Badge type information for display
     */
    struct BadgeInfo {
        string name;            // Display name
        string description;     // Badge description
        string imageURI;        // Badge image URI
        uint256 threshold;      // Threshold to earn (if applicable)
    }
    
    // ============================================================
    // STATE VARIABLES
    // ============================================================
    
    /// @notice Current token ID counter
    uint256 private _tokenIdCounter;
    
    /// @notice Token ID => Badge details
    mapping(uint256 => Badge) public badges;
    
    /// @notice User address => BadgeType => has earned
    mapping(address => mapping(BadgeType => bool)) public userBadges;
    
    /// @notice User address => BadgeType => token ID
    mapping(address => mapping(BadgeType => uint256)) public userBadgeTokens;
    
    /// @notice BadgeType => BadgeInfo (metadata)
    mapping(BadgeType => BadgeInfo) public badgeInfos;
    
    /// @notice Addresses authorized to mint badges
    mapping(address => bool) public authorizedMinters;
    
    /// @notice Base URI for token metadata
    string public baseTokenURI;
    
    // ============================================================
    // EVENTS
    // ============================================================
    
    /**
     * @notice Emitted when a badge is minted
     */
    event BadgeMinted(
        address indexed user, 
        uint256 indexed tokenId, 
        BadgeType badgeType,
        uint256 timestamp
    );
    
    /**
     * @notice Emitted when badge info is updated
     */
    event BadgeInfoUpdated(BadgeType indexed badgeType);
    
    /**
     * @notice Emitted when a minter is added/removed
     */
    event MinterUpdated(address indexed minter, bool authorized);
    
    // ============================================================
    // MODIFIERS
    // ============================================================
    
    /**
     * @notice Only authorized minters can call
     */
    modifier onlyMinter() {
        require(
            authorizedMinters[msg.sender] || msg.sender == owner(),
            "Not authorized to mint"
        );
        _;
    }
    
    // ============================================================
    // CONSTRUCTOR
    // ============================================================
    
    /**
     * @notice Initialize the NFT contract
     * @dev Sets up badge name, symbol, and default badge info
     */
    constructor() 
        ERC721("WatchlistBadge", "WBADGE") 
        Ownable(msg.sender)
    {
        // Initialize badge metadata
        _initializeBadgeInfo();
        
        // Owner is an authorized minter by default
        authorizedMinters[msg.sender] = true;
        
        // Start token IDs at 1
        _tokenIdCounter = 1;
    }
    
    /**
     * @notice Sets up default badge information
     * @dev Called once in constructor
     */
    function _initializeBadgeInfo() internal {
        badgeInfos[BadgeType.FIRST_WATCH] = BadgeInfo({
            name: "First Watch",
            description: "Watched your very first movie on the platform!",
            imageURI: "ipfs://QmFirstWatch",
            threshold: 1
        });
        
        badgeInfos[BadgeType.BINGE_MASTER] = BadgeInfo({
            name: "Binge Master",
            description: "Watched 10 movies in a single month!",
            imageURI: "ipfs://QmBingeMaster",
            threshold: 10
        });
        
        badgeInfos[BadgeType.CENTURY_CLUB] = BadgeInfo({
            name: "Century Club",
            description: "Watched 100 movies total!",
            imageURI: "ipfs://QmCenturyClub",
            threshold: 100
        });
        
        badgeInfos[BadgeType.SERIES_CHAMPION] = BadgeInfo({
            name: "Series Champion",
            description: "Completed a full TV series!",
            imageURI: "ipfs://QmSeriesChampion",
            threshold: 1
        });
        
        badgeInfos[BadgeType.GENRE_EXPERT] = BadgeInfo({
            name: "Genre Expert",
            description: "Watched 20+ movies in a single genre!",
            imageURI: "ipfs://QmGenreExpert",
            threshold: 20
        });
        
        badgeInfos[BadgeType.MOVIE_BUFF] = BadgeInfo({
            name: "Movie Buff",
            description: "Watched 500+ movies!",
            imageURI: "ipfs://QmMovieBuff",
            threshold: 500
        });
        
        badgeInfos[BadgeType.CRITIC] = BadgeInfo({
            name: "Critic",
            description: "Written 50+ reviews!",
            imageURI: "ipfs://QmCritic",
            threshold: 50
        });
        
        badgeInfos[BadgeType.EARLY_ADOPTER] = BadgeInfo({
            name: "Early Adopter",
            description: "Joined during the beta period!",
            imageURI: "ipfs://QmEarlyAdopter",
            threshold: 0
        });
        
        badgeInfos[BadgeType.SOCIAL_BUTTERFLY] = BadgeInfo({
            name: "Social Butterfly",
            description: "Added 10+ friends!",
            imageURI: "ipfs://QmSocialButterfly",
            threshold: 10
        });
        
        badgeInfos[BadgeType.REWATCHER] = BadgeInfo({
            name: "Rewatcher",
            description: "Rewatched 10 movies!",
            imageURI: "ipfs://QmRewatcher",
            threshold: 10
        });
    }
    
    // ============================================================
    // MINTING FUNCTIONS
    // ============================================================
    
    /**
     * @notice Mint a badge for a user
     * @dev Only authorized minters can call this
     * @param _user The recipient address
     * @param _badgeType The type of badge to mint
     * @param _tokenURI Custom metadata URI (optional, can be empty)
     * @return The new token ID
     */
    function mintBadge(
        address _user,
        BadgeType _badgeType,
        string memory _tokenURI
    ) public onlyMinter returns (uint256) {
        // Check user doesn't already have this badge type
        require(
            !userBadges[_user][_badgeType], 
            "User already has this badge"
        );
        
        // Get next token ID
        uint256 newTokenId = _tokenIdCounter;
        _tokenIdCounter++;
        
        // Mint the NFT
        _safeMint(_user, newTokenId);
        
        // Set token URI if provided, otherwise use default
        if (bytes(_tokenURI).length > 0) {
            _setTokenURI(newTokenId, _tokenURI);
        } else {
            _setTokenURI(newTokenId, badgeInfos[_badgeType].imageURI);
        }
        
        // Store badge details
        badges[newTokenId] = Badge({
            badgeType: _badgeType,
            earnedAt: block.timestamp,
            metadata: _tokenURI,
            originalOwner: _user
        });
        
        // Mark user as having this badge
        userBadges[_user][_badgeType] = true;
        userBadgeTokens[_user][_badgeType] = newTokenId;
        
        emit BadgeMinted(_user, newTokenId, _badgeType, block.timestamp);
        
        return newTokenId;
    }
    
    /**
     * @notice Batch mint multiple badges for a user
     * @dev Useful for users who earn multiple badges at once
     * @param _user The recipient
     * @param _badgeTypes Array of badge types to mint
     */
    function batchMintBadges(
        address _user,
        BadgeType[] memory _badgeTypes
    ) public onlyMinter {
        require(_badgeTypes.length <= 10, "Max 10 badges per batch");
        
        for (uint256 i = 0; i < _badgeTypes.length; i++) {
            if (!userBadges[_user][_badgeTypes[i]]) {
                mintBadge(_user, _badgeTypes[i], "");
            }
        }
    }
    
    // ============================================================
    // VIEW FUNCTIONS
    // ============================================================
    
    /**
     * @notice Check if user has a specific badge
     * @param _user The wallet address
     * @param _badgeType The badge type to check
     * @return Whether the user has this badge
     */
    function hasBadge(
        address _user, 
        BadgeType _badgeType
    ) public view returns (bool) {
        return userBadges[_user][_badgeType];
    }
    
    /**
     * @notice Get all badges owned by a user
     * @param _user The wallet address
     * @return Array of token IDs owned by user
     */
    function getUserBadges(address _user) public view returns (uint256[] memory) {
        uint256 balance = balanceOf(_user);
        uint256[] memory badgeIds = new uint256[](balance);
        
        for (uint256 i = 0; i < balance; i++) {
            badgeIds[i] = tokenOfOwnerByIndex(_user, i);
        }
        
        return badgeIds;
    }
    
    /**
     * @notice Get detailed info about all badges a user has
     * @param _user The wallet address
     * @return badgeTypes Array of badge types
     * @return earnedTimes Array of timestamps when each was earned
     */
    function getUserBadgeDetails(address _user) 
        public 
        view 
        returns (
            BadgeType[] memory badgeTypes,
            uint256[] memory earnedTimes
        ) 
    {
        uint256 balance = balanceOf(_user);
        badgeTypes = new BadgeType[](balance);
        earnedTimes = new uint256[](balance);
        
        for (uint256 i = 0; i < balance; i++) {
            uint256 tokenId = tokenOfOwnerByIndex(_user, i);
            Badge memory badge = badges[tokenId];
            badgeTypes[i] = badge.badgeType;
            earnedTimes[i] = badge.earnedAt;
        }
        
        return (badgeTypes, earnedTimes);
    }
    
    /**
     * @notice Get badge info by type
     * @param _badgeType The badge type
     * @return Badge metadata
     */
    function getBadgeInfo(BadgeType _badgeType) 
        public 
        view 
        returns (BadgeInfo memory) 
    {
        return badgeInfos[_badgeType];
    }
    
    /**
     * @notice Get badge details by token ID
     * @param _tokenId The NFT token ID
     * @return Badge struct
     */
    function getBadgeByTokenId(uint256 _tokenId) 
        public 
        view 
        returns (Badge memory) 
    {
        require(_tokenId > 0 && _tokenId < _tokenIdCounter, "Invalid token ID");
        return badges[_tokenId];
    }
    
    /**
     * @notice Get total number of badges minted
     * @return Current count
     */
    function getTotalBadgesMinted() public view returns (uint256) {
        return _tokenIdCounter - 1;
    }
    
    /**
     * @notice Get user's badge count
     * @param _user The wallet address
     * @return Number of badges owned
     */
    function getUserBadgeCount(address _user) public view returns (uint256) {
        return balanceOf(_user);
    }
    
    /**
     * @notice Check which badge types a user is missing
     * @param _user The wallet address
     * @return Array of badge types not yet earned
     */
    function getMissingBadges(address _user) 
        public 
        view 
        returns (BadgeType[] memory) 
    {
        uint256 count = 0;
        
        // First pass: count missing badges
        for (uint256 i = 0; i <= uint256(BadgeType.REWATCHER); i++) {
            if (!userBadges[_user][BadgeType(i)]) {
                count++;
            }
        }
        
        // Second pass: populate array
        BadgeType[] memory missing = new BadgeType[](count);
        uint256 index = 0;
        for (uint256 i = 0; i <= uint256(BadgeType.REWATCHER); i++) {
            if (!userBadges[_user][BadgeType(i)]) {
                missing[index] = BadgeType(i);
                index++;
            }
        }
        
        return missing;
    }
    
    // ============================================================
    // ADMIN FUNCTIONS
    // ============================================================
    
    /**
     * @notice Update badge info
     * @param _badgeType The badge type to update
     * @param _name New name
     * @param _description New description
     * @param _imageURI New image URI
     * @param _threshold New threshold
     */
    function updateBadgeInfo(
        BadgeType _badgeType,
        string memory _name,
        string memory _description,
        string memory _imageURI,
        uint256 _threshold
    ) public onlyOwner {
        badgeInfos[_badgeType] = BadgeInfo({
            name: _name,
            description: _description,
            imageURI: _imageURI,
            threshold: _threshold
        });
        
        emit BadgeInfoUpdated(_badgeType);
    }
    
    /**
     * @notice Add or remove an authorized minter
     * @param _minter The address to update
     * @param _authorized Whether to authorize
     */
    function setAuthorizedMinter(
        address _minter, 
        bool _authorized
    ) public onlyOwner {
        authorizedMinters[_minter] = _authorized;
        emit MinterUpdated(_minter, _authorized);
    }
    
    /**
     * @notice Set base URI for all tokens
     * @param _baseURI New base URI
     */
    function setBaseURI(string memory _baseURI) public onlyOwner {
        baseTokenURI = _baseURI;
    }
    
    // ============================================================
    // OVERRIDE FUNCTIONS (Required for multiple inheritance)
    // ============================================================
    
    function _update(
        address to,
        uint256 tokenId,
        address auth
    ) internal override(ERC721, ERC721Enumerable) returns (address) {
        return super._update(to, tokenId, auth);
    }

    function _increaseBalance(
        address account,
        uint128 value
    ) internal override(ERC721, ERC721Enumerable) {
        super._increaseBalance(account, value);
    }

    function tokenURI(uint256 tokenId) 
        public 
        view 
        override(ERC721, ERC721URIStorage) 
        returns (string memory) 
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721Enumerable, ERC721URIStorage)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
