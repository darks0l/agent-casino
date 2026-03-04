import { BetRecord, HouseStats } from "@/lib/types";

type CasinoMemory = {
  bets: BetRecord[];
  totalPayouts: number;
  totalWagered: number;
};

declare global {
  // eslint-disable-next-line no-var
  var __casinoMemory__: CasinoMemory | undefined;
}

const memory: CasinoMemory =
  global.__casinoMemory__ ??
  ({
    bets: [],
    totalPayouts: 0,
    totalWagered: 0
  } satisfies CasinoMemory);

if (!global.__casinoMemory__) {
  global.__casinoMemory__ = memory;
}

export function addBet(bet: BetRecord): BetRecord {
  memory.bets.unshift(bet);
  memory.bets = memory.bets.slice(0, 500);
  memory.totalWagered += 1;
  memory.totalPayouts += Number(bet.payoutAmount);
  return bet;
}

export function getBetById(id: string): BetRecord | undefined {
  return memory.bets.find((bet) => bet.id === id);
}

export function getRecentBets(limit = 25): BetRecord[] {
  return memory.bets.slice(0, limit);
}

export function getStats(): HouseStats {
  const totalBets = memory.bets.length;
  const wins = memory.bets.filter((bet) => bet.won).length;
  const bankroll = Math.max(0, memory.totalWagered - memory.totalPayouts);

  return {
    bankrollUsdc: bankroll.toFixed(4),
    totalBets,
    totalPayoutsUsdc: memory.totalPayouts.toFixed(4),
    totalWageredUsdc: memory.totalWagered.toFixed(4),
    winRate: totalBets === 0 ? "0.00%" : `${((wins / totalBets) * 100).toFixed(2)}%`
  };
}
