import { NextResponse } from "next/server";
import { getRecentBets } from "@/lib/store";
import { getOnChainBets } from "@/lib/chain-history";

export const dynamic = "force-dynamic";

export async function GET() {
  // Merge in-memory (current session) with on-chain history
  const memoryBets = getRecentBets(50);
  const chainBets = await getOnChainBets(50);

  // Convert chain bets to match BetRecord format
  const chainRecords = chainBets.map((b) => ({
    id: `chain_${b.betId}`,
    agentWallet: b.agent,
    gameType: "unknown" as const,
    betParams: {},
    oracleTxHash: b.txHash,
    result: b.won ? "WIN" : "LOSS",
    won: b.won,
    payoutAmount: b.payout.toFixed(4),
    payoutTxHash: b.txHash,
    timestamp: new Date().toISOString(),
  }));

  // Memory bets take priority (have full game details), chain bets fill gaps
  const memIds = new Set(memoryBets.map((b) => b.oracleTxHash));
  const merged = [
    ...memoryBets,
    ...chainRecords.filter((b) => !memIds.has(b.oracleTxHash)),
  ].slice(0, 50);

  return NextResponse.json({
    items: merged,
    updatedAt: new Date().toISOString()
  });
}
