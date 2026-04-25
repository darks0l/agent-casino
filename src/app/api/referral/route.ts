import { NextRequest, NextResponse } from "next/server";
import {
  generateReferralCode,
  getReferralsByWallet,
  resolveReferralCode,
} from "@/lib/referrals";

const walletRegex = /^0x[a-fA-F0-9]{40}$/;

export async function GET(request: NextRequest) {
  const wallet = request.nextUrl.searchParams.get("wallet");

  if (!wallet || !walletRegex.test(wallet)) {
    return NextResponse.json({ error: "Valid wallet address required" }, { status: 400 });
  }

  const data = getReferralsByWallet(wallet);
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, wallet, code } = body;

    if (!wallet || !walletRegex.test(wallet)) {
      return NextResponse.json({ error: "Valid wallet address required" }, { status: 400 });
    }

    if (action === "generate") {
      const referralCode = generateReferralCode(wallet);
      return NextResponse.json({ code: referralCode, wallet });
    }

    if (action === "resolve") {
      if (!code || typeof code !== "string") {
        return NextResponse.json({ error: "Referral code required" }, { status: 400 });
      }
      const referrer = resolveReferralCode(code);
      if (!referrer) {
        return NextResponse.json({ error: "Invalid referral code" }, { status: 404 });
      }
      return NextResponse.json({ referrer, code });
    }

    return NextResponse.json({ error: "Invalid action. Use 'generate' or 'resolve'" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Referral operation failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
