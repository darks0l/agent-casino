import { NextResponse } from "next/server";
import { getRecentBets } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    items: getRecentBets(50),
    updatedAt: new Date().toISOString()
  });
}
