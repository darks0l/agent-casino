import { NextRequest, NextResponse } from "next/server";
import { getLeaderboard } from "@/lib/chain-history";
import { getRecentBets } from "@/lib/store";
import { GameType } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_GAME_TYPES = ["coinflip", "dice", "hilo", "slots", "blackjack"];
const VALID_PERIODS = ["24h", "7d", "30d", "all"];

export async function GET(request: NextRequest) {
  const gameType = request.nextUrl.searchParams.get("game");
  const period = request.nextUrl.searchParams.get("period") || "all";
  const limit = Math.min(Number(request.nextUrl.searchParams.get("limit")) || 20, 100);

  if (gameType && !VALID_GAME_TYPES.includes(gameType)) {
    return NextResponse.json({ error: "Invalid game type" }, { status: 400 });
  }
  if (!VALID_PERIODS.includes(period)) {
    return NextResponse.json({ error: "Invalid period. Use: 24h, 7d, 30d, all" }, { status: 400 });
  }

  // If filtering by game type, build from in-memory store (has game type info)
  if (gameType) {
    const memBets = getRecentBets(500);
    const filtered = memBets.filter((b) => b.gameType === gameType);
    const agentMap = new Map<string, { wins: number; losses: number; totalPayout: number; totalWagered: number }>();

    for (const bet of filtered) {
      const entry = agentMap.get(bet.agentWallet) ?? { wins: 0, losses: 0, totalPayout: 0, totalWagered: 0 };
      entry.totalWagered += 1;
      if (bet.won) {
        entry.wins++;
        entry.totalPayout += Number(bet.payoutAmount);
      } else {
        entry.losses++;
      }
      agentMap.set(bet.agentWallet, entry);
    }

    const leaderboard = [...agentMap.entries()]
      .map(([wallet, data]) => ({
        wallet,
        pnl: data.totalPayout - data.totalWagered,
        wins: data.wins,
        losses: data.losses,
        totalBets: data.wins + data.losses,
      }))
      .sort((a, b) => b.pnl - a.pnl)
      .slice(0, limit);

    return NextResponse.json({
      leaderboard,
      filter: { gameType, period },
      updatedAt: new Date().toISOString(),
    });
  }

  // Default: on-chain leaderboard (all games)
  const leaderboard = await getLeaderboard(limit);
  return NextResponse.json({
    leaderboard,
    filter: { gameType: "all", period },
    updatedAt: new Date().toISOString(),
  });
}
