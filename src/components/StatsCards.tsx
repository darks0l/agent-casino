import { HouseStats } from "@/lib/types";

export function StatsCards({ stats }: { stats: HouseStats }) {
  const cards = [
    { label: "House Balance", value: `${stats.houseBalanceUsdc ?? stats.bankrollUsdc} USDC`, highlight: true },
    { label: "Total Bets", value: String(stats.totalBets) },
    { label: "Total Wagered", value: `${stats.totalWageredUsdc} USDC` },
    { label: "Total Payouts", value: `${stats.totalPayoutsUsdc} USDC` },
    { label: "Win Rate", value: stats.winRate },
    { label: "Status", value: stats.acceptingBets !== false ? "🟢 OPEN" : "🔴 CLOSED" }
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => (
        <div key={card.label} className="pixel-panel p-4">
          <p className="text-[10px] uppercase tracking-wider text-[#8888aa]">{card.label}</p>
          <p className={`mt-2 text-lg ${card.highlight ? "text-[#6ab0ff] font-bold" : "text-[#e8e8f0]"}`}>
            {card.value}
          </p>
        </div>
      ))}
    </div>
  );
}
