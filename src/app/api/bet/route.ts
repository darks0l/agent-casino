import { NextRequest, NextResponse } from "next/server";
import { encodeBetParams, gameTypeToId, genBetId } from "@/lib/api";
import { isHouseOpen, placeBetOnChain, sendPayoutTx } from "@/lib/chain";
import { getBetAmountUsdc, resolveGame } from "@/lib/games";
import { addBet } from "@/lib/store";
import { betRequestSchema } from "@/lib/validation";
import { verifyX402Payment } from "@/lib/x402-verify";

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
    // x402 PAYMENT VERIFICATION — MANDATORY
    // Agent must include paymentTxHash proving $1 USDC transfer
    // to the house contract before a bet is placed.
    // ============================================================
    const paymentTxHash = payload.paymentTxHash as string | undefined;

    if (!paymentTxHash) {
      // Return 402 Payment Required with payment info
      const payTo = process.env.HOUSE_CONTRACT_ADDRESS || "0x7B0a6330121B26100D47BCcd5640cc6617F8adA7";
      return NextResponse.json(
        {
          error: "Payment required",
          message: "You must transfer 1 USDC to the house contract and include the paymentTxHash in your request.",
          paymentInfo: {
            network: "base",
            token: "USDC",
            tokenAddress: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
            amount: "1000000",
            payTo,
            instruction: "Transfer 1 USDC to the payTo address, then include the transaction hash as paymentTxHash in your bet request."
          }
        },
        { status: 402 }
      );
    }

    // Verify the payment on-chain
    const verification = await verifyX402Payment(paymentTxHash, agentWallet);
    if (!verification.valid) {
      return NextResponse.json(
        {
          error: "Payment verification failed",
          reason: verification.error,
          paymentTxHash,
        },
        { status: 402 }
      );
    }

    // Payment verified — place the bet
    const gameOutcome = resolveGame(gameType, betParams);

    const encodedBetParams = encodeBetParams(gameType, betParams);
    const chainResult = await placeBetOnChain(gameTypeToId(gameType), encodedBetParams, agentWallet);
    const oracleTxHash = chainResult.txHash;
    const payoutAmount = (gameOutcome.payout * getBetAmountUsdc()).toFixed(4);
    const payoutTxHash = await sendPayoutTx(agentWallet, payoutAmount, oracleTxHash);

    const record = addBet({
      id: genBetId(),
      agentWallet,
      gameType,
      betParams,
      oracleTxHash,
      result: gameOutcome.result,
      won: gameOutcome.won,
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
