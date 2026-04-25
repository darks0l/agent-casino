"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CasinoFloor2D } from "@/components/CasinoFloor2D";
import { TableDetail } from "@/components/TableDetail";
import { Sidebar } from "@/components/Sidebar";
import { CasinoScene } from "@/three/CasinoScene";
import { BetRecord, GameType, HouseStats, Tournament } from "@/lib/types";
import { playSoundWithHaptic } from "@/lib/sounds";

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

const GAME_FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "All Games" },
  { value: "coinflip", label: "🪙 Coin Flip" },
  { value: "dice", label: "🎲 Dice" },
  { value: "hilo", label: "🃏 Hi-Lo" },
  { value: "slots", label: "🎰 Slots" },
  { value: "blackjack", label: "🂡 Blackjack" },
];

const PERIOD_FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "All Time" },
  { value: "24h", label: "24h" },
  { value: "7d", label: "7d" },
  { value: "30d", label: "30d" },
];

function shortWallet(wallet: string) {
  return `${wallet.slice(0, 6)}…${wallet.slice(-4)}`;
}

function sceneStatusSummary(bets: BetRecord[], selectedTable: GameType | null) {
  const recent = [...bets].sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp));
  const focus = selectedTable ? recent.filter((bet) => bet.gameType === selectedTable) : recent;
  const latest = focus[0];
  const wins = focus.filter((bet) => bet.won).length;
  const losses = focus.filter((bet) => !bet.won).length;
  const activeAgents = new Set(focus.slice(0, 12).map((bet) => bet.agentWallet)).size;

  return {
    latest,
    wins,
    losses,
    activeAgents,
  };
}

