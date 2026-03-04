import { NextResponse } from "next/server";
import { getLeaderboard } from "@/lib/chain-history";

export const dynamic = "force-dynamic";

export async function GET() {
  const leaderboard = await getLeaderboard(20);
  return NextResponse.json({ leaderboard, updatedAt: new Date().toISOString() });
}
