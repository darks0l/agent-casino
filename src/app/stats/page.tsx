"use client";

import { useEffect, useState } from "react";
import { StatsCards } from "@/components/StatsCards";
import { HouseStats } from "@/lib/types";

export default function StatsPage() {
  const [stats, setStats] = useState<HouseStats | null>(null);

  useEffect(() => {
    const load = async () => {
      const res = await fetch("/api/stats");
      if (res.ok) setStats(await res.json());
    };
    void load();
    const id = setInterval(() => void load(), 5000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-24 pb-12 sm:px-6">
      <h1 className="font-pixel text-sm uppercase tracking-[3px] text-[#6ab0ff]">
        House Statistics
      </h1>
      <p className="mt-3 text-sm text-[#8888aa]">
        Live metrics for The Clawsino bankroll performance.
      </p>
      <div className="mt-6">
        {stats ? <StatsCards stats={stats} /> : <p className="text-[#8888aa] text-sm">Loading...</p>}
      </div>
    </div>
  );
}
