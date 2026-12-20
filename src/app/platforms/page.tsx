"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PlatformBadge } from "@/components/PlatformBadge";
import { PLATFORM_LIST } from "@/lib/platforms";
import { formatCompact, formatCurrency, formatPercent } from "@/lib/format";

interface PlatformStat {
  platform: string;
  channelsCount: number;
  videosCount: number;
  views: number;
  revenue: number;
  avgCompletion: number;
  roi: number;
}

export default function PlatformsPage() {
  const [stats, setStats] = useState<PlatformStat[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/analytics/overview?days=30");
      if (res.ok) {
        const data = await res.json();
        setStats(data.platformBreakdown || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const byKey = new Map(stats.map((s) => [s.platform, s]));

  return (
    <AppShell
      title="Платформы"
      subtitle="Все вертикальные 9:16 площадки"
      onSyncComplete={load}
      actions={
        <Link
          href="/integrations"
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-950 hover:bg-white"
        >
          <Plus className="h-3.5 w-3.5" />
          Подключить
        </Link>
      }
    >
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl bg-[#111113] border border-zinc-800" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {PLATFORM_LIST.map((meta) => {
            const st = byKey.get(meta.key);
            return (
              <Link
                key={meta.key}
                href={`/platforms/${meta.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-zinc-800/80 bg-[#111113] p-5 transition hover:border-zinc-700"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <PlatformBadge platform={meta.key} />
                    <span className="text-xs text-zinc-500">
                      {st ? `${st.channelsCount} кан. • ${st.videosCount} рол.` : "Нет каналов"}
                    </span>
                  </div>
                  <p className="mt-3 text-xs text-zinc-500 leading-relaxed">
                    {meta.description}
                  </p>
                </div>

                {st ? (
                  <div className="mt-5 grid grid-cols-3 gap-3 border-t border-zinc-800/70 pt-4 text-xs tabular-nums">
                    <div>
                      <p className="text-zinc-500">Просмотры</p>
                      <p className="mt-0.5 text-sm font-semibold text-zinc-100">
                        {formatCompact(st.views)}
                      </p>
                    </div>
                    <div>
                      <p className="text-zinc-500">Досмотр</p>
                      <p className="mt-0.5 text-sm font-semibold text-zinc-200">
                        {formatPercent(st.avgCompletion, 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-zinc-500">Доход / ROI</p>
                      <p className="mt-0.5 text-sm font-semibold text-emerald-400">
                        {formatCurrency(st.revenue, 0)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 border-t border-zinc-800/70 pt-4 flex items-center justify-between text-xs text-zinc-400 group-hover:text-white">
                    <span>Подключить аккаунт</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
