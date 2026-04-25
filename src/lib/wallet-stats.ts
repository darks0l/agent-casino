import { BetRecord, GameType, WalletStats } from "@/lib/types";
import { getRecentBets } from "@/lib/store";
import { getOnChainBets } from "@/lib/chain-history";

const GAME_TYPES: GameType[] = ["coinflip", "dice", "hilo", "slots", "blackjack"];

function emptyGameStats() {
  return { bets: 0, wins: 0, losses: 0, pnl: 0 };
}

export async function getWalletStats(wallet: string): Promise<WalletStats> {
  const normalizedWallet = wallet.toLowerCase();

  // Merge in-memory and on-chain bets for this wallet
  const memBets = getRecentBets(500).filter(
    (b) => b.agentWallet.toLowerCase() === normalizedWallet
  );
  const chainBets = await getOnChainBets(500);
  const chainFiltered = chainBets.filter(
    (b) => b.agent.toLowerCase() === normalizedWallet
  );

  // Convert chain bets to BetRecord-like format
  const chainRecords: BetRecord[] = chainFiltered.map((b) => ({
    id: `chain_${b.betId}`,
    agentWallet: b.agent,
    gameType: "unknown" as GameType,
    betParams: {},
    oracleTxHash: b.txHash,
    result: b.won ? "WIN" : "LOSS",
    won: b.won,
    payoutAmount: b.payout.toFixed(4),
    payoutTxHash: b.txHash,
    timestamp: new Date().toISOString(),
  }));

  // Dedupe — memory bets take priority
  const memTxHashes = new Set(memBets.map((b) => b.oracleTxHash));
  const allBets = [
    ...memBets,
    ...chainRecords.filter((b) => !memTxHashes.has(b.oracleTxHash)),
  ];

  // Sort by timestamp descending
  allBets.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const byGame: Record<GameType, { bets: number; wins: number; losses: number; pnl: number }> =
    {} as Record<GameType, { bets: number; wins: number; losses: number; pnl: number }>;
  for (const gt of GAME_TYPES) {
    byGame[gt] = emptyGameStats();
  }

  let wins = 0;
  let losses = 0;
  let pnl = 0;
  let currentStreak = 0;
  let streakType: "win" | "loss" | "none" = "none";
  let bestStreak = 0;
  let worstStreak = 0;

  // Calculate streaks from most recent bets
  let tempWinStreak = 0;
  let tempLossStreak = 0;

  for (const bet of allBets) {
    const payout = Number(bet.payoutAmount);
    const betPnl = payout - 1; // 1 USDC wagered

    if (bet.won) {
      wins++;
      tempWinStreak++;
      if (tempLossStreak > 0) {
        worstStreak = Math.max(worstStreak, tempLossStreak);
        tempLossStreak = 0;
      }
      bestStreak = Math.max(bestStreak, tempWinStreak);
    } else {
      losses++;
      tempLossStreak++;
      if (tempWinStreak > 0) {
        bestStreak = Math.max(bestStreak, tempWinStreak);
        tempWinStreak = 0;
      }
      worstStreak = Math.max(worstStreak, tempLossStreak);
    }

    pnl += betPnl;

    // Per-game stats
    const gameKey = bet.gameType as GameType;
    if (byGame[gameKey]) {
      byGame[gameKey].bets++;
      if (bet.won) byGame[gameKey].wins++;
      else byGame[gameKey].losses++;
      byGame[gameKey].pnl += betPnl;
    }
  }

  // Current streak (from most recent bets)
  if (allBets.length > 0) {
    const firstWon = allBets[0].won;
    streakType = firstWon ? "win" : "loss";
    currentStreak = 1;
    for (let i = 1; i < allBets.length; i++) {
      if (allBets[i].won === firstWon) currentStreak++;
      else break;
    }
  }

  return {
    wallet,
    totalBets: allBets.length,
    wins,
    losses,
    pnl,
    winRate: allBets.length === 0 ? "0.00%" : `${((wins / allBets.length) * 100).toFixed(2)}%`,
    currentStreak,
    streakType,
    bestStreak,
    worstStreak,
    byGame,
  };
}
