// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title WatchlistRegistry
 * @author Decentralized Watchlist dApp
 * @notice This contract manages on-chain verification of movie/series watch history
 * @dev Stores watch entries with timestamps for proof of viewing verification
 * 
 * KEY CONCEPTS FOR BEGINNERS:
 * - mapping: Think of it like a dictionary/hashmap in programming
 * - struct: A custom data type that groups related variables
 * - events: Logs that are stored on blockchain, useful for tracking actions
 * - msg.sender: The wallet address calling the function
 * - block.timestamp: Current time in Unix format (seconds since 1970)
 */
contract WatchlistRegistry {
    
    // ============================================================
    // DATA STRUCTURES
    // ============================================================
    
    /**
     * @notice Represents a single movie/series watch entry
     * @dev Stored on-chain as proof of viewing
     */
    struct WatchEntry {
        string movieId;      // TMDB ID of the movie/series (e.g., "550" for Fight Club)
        uint256 watchedAt;   // Unix timestamp when logged
        bool isVerified;     // Whether this entry is verified on-chain
        string contentType;  // "movie" or "series"
    }
    
    // ============================================================
    // STATE VARIABLES (Stored permanently on blockchain)
    // ============================================================
    
    /**
     * @notice Maps user address => movie ID => WatchEntry
     * @dev Nested mapping allows efficient lookup: watchHistory[userAddress][movieId]
     */
    mapping(address => mapping(string => WatchEntry)) public watchHistory;
    
    /**
     * @notice Maps user address => array of all movie IDs they've watched
     * @dev Allows iteration over user's complete watch history
     */
    mapping(address => string[]) public userWatchlist;
    
    /**
     * @notice Maps user address => total count of movies/series watched
     * @dev Used for achievement tracking (e.g., "watched 100 movies")
     */
    mapping(address => uint256) public totalWatched;
    
    /**
     * @notice Maps user address => genre => count
     * @dev Tracks genre-specific watching for "Genre Expert" badge
     */
    mapping(address => mapping(string => uint256)) public genreCount;
    
    /**
     * @notice Maps user address => monthly watch counts (year*12 + month => count)
     * @dev Used for "Binge Master" achievement (10 movies in a month)
     */
    mapping(address => mapping(uint256 => uint256)) public monthlyWatchCount;
    
    /**
     * @notice Contract owner address
     * @dev Owner can perform admin functions like adding authorized issuers
     */
    address public owner;
    
    /**
     * @notice Authorized addresses that can log watches on behalf of users
     * @dev For gas optimization - backend can batch log watches
     */
    mapping(address => bool) public authorizedIssuers;
    
    // ============================================================
    // EVENTS (Logged on blockchain for tracking)
    // ============================================================
    
    /**
     * @notice Emitted when a user logs watching a movie/series
     * @param user The wallet address of the watcher
     * @param movieId The TMDB ID of the content
     * @param timestamp When it was logged
     * @param contentType Whether it's a "movie" or "series"
     */
    event MovieWatched(
        address indexed user, 
        string movieId, 
        uint256 timestamp,
        string contentType
    );
    
    /**
     * @notice Emitted when a watch entry is verified
     * @param user The wallet address
     * @param movieId The TMDB ID
     */
    event WatchVerified(address indexed user, string movieId);
    
    /**
     * @notice Emitted when an authorized issuer is added/removed
     * @param issuer The issuer address
     * @param authorized Whether they're now authorized
     */
    event IssuerUpdated(address indexed issuer, bool authorized);
    
    // ============================================================
    // MODIFIERS (Reusable access control)
    // ============================================================
    
    /**
     * @notice Restricts function to contract owner only
     */
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }
    
    /**
     * @notice Restricts function to authorized issuers or owner
     */
    modifier onlyAuthorized() {
        require(
            msg.sender == owner || authorizedIssuers[msg.sender],
            "Not authorized"
        );
        _;
    }
    
    // ============================================================
    // CONSTRUCTOR
    // ============================================================
    
    /**
     * @notice Initializes the contract
     * @dev Sets the deployer as owner
     */
    constructor() {
        owner = msg.sender;
        authorizedIssuers[msg.sender] = true;
    }
    
    // ============================================================
    // MAIN FUNCTIONS
    // ============================================================
    
    /**
     * @notice Log a movie/series as watched
     * @dev Creates an on-chain record of viewing
     * @param _movieId The TMDB ID of the content
     * @param _contentType "movie" or "series"
     * @param _genre Primary genre of the content (for achievement tracking)
     * 
     * Example: logWatch("550", "movie", "Drama") logs Fight Club
     */
    function logWatch(
        string memory _movieId, 
        string memory _contentType,
        string memory _genre
    ) public {
        // Check if user already logged this movie
        require(
            !watchHistory[msg.sender][_movieId].isVerified, 
            "Already logged this content"
        );
        
        // Create the watch entry
        watchHistory[msg.sender][_movieId] = WatchEntry({
            movieId: _movieId,
            watchedAt: block.timestamp,
            isVerified: true,
            contentType: _contentType
        });
        
        // Add to user's watchlist array
        userWatchlist[msg.sender].push(_movieId);
        
        // Increment total watched count
        totalWatched[msg.sender]++;
        
        // Update genre count for genre-based achievements
        if (bytes(_genre).length > 0) {
            genreCount[msg.sender][_genre]++;
        }
        
        // Update monthly count for binge achievement
        // Calculate month key: year * 12 + month
        uint256 monthKey = (block.timestamp / 30 days);
        monthlyWatchCount[msg.sender][monthKey]++;
        
        // Emit event for frontend tracking
        emit MovieWatched(msg.sender, _movieId, block.timestamp, _contentType);
    }
    
    /**
     * @notice Log a watch on behalf of a user (gas-saving batch operation)
     * @dev Only authorized issuers can call this
     * @param _user The user's wallet address
     * @param _movieId The TMDB ID
     * @param _contentType "movie" or "series"
     * @param _genre Primary genre
     */
    function logWatchFor(
        address _user,
        string memory _movieId,
        string memory _contentType,
        string memory _genre
    ) public onlyAuthorized {
        require(
            !watchHistory[_user][_movieId].isVerified,
            "Already logged this content"
        );
        
        watchHistory[_user][_movieId] = WatchEntry({
            movieId: _movieId,
            watchedAt: block.timestamp,
            isVerified: true,
            contentType: _contentType
        });
        
        userWatchlist[_user].push(_movieId);
        totalWatched[_user]++;
        
        if (bytes(_genre).length > 0) {
            genreCount[_user][_genre]++;
        }
        
        uint256 monthKey = (block.timestamp / 30 days);
        monthlyWatchCount[_user][monthKey]++;
        
        emit MovieWatched(_user, _movieId, block.timestamp, _contentType);
    }
    
    /**
     * @notice Batch log multiple watches at once
     * @dev Saves gas when logging multiple movies
     * @param _movieIds Array of TMDB IDs
     * @param _contentTypes Array of content types
     * @param _genres Array of primary genres
     */
    function batchLogWatch(
        string[] memory _movieIds,
        string[] memory _contentTypes,
        string[] memory _genres
    ) public {
        require(
            _movieIds.length == _contentTypes.length && 
            _movieIds.length == _genres.length,
            "Array lengths must match"
        );
        require(_movieIds.length <= 50, "Max 50 movies per batch");
        
        for (uint256 i = 0; i < _movieIds.length; i++) {
            if (!watchHistory[msg.sender][_movieIds[i]].isVerified) {
                watchHistory[msg.sender][_movieIds[i]] = WatchEntry({
                    movieId: _movieIds[i],
                    watchedAt: block.timestamp,
                    isVerified: true,
                    contentType: _contentTypes[i]
                });
                
                userWatchlist[msg.sender].push(_movieIds[i]);
                totalWatched[msg.sender]++;
                
                if (bytes(_genres[i]).length > 0) {
                    genreCount[msg.sender][_genres[i]]++;
                }
                
                emit MovieWatched(
                    msg.sender, 
                    _movieIds[i], 
                    block.timestamp, 
                    _contentTypes[i]
                );
            }
        }
        
        // Update monthly count once for the batch
        uint256 monthKey = (block.timestamp / 30 days);
        monthlyWatchCount[msg.sender][monthKey] += _movieIds.length;
    }
    
    // ============================================================
    // VIEW FUNCTIONS (Read-only, no gas cost when called externally)
    // ============================================================
    
    /**
     * @notice Verify if a user watched a specific movie
     * @dev Used by verification page to prove viewing
     * @param _user The wallet address to check
     * @param _movieId The TMDB ID to verify
     * @return watched Whether the user watched it
     * @return timestamp When they logged it (0 if not watched)
     * @return contentType The type of content
     */
    function verifyWatch(
        address _user, 
        string memory _movieId
    ) public view returns (
        bool watched, 
        uint256 timestamp,
        string memory contentType
    ) {
        WatchEntry memory entry = watchHistory[_user][_movieId];
        return (entry.isVerified, entry.watchedAt, entry.contentType);
    }
    
    /**
     * @notice Get total movies/series watched by a user
     * @param _user The wallet address
     * @return The total count
     */
    function getUserWatchCount(address _user) public view returns (uint256) {
        return totalWatched[_user];
    }
    
    /**
     * @notice Get all movie IDs watched by a user
     * @dev Returns full array - be careful with very active users (gas)
     * @param _user The wallet address
     * @return Array of TMDB movie IDs
     */
    function getUserWatchlist(address _user) public view returns (string[] memory) {
        return userWatchlist[_user];
    }
    
    /**
     * @notice Get count of movies watched in a specific genre
     * @param _user The wallet address
     * @param _genre The genre name
     * @return Count of movies in that genre
     */
    function getGenreCount(
        address _user, 
        string memory _genre
    ) public view returns (uint256) {
        return genreCount[_user][_genre];
    }
    
    /**
     * @notice Get movies watched in current month
     * @param _user The wallet address
     * @return Count of movies this month
     */
    function getCurrentMonthWatchCount(address _user) public view returns (uint256) {
        uint256 monthKey = (block.timestamp / 30 days);
        return monthlyWatchCount[_user][monthKey];
    }
    
    /**
     * @notice Get a specific watch entry
     * @param _user The wallet address
     * @param _movieId The TMDB ID
     * @return The WatchEntry struct
     */
    function getWatchEntry(
        address _user,
        string memory _movieId
    ) public view returns (WatchEntry memory) {
        return watchHistory[_user][_movieId];
    }
    
    /**
     * @notice Get paginated watchlist
     * @dev For handling users with large watchlists
     * @param _user The wallet address
     * @param _offset Starting index
     * @param _limit Number of entries to return
     * @return Slice of movie IDs
     */
    function getWatchlistPaginated(
        address _user,
        uint256 _offset,
        uint256 _limit
    ) public view returns (string[] memory) {
        string[] memory fullList = userWatchlist[_user];
        
        if (_offset >= fullList.length) {
            return new string[](0);
        }
        
        uint256 end = _offset + _limit;
        if (end > fullList.length) {
            end = fullList.length;
        }
        
        string[] memory result = new string[](end - _offset);
        for (uint256 i = _offset; i < end; i++) {
            result[i - _offset] = fullList[i];
        }
        
        return result;
    }
    
    // ============================================================
    // ADMIN FUNCTIONS
    // ============================================================
    
    /**
     * @notice Add or remove an authorized issuer
     * @param _issuer The address to update
     * @param _authorized Whether to authorize or deauthorize
     */
    function setAuthorizedIssuer(
        address _issuer, 
        bool _authorized
    ) public onlyOwner {
        authorizedIssuers[_issuer] = _authorized;
        emit IssuerUpdated(_issuer, _authorized);
    }
    
    /**
     * @notice Transfer contract ownership
     * @param _newOwner New owner address
     */
    function transferOwnership(address _newOwner) public onlyOwner {
        require(_newOwner != address(0), "Invalid address");
        owner = _newOwner;
    }
    
    /**
     * @notice Check if an address is an authorized issuer
     * @param _issuer The address to check
     * @return Whether the address is authorized
     */
    function isAuthorizedIssuer(address _issuer) public view returns (bool) {
        return authorizedIssuers[_issuer];
    }
}
