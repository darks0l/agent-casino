import { NextRequest, NextResponse } from "next/server";
import { getTournamentById, updateTournamentLeaderboard } from "@/lib/tournaments";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const tournament = getTournamentById(params.id);
    if (!tournament) {
      return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
    }

    // Update leaderboard for active/completed tournaments
    if (tournament.status !== "upcoming") {
      await updateTournamentLeaderboard(params.id);
    }

    return NextResponse.json(tournament);
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to fetch tournament",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
