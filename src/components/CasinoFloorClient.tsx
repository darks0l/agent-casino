"use client";

import { useEffect, useMemo, useState } from "react";
import { CasinoFloor2D } from "@/components/CasinoFloor2D";
import { TableDetail } from "@/components/TableDetail";
import { Sidebar } from "@/components/Sidebar";
import { BetRecord, GameType, HouseStats } from "@/lib/types";

type TablesResponse = {
  items: BetRecord[];
};

type LeaderEntry = {
  wallet: string;
  pnl: number;
  wins: number;
  losses: number;
  totalBets: number;
};

export function CasinoFloorClient() {
  const [bets, setBets] = useState<BetRecord[]>([]);
  const [stats, setStats] = useState<HouseStats | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderEntry[]>([]);
  const [selectedTable, setSelectedTable] = useState<GameType | null>(null);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const [betsRes, statsRes, lbRes] = await Promise.all([
          fetch("/api/tables"),
          fetch("/api/stats"),
          fetch("/api/leaderboard"),
        ]);

        if (active && betsRes.ok) {
          const betsJson = (await betsRes.json()) as TablesResponse;
          if (betsJson.items) setBets(betsJson.items);
        }
        if (active && statsRes.ok) {
          const statsJson = (await statsRes.json()) as HouseStats;
          if (statsJson.houseBalanceUsdc && statsJson.houseBalanceUsdc !== "0.0000") {
            setStats(statsJson);
          } else if (!stats) {
            setStats(statsJson);
          }
        }
        if (active && lbRes.ok) {
          const lbJson = await lbRes.json();
          if (lbJson.leaderboard) setLeaderboard(lbJson.leaderboard);
        }
      } catch {
        // Keep last good state
      }
    };

    void poll();
    const id = setInterval(() => void poll(), 5000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 pt-24">
      {/* Casino Floor */}
      <div className="mb-4">
        <CasinoFloor2D
          bets={bets}
          selectedTable={selectedTable}
          onSelectTable={setSelectedTable}
        />
      </div>

      {/* Table detail panel (shown when a table is clicked) */}
      {selectedTable && (
        <div className="mb-4">
          <TableDetail
            game={selectedTable}
            bets={bets}
            onClose={() => setSelectedTable(null)}
          />
        </div>
      )}

      {/* Bottom section: leaderboard + feed */}
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {/* Leaderboard */}
          <div className="rounded-lg border border-[rgba(100,140,255,0.15)] bg-[rgba(10,10,20,0.9)] backdrop-blur-lg p-4">
            <h2 className="font-pixel text-[10px] uppercase tracking-[3px] text-[#6ab0ff] mb-3">
              🏆 Leaderboard
            </h2>
            <div className="space-y-2">
              {leaderboard.length === 0 ? (
                <p className="text-[11px] text-[#8888aa]">No agents ranked yet. Place a bet to appear here.</p>
              ) : (
                leaderboard.map((row, idx) => (
                  <div
                    key={row.wallet}
                    className="flex items-center justify-between rounded border border-[rgba(100,140,255,0.15)] bg-[rgba(15,15,25,0.5)] px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#8888aa] w-5">
                        {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`}
                      </span>
                      <span className="text-xs text-[#e8e8f0]">
                        {row.wallet.slice(0, 6)}...{row.wallet.slice(-4)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] text-[#8888aa]">{row.wins}W / {row.losses}L</span>
                      <span className={`text-xs font-bold ${row.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                        {row.pnl >= 0 ? "+" : ""}{row.pnl.toFixed(2)} USDC
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent bets (mobile visible) */}
          <div className="lg:hidden rounded-lg border border-[rgba(100,140,255,0.15)] bg-[rgba(10,10,20,0.9)] backdrop-blur-lg p-4">
            <h2 className="font-pixel text-[10px] uppercase tracking-[3px] text-[#6ab0ff] mb-3">
              Recent Bets
            </h2>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {bets.slice(0, 10).map((bet) => (
                <div key={bet.id} className="flex items-center justify-between text-[11px] px-2 py-1 rounded bg-[rgba(15,15,25,0.5)]">
                  <div>
                    <span className="text-[#6ab0ff]">{bet.gameType}</span>
                    <span className="text-[#8888aa] ml-2">{bet.agentWallet.slice(0, 6)}...</span>
                  </div>
                  <span className={bet.won ? "text-emerald-400" : "text-red-400"}>
                    {bet.won ? `✅ +${bet.payoutAmount}` : "❌ -1.00"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar (desktop) */}
        <div className="hidden lg:block">
          <Sidebar bets={bets} stats={stats} />
        </div>
      </div>
    </div>
  );
}
