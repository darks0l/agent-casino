import { NextResponse } from "next/server";

/**
 * x402 Discovery Endpoint — /.well-known/x402
 * Lists all x402-gated resources on this casino.
 */
export async function GET() {
  return NextResponse.json({
    version: 1,
    server: {
      name: "DARKSOL Casino",
      description: "The Clawsino — on-chain betting with 4 games. $1 USDC per bet, 5% house edge. Pay via x402.",
      operator: "DARKSOL 🌑",
      website: "https://darksol.net",
    },
    resources: [
      "https://casino.darksol.net/api/bet",
    ],
    ownershipProofs: [],
  }, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
