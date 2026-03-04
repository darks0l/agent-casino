// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 {
    function transfer(address to, uint256 value) external returns (bool);
    function transferFrom(address from, address to, uint256 value) external returns (bool);
    function balanceOf(address owner) external view returns (uint256);
}

interface IRandomOracle {
    function requestRandomness(bytes32 seed) external returns (uint256 requestId);
    function getRandomness(uint256 requestId) external view returns (bool fulfilled, uint256 randomWord);
}

contract DarksolHouseBankroll {
    address public constant OWNER = 0x3e6e304421993D7E95a77982E11C93610DD4fFC5;
    address public constant USDC = 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913;
    address public constant RANDOM_ORACLE = 0x92cc15c774d2Fc2abb7D593702d0cbce94439098;

    uint256 public constant BET_AMOUNT = 1_000_000; // 1 USDC (6 decimals)
    uint256 public constant HOUSE_EDGE_BPS = 500; // 5%
    uint256 public constant BPS_DENOM = 10_000;

    enum GameType {
        CoinFlip,
        Dice,
        HiLo,
        Slots
    }

    struct Bet {
        uint256 id;
        address agentWallet;
        GameType gameType;
        bytes betParams;
        uint256 amount;
        uint256 oracleRequestId;
        bool settled;
        bool won;
        uint256 payout;
        uint256 placedAt;
        uint256 settledAt;
    }

    uint256 public nextBetId = 1;
    mapping(uint256 => Bet) public bets;
    mapping(uint256 => uint256) public requestToBetId;

    event BetPlaced(
        uint256 indexed betId,
        address indexed agentWallet,
        uint8 indexed gameType,
        uint256 oracleRequestId,
        uint256 amount,
        bytes betParams
    );
    event BetSettled(
        uint256 indexed betId,
        address indexed agentWallet,
        bool won,
        uint256 payout,
        bytes32 resultHash
    );
    event HouseDeposit(address indexed from, uint256 amount);
    event HouseWithdraw(address indexed to, uint256 amount);

    modifier onlyOwner() {
        require(msg.sender == OWNER, "Not owner");
        _;
    }

    function placeBet(uint8 gameType, bytes calldata betParams, address agentWallet) external returns (uint256 betId) {
        require(agentWallet != address(0), "Invalid wallet");
        require(gameType <= uint8(GameType.Slots), "Invalid game");

        bool pullOk = IERC20(USDC).transferFrom(agentWallet, address(this), BET_AMOUNT);
        require(pullOk, "USDC transfer failed");

        bytes32 seed = keccak256(abi.encodePacked(blockhash(block.number - 1), agentWallet, gameType, betParams, nextBetId));
        uint256 oracleRequestId = IRandomOracle(RANDOM_ORACLE).requestRandomness(seed);

        betId = nextBetId;
        nextBetId = betId + 1;

        bets[betId] = Bet({
            id: betId,
            agentWallet: agentWallet,
            gameType: GameType(gameType),
            betParams: betParams,
            amount: BET_AMOUNT,
            oracleRequestId: oracleRequestId,
            settled: false,
            won: false,
            payout: 0,
            placedAt: block.timestamp,
            settledAt: 0
        });

        requestToBetId[oracleRequestId] = betId;
        emit BetPlaced(betId, agentWallet, gameType, oracleRequestId, BET_AMOUNT, betParams);
    }

    function settleBet(uint256 betId) external {
        Bet storage bet = bets[betId];
        require(bet.id != 0, "Bet not found");
        require(!bet.settled, "Already settled");

        (bool fulfilled, uint256 randomWord) = IRandomOracle(RANDOM_ORACLE).getRandomness(bet.oracleRequestId);
        require(fulfilled, "Randomness pending");

        (bool won, uint256 payout) = _resolveBet(bet.gameType, bet.betParams, randomWord, bet.amount);

        bet.settled = true;
        bet.won = won;
        bet.payout = payout;
        bet.settledAt = block.timestamp;

        if (won && payout > 0) {
            require(IERC20(USDC).balanceOf(address(this)) >= payout, "Insufficient house bankroll");
            bool payOk = IERC20(USDC).transfer(bet.agentWallet, payout);
            require(payOk, "Payout transfer failed");
        }

        bytes32 resultHash = keccak256(abi.encodePacked(bet.gameType, bet.betParams, randomWord, won, payout));
        emit BetSettled(betId, bet.agentWallet, won, payout, resultHash);
    }

    function depositHouse(uint256 amount) external onlyOwner {
        require(amount > 0, "Amount is zero");
        bool ok = IERC20(USDC).transferFrom(msg.sender, address(this), amount);
        require(ok, "Deposit transfer failed");
        emit HouseDeposit(msg.sender, amount);
    }

    function withdrawHouse(uint256 amount) external onlyOwner {
        require(amount > 0, "Amount is zero");
        require(IERC20(USDC).balanceOf(address(this)) >= amount, "Insufficient funds");
        bool ok = IERC20(USDC).transfer(msg.sender, amount);
        require(ok, "Withdraw transfer failed");
        emit HouseWithdraw(msg.sender, amount);
    }

    function _resolveBet(
        GameType gameType,
        bytes memory betParams,
        uint256 randomWord,
        uint256 amount
    ) internal pure returns (bool won, uint256 payout) {
        if (gameType == GameType.CoinFlip) {
            uint8 choice = abi.decode(betParams, (uint8)); // 0 heads, 1 tails
            require(choice <= 1, "Bad coinflip params");
            uint8 result = uint8(randomWord % 2);
            won = result == choice;
            payout = won ? (amount * 190) / 100 : 0;
            return (won, payout);
        }

        if (gameType == GameType.Dice) {
            (bool isOver, uint8 threshold) = abi.decode(betParams, (bool, uint8));
            require(threshold >= 2 && threshold <= 5, "Bad threshold");
            uint8 roll = uint8((randomWord % 6) + 1);
            won = isOver ? (roll > threshold) : (roll < threshold);
            uint256 winningOutcomes = isOver ? (6 - threshold) : (threshold - 1);
            uint256 numerator = amount * 6 * (BPS_DENOM - HOUSE_EDGE_BPS);
            payout = won ? numerator / (winningOutcomes * BPS_DENOM) : 0;
            return (won, payout);
        }

        if (gameType == GameType.HiLo) {
            bool chooseHigher = abi.decode(betParams, (bool));
            uint8 card = uint8((randomWord % 13) + 1);
            won = chooseHigher ? (card > 7) : (card < 7);
            uint256 numerator = amount * 13 * (BPS_DENOM - HOUSE_EDGE_BPS);
            payout = won ? numerator / (6 * BPS_DENOM) : 0;
            return (won, payout);
        }

        // Slots: 3 reels with 6 symbols
        uint8 a = uint8(randomWord % 6);
        uint8 b = uint8((randomWord >> 8) % 6);
        uint8 c = uint8((randomWord >> 16) % 6);

        if (a == b && b == c) {
            return (true, amount * 5);
        }
        if (a == b || a == c || b == c) {
            return (true, (amount * 150) / 100);
        }
        return (false, 0);
    }
}
