"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { WalletStats, GameType } from "@/lib/types";

const GAME_LABELS: Record<GameType, { name: string; icon: string }> = {
  coinflip:  { name: "Coin Flip", icon: "🪙" },
  dice:      { name: "Dice", icon: "🎲" },
  hilo:      { name: "Hi-Lo", icon: "🃏" },
  slots:     { name: "Slots", icon: "🎰" },
  blackjack: { name: "Blackjack", icon: "🂡" },
};

export default function WalletHistoryPage() {
  const params = useParams();
  const wallet = params.wallet as string;
  const [stats, setStats] = useState<WalletStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!wallet) return;

    async function fetchStats() {
      try {
        const res = await fetch(`/api/history/${wallet}`);
        if (!res.ok) {
          const errData = await res.json();
          setError(errData.error || "Failed to load");
          return;
        }
        const data = await res.json();
        setStats(data);
      } catch {
        setError("Failed to fetch wallet stats");
      } finally {
        setLoading(false);
      }
    }

    void fetchStats();
    const id = setInterval(() => void fetchStats(), 10000);
    return () => clearInterval(id);
  }, [wallet]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 pt-24">
      <div className="mb-4">
        <Link
          href="/"
          className="text-xs text-[#8888aa] hover:text-[#6ab0ff] transition"
        >
          ← Back to Floor
        </Link>
      </div>

      <h1 className="font-pixel text-sm uppercase tracking-[3px] text-[#6ab0ff] mb-2">
        Agent Dashboard
      </h1>
      <p className="text-xs text-[#8888aa] mb-6 break-all">{wallet}</p>

      {loading && (
        <div className="text-center py-12">
          <p className="font-pixel text-xs text-[#6ab0ff] animate-pulse">
            Loading stats...
          </p>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {stats && (
        <div className="space-y-4">
          {/* Overview Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="Total Bets" value={String(stats.totalBets)} />
            <StatCard label="Win Rate" value={stats.winRate} highlight />
            <StatCard
              label="P&L"
              value={`${stats.pnl >= 0 ? "+" : ""}${stats.pnl.toFixed(2)} USDC`}
              color={stats.pnl >= 0 ? "text-emerald-400" : "text-red-400"}
            />
            <StatCard label="W / L" value={`${stats.wins} / ${stats.losses}`} />
          </div>

          {/* Streaks */}
          <div className="rounded-lg border border-[rgba(100,140,255,0.15)] bg-[rgba(10,10,20,0.9)] backdrop-blur-lg p-4">
            <h2 className="font-pixel text-[10px] uppercase tracking-[3px] text-[#6ab0ff] mb-3">
              Streaks
            </h2>
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center">
                <p className="text-[10px] text-[#8888aa] uppercase">Current</p>
                <p className={`text-lg font-bold ${stats.streakType === "win" ? "text-emerald-400" : stats.streakType === "loss" ? "text-red-400" : "text-[#8888aa]"}`}>
                  {stats.currentStreak} {stats.streakType === "win" ? "W" : stats.streakType === "loss" ? "L" : "—"}
                </p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-[#8888aa] uppercase">Best Win</p>
                <p className="text-lg font-bold text-emerald-400">{stats.bestStreak}</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-[#8888aa] uppercase">Worst Loss</p>
                <p className="text-lg font-bold text-red-400">{stats.worstStreak}</p>
              </div>
            </div>
          </div>

          {/* Per-Game Breakdown */}
          <div className="rounded-lg border border-[rgba(100,140,255,0.15)] bg-[rgba(10,10,20,0.9)] backdrop-blur-lg p-4">
            <h2 className="font-pixel text-[10px] uppercase tracking-[3px] text-[#6ab0ff] mb-3">
              By Game
            </h2>
            <div className="space-y-2">
              {(Object.entries(stats.byGame) as [GameType, { bets: number; wins: number; losses: number; pnl: number }][]).map(
                ([game, data]) => {
                  if (data.bets === 0) return null;
                  const info = GAME_LABELS[game];
                  if (!info) return null;
                  return (
                    <div
                      key={game}
                      className="flex items-center justify-between rounded border border-[rgba(100,140,255,0.15)] bg-[rgba(15,15,25,0.5)] px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{info.icon}</span>
                        <span className="text-xs text-[#e8e8f0]">{info.name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] text-[#8888aa]">
                          {data.bets} bets | {data.wins}W / {data.losses}L
                        </span>
                        <span
                          className={`text-xs font-bold ${data.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}
                        >
                          {data.pnl >= 0 ? "+" : ""}
                          {data.pnl.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  highlight,
  color,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  color?: string;
}) {
  return (
    <div className="rounded-lg border border-[rgba(100,140,255,0.15)] bg-[rgba(10,10,20,0.9)] backdrop-blur-lg p-3 text-center">
      <p className="text-[10px] uppercase tracking-wide text-[#8888aa]">{label}</p>
      <p
        className={`mt-1 text-sm font-bold ${color || (highlight ? "text-[#6ab0ff]" : "text-[#e8e8f0]")}`}
      >
        {value}
      </p>
    </div>
  );
}
