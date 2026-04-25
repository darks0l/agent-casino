import { NextRequest, NextResponse } from "next/server";
import { getWalletStats } from "@/lib/wallet-stats";

export const dynamic = "force-dynamic";

const walletRegex = /^0x[a-fA-F0-9]{40}$/;

export async function GET(
  _request: NextRequest,
  { params }: { params: { wallet: string } }
) {
  try {
    const { wallet } = params;
    if (!walletRegex.test(wallet)) {
      return NextResponse.json(
        { error: "Invalid wallet address format" },
        { status: 400 }
      );
    }

    const stats = await getWalletStats(wallet);
    return NextResponse.json(stats);
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to fetch wallet history",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
