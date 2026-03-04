import { StatsCards } from "@/components/StatsCards";
import { getStats } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function StatsPage() {
  const stats = getStats();

  return (
    <div className="mx-auto max-w-6xl px-4 pt-24 pb-12 sm:px-6">
      <h1 className="font-pixel text-sm uppercase tracking-[3px] text-[#6ab0ff]">
        House Statistics
      </h1>
      <p className="mt-3 text-sm text-[#8888aa]">
        Live metrics for The Clawsino bankroll performance.
      </p>
      <div className="mt-6">
        <StatsCards stats={stats} />
      </div>
    </div>
  );
}
