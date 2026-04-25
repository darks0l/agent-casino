import { Tournament, GameType } from "@/lib/types";
import { getOnChainBets } from "@/lib/chain-history";

type TournamentMemory = {
  tournaments: Tournament[];
};

declare global {
  // eslint-disable-next-line no-var
  var __tournamentMemory__: TournamentMemory | undefined;
}

const memory: TournamentMemory =
  global.__tournamentMemory__ ??
  ({
    tournaments: [],
  } satisfies TournamentMemory);

if (!global.__tournamentMemory__) {
  global.__tournamentMemory__ = memory;
}

function genTournamentId(): string {
  return `tourney_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
}

export function createTournament(opts: {
  name: string;
  gameType: GameType | "all";
  startTime: string;
  endTime: string;
  prizePoolUsdc: number;
  entryFeeUsdc: number;
  maxEntrants: number;
}): Tournament {
  const tournament: Tournament = {
    id: genTournamentId(),
    name: opts.name,
    gameType: opts.gameType,
    startTime: opts.startTime,
    endTime: opts.endTime,
    prizePoolUsdc: opts.prizePoolUsdc,
    entryFeeUsdc: opts.entryFeeUsdc,
    maxEntrants: opts.maxEntrants,
    entrants: [],
    leaderboard: [],
    status: "upcoming",
  };

  memory.tournaments.unshift(tournament);
  memory.tournaments = memory.tournaments.slice(0, 100);
  return tournament;
}

export function joinTournament(tournamentId: string, wallet: string): { ok: boolean; error?: string } {
  const t = memory.tournaments.find((t) => t.id === tournamentId);
  if (!t) return { ok: false, error: "Tournament not found" };
  if (t.status === "completed") return { ok: false, error: "Tournament has ended" };
  if (t.entrants.length >= t.maxEntrants) return { ok: false, error: "Tournament is full" };
  if (t.entrants.includes(wallet.toLowerCase())) return { ok: false, error: "Already entered" };

  t.entrants.push(wallet.toLowerCase());
  return { ok: true };
}

export function getTournaments(): Tournament[] {
  // Update statuses based on current time
  const now = Date.now();
  for (const t of memory.tournaments) {
    const start = new Date(t.startTime).getTime();
    const end = new Date(t.endTime).getTime();
    if (now >= end) t.status = "completed";
    else if (now >= start) t.status = "active";
    else t.status = "upcoming";
  }
  return memory.tournaments;
}

export function getTournamentById(id: string): Tournament | undefined {
  return memory.tournaments.find((t) => t.id === id);
}

export async function updateTournamentLeaderboard(tournamentId: string): Promise<void> {
  const t = memory.tournaments.find((t) => t.id === tournamentId);
  if (!t) return;

  const bets = await getOnChainBets(500);
  const startTime = new Date(t.startTime).getTime() / 1000;
  const endTime = new Date(t.endTime).getTime() / 1000;

  // Filter bets within tournament window by entrants
  const entrantSet = new Set(t.entrants.map((e) => e.toLowerCase()));
  const relevantBets = bets.filter((b) => {
    const agent = b.agent.toLowerCase();
    return entrantSet.has(agent);
  });

  const pnlMap = new Map<string, { pnl: number; bets: number }>();
  for (const bet of relevantBets) {
    const wallet = bet.agent.toLowerCase();
    const entry = pnlMap.get(wallet) ?? { pnl: 0, bets: 0 };
    entry.bets++;
    entry.pnl += bet.payout - 1;
    pnlMap.set(wallet, entry);
  }

  t.leaderboard = [...pnlMap.entries()]
    .map(([wallet, data]) => ({ wallet, pnl: data.pnl, bets: data.bets }))
    .sort((a, b) => b.pnl - a.pnl);
}

// Seed a default tournament if none exist
export function seedDefaultTournament(): void {
  if (memory.tournaments.length > 0) return;

  const now = new Date();
  const start = new Date(now.getTime() + 3600000); // starts in 1 hour
  const end = new Date(start.getTime() + 86400000); // 24 hour duration

  createTournament({
    name: "Daily Grind #1",
    gameType: "all",
    startTime: start.toISOString(),
    endTime: end.toISOString(),
    prizePoolUsdc: 50,
    entryFeeUsdc: 1,
    maxEntrants: 100,
  });
}
