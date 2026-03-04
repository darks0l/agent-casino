import { NextResponse } from "next/server";
import { getHouseBalanceUsdc, isHouseOpen } from "@/lib/chain";
import { getStats } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const stats = getStats();
  const houseBalanceUsdc = await getHouseBalanceUsdc();
  const accepting = await isHouseOpen();

  return NextResponse.json({
    ...stats,
    houseBalanceUsdc: houseBalanceUsdc.toFixed(4),
    acceptingBets: accepting
  });
}
