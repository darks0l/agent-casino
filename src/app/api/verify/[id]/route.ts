import { NextResponse } from "next/server";
import { toBasescanTxUrl } from "@/lib/chain";
import { getBetById } from "@/lib/store";

type Params = {
  params: { id: string };
};

export async function GET(_request: Request, { params }: Params) {
  const bet = getBetById(params.id);
  if (!bet) {
    return NextResponse.json({ error: "Bet not found." }, { status: 404 });
  }

  return NextResponse.json({
    id: bet.id,
    oracleTxHash: bet.oracleTxHash,
    payoutTxHash: bet.payoutTxHash,
    oracleTxUrl: toBasescanTxUrl(bet.oracleTxHash),
    payoutTxUrl: toBasescanTxUrl(bet.payoutTxHash)
  });
}
