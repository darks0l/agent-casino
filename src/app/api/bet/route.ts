import { NextRequest, NextResponse } from "next/server";
import { encodeBetParams, gameTypeToId, genBetId } from "@/lib/api";
import { isHouseOpen, placeBetOnChain, sendPayoutTx } from "@/lib/chain";
import { describeOracleResult } from "@/lib/games";
import { addBet } from "@/lib/store";
import { betRequestSchema } from "@/lib/validation";
import { checkPayment, encodePaymentRequired } from "@/lib/x402-verify";

export async function POST(request: NextRequest) {
  try {
    // Check house has enough funds to cover potential payouts
    const houseOpen = await isHouseOpen();
    if (!houseOpen) {
      return NextResponse.json(
        { error: "House is closed. Insufficient bankroll to accept bets." },
        { status: 503 }
      );
    }

    const payload = await request.json();
    const parsed = betRequestSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { gameType, betParams, agentWallet } = parsed.data;

    // ============================================================
    // x402 PAYMENT VERIFICATION
    // Supports two methods:
    //   1. Standard x402: X-Payment header (EIP-3009 via facilitator)
    //   2. Legacy: paymentTxHash in body (direct USDC transfer)
    // ============================================================

    const resourceUrl = `${request.headers.get("x-forwarded-proto") || "https"}://${request.headers.get("host")}${request.nextUrl.pathname}`;

    const paymentResult = await checkPayment(
      request,
      resourceUrl,
      gameType,
      { paymentTxHash: payload.paymentTxHash, agentWallet },
    );

    if (paymentResult === null) {
      // No payment provided — return standard x402 challenge
      const encoded = encodePaymentRequired(resourceUrl, gameType);
      return new NextResponse(JSON.stringify({}), {
        status: 402,
        headers: {
          "Content-Type": "application/json",
          "Payment-Required": encoded,
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Expose-Headers": "Payment-Required",
        },
      });
    }

    if (!paymentResult.valid) {
      return NextResponse.json(
        { error: "Payment verification failed", reason: paymentResult.error },
        { status: 402 }
      );
    }

    if (gameType === "blackjack") {
      return NextResponse.json(
        { error: "Blackjack is disabled until the on-chain Clawsino contract is upgraded for it." },
        { status: 400 }
      );
    }

    // Payment verified — place and settle the bet on-chain.
    // The DARKSOL oracle call inside TheClawsino is authoritative; the API only formats the emitted result.
    const encodedBetParams = encodeBetParams(gameType, betParams);
    const chainResult = await placeBetOnChain(gameTypeToId(gameType), encodedBetParams, agentWallet);
    const oracleTxHash = chainResult.txHash;

    if (
      chainResult.betId === undefined ||
      chainResult.onChainWon === undefined ||
      chainResult.onChainPayout === undefined ||
      chainResult.randomWord === undefined
    ) {
      throw new Error("BetSettled event missing from on-chain receipt.");
    }

    const payoutAmount = Number(chainResult.onChainPayout).toFixed(4);
    const payoutTxHash = await sendPayoutTx(agentWallet, payoutAmount, oracleTxHash);

    const record = addBet({
      id: chainResult.betId || genBetId(),
      agentWallet,
      gameType,
      betParams,
      oracleTxHash,
      result: describeOracleResult(gameType, betParams, chainResult.randomWord),
      won: chainResult.onChainWon,
      payoutAmount,
      payoutTxHash,
      timestamp: new Date().toISOString()
    });

    return NextResponse.json(record, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to place bet.",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
