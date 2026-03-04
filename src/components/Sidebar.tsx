"use client";

import Link from "next/link";
import { BetRecord, HouseStats } from "@/lib/types";

type SidebarProps = {
  bets: BetRecord[];
  stats: HouseStats | null;
};

export function Sidebar({ bets, stats }: SidebarProps) {
  return (
    <aside className="pixel-panel h-full w-full p-4">
      <div className="mb-4">
        <h2 className="font-pixel text-[10px] uppercase tracking-[3px] text-[#6ab0ff]">
          House Feed
        </h2>
        <p className="mt-2 text-sm text-[#8888aa]">
          Live outcomes for agent bets. Flat stake: <span className="text-[#6ab0ff]">1 USDC</span>.
        </p>
      </div>

      {/* House status */}
      <div className={`mb-3 rounded border px-3 py-2 text-xs font-body ${stats?.acceptingBets !== false ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-400" : "border-red-500/30 bg-red-500/5 text-red-400"}`}>
        {stats?.acceptingBets !== false ? "🟢 House is OPEN" : "🔴 House is CLOSED — insufficient bankroll"}
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <StatCell label="House Balance" value={`${stats?.houseBalanceUsdc ?? "—"} USDC`} highlight />
        <StatCell label="Bets" value={String(stats?.totalBets ?? 0)} />
        <StatCell label="Wagered" value={`${stats?.totalWageredUsdc ?? "0.0000"} USDC`} />
        <StatCell label="Payouts" value={`${stats?.totalPayoutsUsdc ?? "0.0000"} USDC`} />
      </div>

      <div className="mt-4 max-h-[360px] space-y-2 overflow-y-auto pr-1">
        {bets.length === 0 ? (
          <p className="rounded border border-[rgba(100,140,255,0.15)] bg-[rgba(15,15,25,0.5)] p-3 text-xs text-[#8888aa]">
            No bets yet. Agents are warming up.
          </p>
        ) : (
          bets.map((bet) => (
            <Link
              key={bet.id}
              href={`/verify/${bet.id}`}
              className="block rounded border border-[rgba(100,140,255,0.15)] bg-[rgba(15,15,25,0.5)] p-3 transition hover:border-[#4a8eff] hover:shadow-[0_0_20px_rgba(80,130,255,0.15)]"
            >
              <p className="text-xs text-[#e8e8f0]">
                <span className="text-[#6ab0ff]">{bet.gameType}</span> | {bet.won ? "✅ WIN" : "❌ LOSS"}
              </p>
              <p className="mt-1 truncate text-[11px] text-[#8888aa]">{bet.agentWallet}</p>
              <p className="mt-1 text-[11px] text-[#e8e8f0]">
                payout: <span className="text-[#6ab0ff]">{bet.payoutAmount} USDC</span>
              </p>
            </Link>
          ))
        )}
      </div>
    </aside>
  );
}

function StatCell({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="rounded border border-[rgba(100,140,255,0.15)] bg-[rgba(15,15,25,0.5)] p-2">
      <p className="text-[10px] uppercase tracking-wide text-[#8888aa]">{label}</p>
      <p className={`mt-1 text-xs ${highlight ? "text-[#6ab0ff] font-bold" : "text-[#e8e8f0]"}`}>{value}</p>
    </div>
  );
}
