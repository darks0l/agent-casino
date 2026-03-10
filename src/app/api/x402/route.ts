import { NextRequest, NextResponse } from "next/server";
import { makePaymentRequirements } from "@/lib/x402-verify";

/**
 * x402 Payment Info Endpoint
 * Returns x402 v2 payment requirements with Bazaar extensions.
 */
export async function GET(request: NextRequest) {
  const baseUrl = `${request.headers.get("x-forwarded-proto") || "https"}://${request.headers.get("host")}`;
  const requirements = makePaymentRequirements(`${baseUrl}/api/bet`);

  return NextResponse.json(requirements, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