export function CasinoFloorClient() {
  const [bets, setBets] = useState<BetRecord[]>([]);
  const [stats, setStats] = useState<HouseStats | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderEntry[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [selectedTable, setSelectedTable] = useState<GameType | null>(null);
  const [lbGameFilter, setLbGameFilter] = useState("all");
  const [lbPeriodFilter, setLbPeriodFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const prevBetsLenRef = useRef(0);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const lbParams = new URLSearchParams();
        if (lbGameFilter !== "all") lbParams.set("game", lbGameFilter);
        if (lbPeriodFilter !== "all") lbParams.set("period", lbPeriodFilter);
        const lbUrl = `/api/leaderboard${lbParams.toString() ? `?${lbParams}` : ""}`;

        const [betsRes, statsRes, lbRes, tRes] = await Promise.all([
          fetch("/api/tables"),
          fetch("/api/stats"),
          fetch(lbUrl),
          fetch("/api/tournaments"),
        ]);

        if (active && betsRes.ok) {
          const betsJson = (await betsRes.json()) as TablesResponse;
          if (betsJson.items) {
            if (prevBetsLenRef.current > 0 && betsJson.items.length > prevBetsLenRef.current) {
              const newest = betsJson.items[0];
              if (newest?.won) {
                const payout = Number(newest.payoutAmount);
                playSoundWithHaptic(payout >= 5 ? "jackpot" : "win");
              } else {
                playSoundWithHaptic("loss");
              }
            }
            prevBetsLenRef.current = betsJson.items.length;
            setBets(betsJson.items);
          }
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
        if (active && tRes.ok) {
          const tJson = await tRes.json();
          if (tJson.tournaments) setTournaments(tJson.tournaments);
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
  }, [lbGameFilter, lbPeriodFilter, stats]);

  const floorSummary = useMemo(() => sceneStatusSummary(bets, selectedTable), [bets, selectedTable]);
  const liveTableStats = useMemo(() => {
    return (["coinflip", "dice", "blackjack", "hilo", "slots"] as GameType[]).map((game) => {
      const gameBets = bets.filter((bet) => bet.gameType === game);
      const agents = new Set(gameBets.slice(0, 8).map((bet) => bet.agentWallet));
      return {
        game,
        count: gameBets.length,
        agents: agents.size,
        latest: gameBets[0],
      };
    });
  }, [bets]);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 pt-24">
      <div className="mb-4 rounded-2xl border border-[rgba(100,140,255,0.15)] bg-[linear-gradient(135deg,rgba(8,12,25,0.96),rgba(5,7,15,0.96))] p-4 shadow-[0_0_30px_rgba(15,23,42,0.35)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="font-pixel text-[10px] uppercase tracking-[0.35em] text-[#6ab0ff]">Live casino floor</div>
            <h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">3D Clawsino pit with real agent traffic</h1>
            <p className="mt-2 max-w-3xl text-sm text-[#94a3b8]">
              Real recent bettors now appear directly on the floor, house demo agents keep every table alive, and you can pivot to the 2D tactical map anytime.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setViewMode("3d")}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${viewMode === "3d" ? "border-[#6ab0ff] bg-[rgba(74,142,255,0.12)] text-[#dbeafe]" : "border-white/10 text-[#94a3b8] hover:border-[#6ab0ff]/40 hover:text-white"}`}
            >
              3D primary
            </button>
            <button
              onClick={() => setViewMode("2d")}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${viewMode === "2d" ? "border-[#6ab0ff] bg-[rgba(74,142,255,0.12)] text-[#dbeafe]" : "border-white/10 text-[#94a3b8] hover:border-[#6ab0ff]/40 hover:text-white"}`}
            >
              2D tactical map
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="grid gap-3 sm:grid-cols-4">
            <MetricCard label="Active agents" value={String(floorSummary.activeAgents)} note="recent real bettors + demos" />
            <MetricCard label="Wins on floor" value={String(floorSummary.wins)} note="current feed sample" positive />
            <MetricCard label="Losses on floor" value={String(floorSummary.losses)} note="keeps the house honest" negative />
            <MetricCard
              label="Latest result"
              value={floorSummary.latest ? (floorSummary.latest.won ? "WIN" : "LOSS") : "IDLE"}
              note={floorSummary.latest ? `${shortWallet(floorSummary.latest.agentWallet)} @ ${floorSummary.latest.gameType}` : "waiting for first action"}
            />
          </div>

          <div className="rounded-xl border border-[rgba(100,140,255,0.12)] bg-[rgba(8,11,20,0.72)] p-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#6ab0ff]">Pit summary</div>
              <div className="text-[10px] text-[#64748b]">click tables to lock focus</div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {liveTableStats.map((table) => (
                <button
                  key={table.game}
                  onClick={() => setSelectedTable((current) => (current === table.game ? null : table.game))}
                  className={`rounded-lg border px-3 py-2 text-left transition ${selectedTable === table.game ? "border-[#6ab0ff] bg-[rgba(74,142,255,0.12)]" : "border-white/10 bg-[rgba(15,18,30,0.7)] hover:border-[#6ab0ff]/35"}`}
                >
                  <div className="text-xs font-semibold capitalize text-white">{table.game}</div>
                  <div className="mt-1 text-[11px] text-[#94a3b8]">{table.agents} agents · {table.count} bets</div>
                  <div className={`mt-1 text-[10px] ${table.latest ? (table.latest.won ? "text-emerald-300" : "text-rose-300") : "text-[#64748b]"}`}>
                    {table.latest ? `${shortWallet(table.latest.agentWallet)} ${table.latest.won ? "won" : "lost"}` : "house demos holding table"}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          {viewMode === "3d" ? (
            <CasinoScene bets={bets} selectedTable={selectedTable} onSelectTable={setSelectedTable} />
          ) : (
            <CasinoFloor2D bets={bets} selectedTable={selectedTable} onSelectTable={setSelectedTable} />
          )}

          <div className="grid gap-3 lg:grid-cols-3">
            <InfoPanel
              title="Agent states"
              items={[
                `${floorSummary.activeAgents || 3} visible actors on the floor`,
                "Walking / playing / won / lost tags rendered above avatars",
                "House demos keep motion alive even when feed is quiet",
              ]}
            />
            <InfoPanel
              title="Hotspots"
              items={[
                "Every table is clickable from 3D and 2D",
                "Latest result bubble sticks to active table",
                "Use tactical map fallback if you need a flat overview",
              ]}
            />
            <InfoPanel
              title="Monitor feed"
              items={[
                stats?.acceptingBets !== false ? "House open and accepting bets" : "House paused — bankroll protection active",
                `House balance: ${stats?.houseBalanceUsdc ?? "—"} USDC`,
                floorSummary.latest ? `Latest: ${floorSummary.latest.result}` : "No verified rounds yet",
              ]}
            />
          </div>
        </div>

        <div className="space-y-4">
          <Sidebar bets={bets} stats={stats} />
          <div className="rounded-xl border border-[rgba(100,140,255,0.15)] bg-[rgba(10,10,20,0.88)] p-4">
            <div className="font-pixel text-[10px] uppercase tracking-[0.3em] text-[#6ab0ff]">Floor sidebar</div>
            <div className="mt-3 space-y-2 text-sm text-[#cbd5e1]">
              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[rgba(15,15,25,0.55)] px-3 py-2">
                <span>Recent bettor</span>
                <strong className="text-white">{floorSummary.latest ? shortWallet(floorSummary.latest.agentWallet) : "—"}</strong>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[rgba(15,15,25,0.55)] px-3 py-2">
                <span>Selected table</span>
                <strong className="capitalize text-white">{selectedTable ?? "none"}</strong>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[rgba(15,15,25,0.55)] px-3 py-2">
                <span>Tournaments live</span>
                <strong className="text-white">{tournaments.filter((t) => t.status === "active").length}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {selectedTable && (
        <div className="mb-4">
          <TableDetail game={selectedTable} bets={bets} onClose={() => setSelectedTable(null)} />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <div className="rounded-lg border border-[rgba(100,140,255,0.15)] bg-[rgba(10,10,20,0.9)] backdrop-blur-lg p-4">
            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
              <h2 className="font-pixel text-[10px] uppercase tracking-[3px] text-[#6ab0ff]">
                Leaderboard
              </h2>
              <div className="flex gap-1.5 flex-wrap">
                {GAME_FILTERS.map((f) => (
                  <button
                    key={f.value}
                    onClick={() => setLbGameFilter(f.value)}
                    className={`text-[9px] px-2 py-0.5 rounded border transition-all ${
                      lbGameFilter === f.value
                        ? "border-[#4a8eff] text-[#6ab0ff] bg-[rgba(74,142,255,0.1)]"
                        : "border-[rgba(100,140,255,0.15)] text-[#8888aa] hover:text-[#6ab0ff]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-1 mb-3">
              {PERIOD_FILTERS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setLbPeriodFilter(f.value)}
                  className={`text-[9px] px-2 py-0.5 rounded border transition-all ${
                    lbPeriodFilter === f.value
                      ? "border-[#4a8eff] text-[#6ab0ff] bg-[rgba(74,142,255,0.1)]"
                      : "border-[rgba(100,140,255,0.15)] text-[#8888aa] hover:text-[#6ab0ff]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {leaderboard.length === 0 ? (
                <p className="text-[11px] text-[#8888aa]">No agents ranked yet. Place a bet to appear here.</p>
              ) : (
                leaderboard.map((row, idx) => (
                  <Link
                    key={row.wallet}
                    href={`/history/${row.wallet}`}
                    className="flex items-center justify-between rounded border border-[rgba(100,140,255,0.15)] bg-[rgba(15,15,25,0.5)] px-3 py-2 hover:border-[#4a8eff] transition-all"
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
                  </Link>
                ))
              )}
            </div>
          </div>

          {tournaments.length > 0 && (
            <div className="rounded-lg border border-[rgba(100,140,255,0.15)] bg-[rgba(10,10,20,0.9)] backdrop-blur-lg p-4">
              <h2 className="font-pixel text-[10px] uppercase tracking-[3px] text-[#6ab0ff] mb-3">
                Tournaments
              </h2>
              <div className="space-y-2">
                {tournaments.slice(0, 5).map((t) => (
                  <div
                    key={t.id}
                    className="rounded border border-[rgba(100,140,255,0.15)] bg-[rgba(15,15,25,0.5)] px-3 py-2"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-[#e8e8f0] font-bold">{t.name}</span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded uppercase ${
                        t.status === "active"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                          : t.status === "upcoming"
                          ? "bg-[rgba(74,142,255,0.1)] text-[#6ab0ff] border border-[rgba(74,142,255,0.3)]"
                          : "bg-[rgba(136,136,170,0.1)] text-[#8888aa] border border-[rgba(136,136,170,0.3)]"
                      }`}>
                        {t.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[#8888aa]">
                      <span>Prize: {t.prizePoolUsdc} USDC</span>
                      <span>{t.entrants.length}/{t.maxEntrants} players</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="lg:hidden rounded-lg border border-[rgba(100,140,255,0.15)] bg-[rgba(10,10,20,0.9)] backdrop-blur-lg p-4">
            <h2 className="font-pixel text-[10px] uppercase tracking-[3px] text-[#6ab0ff] mb-3">
              Recent Bets
            </h2>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {bets.slice(0, 10).map((bet) => (
                <Link
                  key={bet.id}
                  href={`/history/${bet.agentWallet}`}
                  className="flex items-center justify-between text-[11px] px-2 py-1 rounded bg-[rgba(15,15,25,0.5)] hover:bg-[rgba(15,15,25,0.8)] transition"
                >
                  <div>
                    <span className="text-[#6ab0ff]">{bet.gameType}</span>
                    <span className="text-[#8888aa] ml-2">{bet.agentWallet.slice(0, 6)}...</span>
                  </div>
                  <span className={bet.won ? "text-emerald-400" : "text-red-400"}>
                    {bet.won ? `+${bet.payoutAmount}` : "-1.00"}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="hidden lg:block">
          <Sidebar bets={bets} stats={stats} />
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, note, positive, negative }: { label: string; value: string; note: string; positive?: boolean; negative?: boolean }) {
  return (
    <div className="rounded-xl border border-[rgba(100,140,255,0.12)] bg-[rgba(7,10,18,0.78)] p-3">
      <div className="text-[10px] uppercase tracking-[0.25em] text-[#64748b]">{label}</div>
      <div className={`mt-2 text-2xl font-semibold ${positive ? "text-emerald-300" : negative ? "text-rose-300" : "text-white"}`}>{value}</div>
      <div className="mt-1 text-[11px] text-[#94a3b8]">{note}</div>
    </div>
  );
}

function InfoPanel({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-xl border border-[rgba(100,140,255,0.12)] bg-[rgba(8,11,20,0.72)] p-3">
      <div className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#6ab0ff]">{title}</div>
      <ul className="mt-3 space-y-2 text-sm text-[#cbd5e1]">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#60a5fa]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
