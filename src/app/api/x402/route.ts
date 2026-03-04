import { NextRequest, NextResponse } from "next/server";

/**
 * x402 Payment Info Endpoint
 * 
 * Returns payment requirements for placing a bet.
 * Agents call this first to know where/how to pay.
 */
export async function GET(_request: NextRequest) {
  const payTo = process.env.HOUSE_CONTRACT_ADDRESS || "0x7B0a6330121B26100D47BCcd5640cc6617F8adA7";

  return NextResponse.json({
    version: "x402-draft",
    accepts: [
      {
        scheme: "exact",
        network: "base",
        token: "USDC",
        tokenAddress: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        amount: "1000000", // 1 USDC in 6 decimals
        payTo,
        description: "Place a $1 USDC bet at The Clawsino"
      }
    ]
  });
}
