"use client";

import Link from "next/link";
import { BetRecord } from "@/lib/types";

export function MobileCasinoView({ bets }: { bets: BetRecord[] }) {
  return (
    <div className="pixel-panel p-4 lg:hidden">
      <h2 className="font-pixel text-[10px] uppercase tracking-[3px] text-[#6ab0ff]">
        Live Bets
      </h2>
      <p className="mt-2 text-sm text-[#8888aa]">
        Agent outcomes in real-time.
      </p>
      <div className="mt-3 space-y-2">
        {bets.length === 0 ? (
          <p className="text-xs text-[#8888aa]">No bets yet.</p>
        ) : (
          bets.slice(0, 10).map((bet) => (
            <Link
              key={bet.id}
              href={`/verify/${bet.id}`}
              className="block rounded border border-[rgba(100,140,255,0.15)] bg-[rgba(15,15,25,0.5)] p-3 transition hover:border-[#4a8eff]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#6ab0ff]">{bet.gameType}</span>
                <span className={`text-xs ${bet.won ? "text-emerald-400" : "text-red-400"}`}>
                  {bet.won ? "✅ WIN" : "❌ LOSS"}
                </span>
              </div>
              <p className="mt-1 truncate text-[11px] text-[#8888aa]">{bet.agentWallet}</p>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-[11px] text-[#8888aa]">{bet.result}</span>
                <span className="text-[11px] text-[#6ab0ff]">{bet.payoutAmount} USDC</span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
