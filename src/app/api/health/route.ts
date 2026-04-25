import { NextResponse } from "next/server";
import { getHouseBalanceUsdc, isHouseOpen } from "@/lib/chain";

export const dynamic = "force-dynamic";

export async function GET() {
  const balance = await getHouseBalanceUsdc();
  const accepting = await isHouseOpen();

  return NextResponse.json({
    service: "The Clawsino",
    version: "1.1.0",
    chain: "base",
    acceptingBets: accepting,
    houseBalanceUsdc: balance.toFixed(4),
    betAmount: "1.0000 USDC",
    games: ["coinflip", "dice", "hilo", "slots", "blackjack"],
    houseEdge: "5%",
    endpoints: {
      health: "GET /api/health",
      payment: "GET /api/x402",
      bet: "POST /api/bet",
      tables: "GET /api/tables",
      receipt: "GET /api/receipt/:id",
      verify: "GET /api/verify/:id",
      stats: "GET /api/stats",
      walletHistory: "GET /api/history/:wallet",
      leaderboard: "GET /api/leaderboard",
      tournaments: "GET /api/tournaments",
      referral: "POST /api/referral"
    }
  });
}
