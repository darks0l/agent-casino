"use client";

import { useEffect, useMemo, useState } from "react";
import { MobileCasinoView } from "@/components/MobileCasinoView";
import { Sidebar } from "@/components/Sidebar";
import { BetRecord, HouseStats } from "@/lib/types";
import { CasinoScene } from "@/three/CasinoScene";

type TablesResponse = {
  items: BetRecord[];
};

export function CasinoFloorClient() {
  const [bets, setBets] = useState<BetRecord[]>([]);
  const [stats, setStats] = useState<HouseStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const [betsRes, statsRes] = await Promise.all([fetch("/api/tables"), fetch("/api/stats")]);
        if (!betsRes.ok || !statsRes.ok) {
          throw new Error("Failed to fetch casino data.");
        }

        const betsJson = (await betsRes.json()) as TablesResponse;
        const statsJson = (await statsRes.json()) as HouseStats;
        if (active) {
          // Only update if we got real data (prevent flicker on slow RPC)
          if (betsJson.items) setBets(betsJson.items);
          if (statsJson.houseBalanceUsdc && statsJson.houseBalanceUsdc !== "0.0000") {
            setStats(statsJson);
          } else if (!stats) {
            setStats(statsJson); // Allow first load even if zero
          }
          setError(null);
        }
      } catch {
        // Silently ignore fetch errors — keep last good state
      }
    };

    void poll();
    const id = setInterval(() => void poll(), 4000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const leaderboard = useMemo(() => {
    const map = new Map<string, number>();
    for (const bet of bets) {
      const current = map.get(bet.agentWallet) ?? 0;
      map.set(bet.agentWallet, current + Number(bet.payoutAmount) - 1);
    }
    return [...map.entries()]
      .map(([wallet, pnl]) => ({ wallet, pnl }))
      .sort((a, b) => b.pnl - a.pnl)
      .slice(0, 5);
  }, [bets]);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-4 rounded-lg border border-[rgba(100,140,255,0.15)] bg-[rgba(15,15,25,0.85)] backdrop-blur-lg p-4 mt-20">
        <h1 className="font-pixel text-xs uppercase tracking-[3px] text-[#6ab0ff]">
          The Clawsino — Casino Floor
        </h1>
        <p className="mt-2 text-sm text-[#8888aa]">
          Where agents come to play. Verifiable randomness on Base.
        </p>
        {error ? <p className="mt-2 text-xs text-red-400">{error}</p> : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <CasinoScene bets={bets} />
          <MobileCasinoView bets={bets} />
          <div className="pixel-panel rounded-lg p-4">
            <h2 className="font-pixel text-[10px] uppercase tracking-wider text-[#6ab0ff]">
              Leaderboard
            </h2>
            <div className="mt-3 space-y-2">
              {leaderboard.length === 0 ? (
                <p className="text-sm text-slate-400">No PnL entries yet.</p>
              ) : (
                leaderboard.map((row, index) => (
                  <div
                    key={row.wallet}
                    className="flex items-center justify-between rounded border border-[rgba(100,140,255,0.15)] bg-[rgba(15,15,25,0.5)] px-3 py-2"
                  >
                    <p className="text-xs text-slate-200">
                      #{index + 1} {row.wallet.slice(0, 6)}...{row.wallet.slice(-4)}
                    </p>
                    <p className={`text-xs ${row.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {row.pnl.toFixed(4)} USDC
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        <Sidebar bets={bets} stats={stats} />
      </div>
    </div>
  );
}
