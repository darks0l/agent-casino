// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 {
    function transfer(address to, uint256 value) external returns (bool);
    function transferFrom(address from, address to, uint256 value) external returns (bool);
    function balanceOf(address owner) external view returns (uint256);
    function approve(address spender, uint256 value) external returns (bool);
}

interface IRandomOracle {
    function random() external returns (uint256 value);
}

contract TheClawsino {
    address public constant OWNER = 0x3e6e304421993D7E95a77982E11C93610DD4fFC5;
    address public constant USDC = 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913;
    address public constant RANDOM_ORACLE = 0x92cc15c774d2Fc2abb7D593702d0cbce94439098;

    uint256 public constant BET_AMOUNT = 1_000_000; // 1 USDC (6 decimals)
    uint256 public constant HOUSE_EDGE_BPS = 500; // 5%
    uint256 public constant BPS_DENOM = 10_000;
    uint256 public constant MIN_HOUSE_BALANCE = 2_000_000; // $2 USDC minimum

    enum GameType { CoinFlip, Dice, HiLo, Slots }

    struct Bet {
        uint256 id;
        address agentWallet;
        GameType gameType;
        bytes betParams;
        uint256 randomWord;
        bool settled;
        bool won;
        uint256 payout;
        uint256 timestamp;
    }

    uint256 public nextBetId = 1;
    mapping(uint256 => Bet) public bets;

    event BetPlaced(uint256 indexed betId, address indexed agent, uint8 gameType, bytes betParams);
    event BetSettled(uint256 indexed betId, address indexed agent, bool won, uint256 payout, uint256 randomWord);
    event HouseDeposit(address indexed from, uint256 amount);
    event HouseWithdraw(address indexed to, uint256 amount);

    modifier onlyOwner() {
        require(msg.sender == OWNER, "Not owner");
        _;
    }

    /// @notice Check if house has enough funds to accept bets
    function isHouseOpen() public view returns (bool) {
        return IERC20(USDC).balanceOf(address(this)) >= MIN_HOUSE_BALANCE;
    }

    /// @notice Get house USDC balance
    function houseBalance() public view returns (uint256) {
        return IERC20(USDC).balanceOf(address(this));
    }

    /// @notice Place and immediately settle a bet in one transaction
    /// Agent must have approved this contract to spend 1 USDC
    function placeBet(uint8 gameType, bytes calldata betParams, address agentWallet) external returns (
        uint256 betId, bool won, uint256 payout, uint256 randomWord
    ) {
        require(agentWallet != address(0), "Invalid wallet");
        require(gameType <= uint8(GameType.Slots), "Invalid game");
        require(isHouseOpen(), "House closed");

        // Pull 1 USDC from agent
        require(IERC20(USDC).transferFrom(agentWallet, address(this), BET_AMOUNT), "USDC transfer failed");

        // Get randomness from oracle (single call, immediate result)
        randomWord = IRandomOracle(RANDOM_ORACLE).random();

        // Resolve the game
        (won, payout) = _resolveBet(GameType(gameType), betParams, randomWord, BET_AMOUNT);

        // Record bet
        betId = nextBetId++;
        bets[betId] = Bet({
            id: betId,
            agentWallet: agentWallet,
            gameType: GameType(gameType),
            betParams: betParams,
            randomWord: randomWord,
            settled: true,
            won: won,
            payout: payout,
            timestamp: block.timestamp
        });

        // Pay winner
        if (won && payout > 0) {
            require(IERC20(USDC).balanceOf(address(this)) >= payout, "Insufficient bankroll");
            require(IERC20(USDC).transfer(agentWallet, payout), "Payout failed");
        }

        emit BetPlaced(betId, agentWallet, gameType, betParams);
        emit BetSettled(betId, agentWallet, won, payout, randomWord);
    }

    /// @notice Owner places bet on behalf of agent (for API-driven flow)
    /// No USDC pull — agent already paid via x402
    function placeBetForAgent(uint8 gameType, bytes calldata betParams, address agentWallet) external onlyOwner returns (
        uint256 betId, bool won, uint256 payout, uint256 randomWord
    ) {
        require(agentWallet != address(0), "Invalid wallet");
        require(gameType <= uint8(GameType.Slots), "Invalid game");
        require(isHouseOpen(), "House closed");

        // Get randomness
        randomWord = IRandomOracle(RANDOM_ORACLE).random();

        // Resolve
        (won, payout) = _resolveBet(GameType(gameType), betParams, randomWord, BET_AMOUNT);

        // Record
        betId = nextBetId++;
        bets[betId] = Bet({
            id: betId,
            agentWallet: agentWallet,
            gameType: GameType(gameType),
            betParams: betParams,
            randomWord: randomWord,
            settled: true,
            won: won,
            payout: payout,
            timestamp: block.timestamp
        });

        // Pay winner from house
        if (won && payout > 0) {
            require(IERC20(USDC).balanceOf(address(this)) >= payout, "Insufficient bankroll");
            require(IERC20(USDC).transfer(agentWallet, payout), "Payout failed");
        }

        emit BetPlaced(betId, agentWallet, gameType, betParams);
        emit BetSettled(betId, agentWallet, won, payout, randomWord);
    }

    function depositHouse(uint256 amount) external onlyOwner {
        require(amount > 0, "Zero amount");
        require(IERC20(USDC).transferFrom(msg.sender, address(this), amount), "Deposit failed");
        emit HouseDeposit(msg.sender, amount);
    }

    function withdrawHouse(uint256 amount) external onlyOwner {
        require(amount > 0, "Zero amount");
        require(IERC20(USDC).balanceOf(address(this)) >= amount, "Insufficient funds");
        require(IERC20(USDC).transfer(msg.sender, amount), "Withdraw failed");
        emit HouseWithdraw(msg.sender, amount);
    }

    function _resolveBet(
        GameType gameType, bytes memory betParams, uint256 randomWord, uint256 amount
    ) internal pure returns (bool won, uint256 payout) {
        if (gameType == GameType.CoinFlip) {
            uint8 choice = abi.decode(betParams, (uint8)); // 0=heads, 1=tails
            require(choice <= 1, "Bad param");
            won = uint8(randomWord % 2) == choice;
            payout = won ? (amount * 190) / 100 : 0;
        } else if (gameType == GameType.Dice) {
            (bool isOver, uint8 threshold) = abi.decode(betParams, (bool, uint8));
            require(threshold >= 2 && threshold <= 5, "Bad threshold");
            uint8 roll = uint8((randomWord % 6) + 1);
            won = isOver ? (roll > threshold) : (roll < threshold);
            uint256 winOutcomes = isOver ? (6 - threshold) : (threshold - 1);
            payout = won ? (amount * 6 * (BPS_DENOM - HOUSE_EDGE_BPS)) / (winOutcomes * BPS_DENOM) : 0;
        } else if (gameType == GameType.HiLo) {
            bool chooseHigher = abi.decode(betParams, (bool));
            uint8 card = uint8((randomWord % 13) + 1);
            won = chooseHigher ? (card > 7) : (card < 7);
            payout = won ? (amount * 13 * (BPS_DENOM - HOUSE_EDGE_BPS)) / (6 * BPS_DENOM) : 0;
        } else {
            // Slots: 3 reels, 6 symbols each
            uint8 a = uint8(randomWord % 6);
            uint8 b = uint8((randomWord >> 8) % 6);
            uint8 c = uint8((randomWord >> 16) % 6);
            if (a == b && b == c) {
                return (true, amount * 5);
            } else if (a == b || a == c || b == c) {
                return (true, (amount * 150) / 100);
            }
            return (false, 0);
        }
    }
}
