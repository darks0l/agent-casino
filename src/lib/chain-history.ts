import { ethers } from "ethers";

// Use a dedicated RPC for log queries — public base RPC throttles getLogs
function getLogsProvider() {
  const rpc = process.env.BASE_LOGS_RPC_URL || "https://base-mainnet.public.blastapi.io";
  return new ethers.JsonRpcProvider(rpc);
}

const CLAWSINO_ADDRESS = process.env.HOUSE_CONTRACT_ADDRESS || "0x7B0a6330121B26100D47BCcd5640cc6617F8adA7";

// BetSettled(uint256 indexed betId, address indexed agent, bool won, uint256 payout, uint256 randomWord)
const BET_SETTLED_TOPIC = "0x5aea90e7aa82b6a51da6a455d6c373ccfa907c4e374feab59432482b21e728b9";

type OnChainBet = {
  betId: string;
  agent: string;
  won: boolean;
  payout: number;
  randomWord: string;
  txHash: string;
  blockNumber: number;
};

// Cache to avoid re-fetching
let cachedBets: OnChainBet[] = [];
let lastFetchBlock = 0;
let lastFetchTime = 0;
const CACHE_TTL_MS = 15000; // 15 seconds

export async function getOnChainBets(limit = 50): Promise<OnChainBet[]> {
  const now = Date.now();
  if (now - lastFetchTime < CACHE_TTL_MS && cachedBets.length > 0) {
    return cachedBets.slice(0, limit);
  }

  try {
    const provider = getLogsProvider();
    const currentBlock = await provider.getBlockNumber();
    // Look back ~24h of blocks (Base = 2s blocks, ~43200 blocks/day)
    const fromBlock = Math.max(lastFetchBlock || (currentBlock - 43200), 0);

    console.log(`[chain-history] Fetching logs from block ${fromBlock} to ${currentBlock} for ${CLAWSINO_ADDRESS}`);
    const logs = await provider.getLogs({
      address: CLAWSINO_ADDRESS,
      topics: [BET_SETTLED_TOPIC],
      fromBlock,
      toBlock: currentBlock,
    });
    console.log(`[chain-history] Found ${logs.length} BetSettled events`);

    const newBets: OnChainBet[] = logs.map((log) => {
      const betId = BigInt(log.topics[1]).toString();
      const agent = ethers.getAddress("0x" + log.topics[2].slice(26));
      const data = ethers.AbiCoder.defaultAbiCoder().decode(
        ["bool", "uint256", "uint256"],
        log.data
      );
      return {
        betId,
        agent,
        won: data[0] as boolean,
        payout: Number(ethers.formatUnits(data[1] as bigint, 6)),
        randomWord: (data[2] as bigint).toString(16),
        txHash: log.transactionHash,
        blockNumber: log.blockNumber,
      };
    });

    // Merge with existing, dedupe by betId
    const allBets = [...newBets, ...cachedBets];
    const seen = new Set<string>();
    cachedBets = allBets.filter((b) => {
      if (seen.has(b.betId)) return false;
      seen.add(b.betId);
      return true;
    }).sort((a, b) => b.blockNumber - a.blockNumber);

    lastFetchBlock = currentBlock;
    lastFetchTime = now;

    return cachedBets.slice(0, limit);
  } catch (err) {
    console.error("Failed to fetch on-chain bets:", err);
    return cachedBets.slice(0, limit);
  }
}

export async function getLeaderboard(limit = 10) {
  const bets = await getOnChainBets(500);
  const map = new Map<string, { wins: number; losses: number; totalPayout: number; totalWagered: number }>();

  for (const bet of bets) {
    const entry = map.get(bet.agent) ?? { wins: 0, losses: 0, totalPayout: 0, totalWagered: 0 };
    entry.totalWagered += 1;
    if (bet.won) {
      entry.wins++;
      entry.totalPayout += bet.payout;
    } else {
      entry.losses++;
    }
    map.set(bet.agent, entry);
  }

  return [...map.entries()]
    .map(([wallet, data]) => ({
      wallet,
      pnl: data.totalPayout - data.totalWagered,
      wins: data.wins,
      losses: data.losses,
      totalBets: data.wins + data.losses,
    }))
    .sort((a, b) => b.pnl - a.pnl)
    .slice(0, limit);
}
