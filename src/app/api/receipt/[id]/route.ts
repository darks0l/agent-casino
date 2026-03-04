import { NextResponse } from "next/server";
import { getBetById } from "@/lib/store";

type Params = {
  params: { id: string };
};

export async function GET(_request: Request, { params }: Params) {
  const bet = getBetById(params.id);
  if (!bet) {
    return NextResponse.json({ error: "Bet not found." }, { status: 404 });
  }
  return NextResponse.json(bet);
}
