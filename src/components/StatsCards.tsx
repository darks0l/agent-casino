import { HouseStats } from "@/lib/types";

export function StatsCards({ stats }: { stats: HouseStats }) {
  const cards = [
    { label: "House Bankroll", value: `${stats.bankrollUsdc} USDC` },
    { label: "Total Bets", value: String(stats.totalBets) },
    { label: "Total Wagered", value: `${stats.totalWageredUsdc} USDC` },
    { label: "Total Payouts", value: `${stats.totalPayoutsUsdc} USDC` },
    { label: "Win Rate", value: stats.winRate }
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => (
        <div key={card.label} className="pixel-panel rounded-lg p-4">
          <p className="text-xs uppercase tracking-wide text-slate-400">{card.label}</p>
          <p className="mt-2 text-lg text-amber-400">{card.value}</p>
        </div>
      ))}
    </div>
  );
}
