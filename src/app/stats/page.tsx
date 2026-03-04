import { StatsCards } from "@/components/StatsCards";
import { getStats } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function StatsPage() {
  const stats = getStats();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <h1 className="font-pixel text-xs uppercase tracking-widest text-amber-500">
        House Statistics
      </h1>
      <p className="mt-3 text-sm text-slate-300">
        Live metrics for bankroll performance across all tracked bets.
      </p>
      <div className="mt-5">
        <StatsCards stats={stats} />
      </div>
    </div>
  );
}
