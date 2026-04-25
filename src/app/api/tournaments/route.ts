import { NextRequest, NextResponse } from "next/server";
import {
  getTournaments,
  createTournament,
  seedDefaultTournament,
} from "@/lib/tournaments";
import { GameType } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_GAME_TYPES = ["coinflip", "dice", "hilo", "slots", "blackjack", "all"];

export async function GET() {
  seedDefaultTournament();
  const tournaments = getTournaments();
  return NextResponse.json({ tournaments, updatedAt: new Date().toISOString() });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, gameType, startTime, endTime, prizePoolUsdc, entryFeeUsdc, maxEntrants } = body;

    if (!name || typeof name !== "string") {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
    }
    if (!VALID_GAME_TYPES.includes(gameType)) {
      return NextResponse.json({ error: "Invalid gameType" }, { status: 400 });
    }
    if (!startTime || !endTime) {
      return NextResponse.json({ error: "startTime and endTime are required" }, { status: 400 });
    }
    if (new Date(endTime) <= new Date(startTime)) {
      return NextResponse.json({ error: "endTime must be after startTime" }, { status: 400 });
    }

    const tournament = createTournament({
      name,
      gameType: gameType as GameType | "all",
      startTime,
      endTime,
      prizePoolUsdc: Number(prizePoolUsdc) || 0,
      entryFeeUsdc: Number(entryFeeUsdc) || 0,
      maxEntrants: Number(maxEntrants) || 100,
    });

    return NextResponse.json(tournament, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to create tournament",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
