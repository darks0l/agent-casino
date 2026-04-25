import { NextRequest, NextResponse } from "next/server";
import { joinTournament } from "@/lib/tournaments";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const wallet = body.wallet;

    if (!wallet || typeof wallet !== "string" || !/^0x[a-fA-F0-9]{40}$/.test(wallet)) {
      return NextResponse.json({ error: "Valid wallet address required" }, { status: 400 });
    }

    const result = joinTournament(params.id, wallet);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ ok: true, message: "Joined tournament" });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to join tournament",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
