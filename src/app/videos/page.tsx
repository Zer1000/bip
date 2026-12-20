"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Play, Search } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PlatformBadge } from "@/components/PlatformBadge";
import { PLATFORM_LIST } from "@/lib/platforms";
import {
  formatCompact,
  formatCurrency,
  formatDuration,
  formatPercent,
  calcEr,
} from "@/lib/format";

interface VideoRow {
  id: string;
  platform: string;
  title: string;
  durationSec: number;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  completionRate: number;
  hookRate3s: number;
  linkClicks: number;
  conversions: number;
  adRevenue: number;
  affiliateRevenue: number;
  rpm: number;
  isViral: boolean;
  channel: { id: string; handle: string };
}

export default function VideosPage() {
  const [videos, setVideos] = useState<VideoRow[]>([]);
  const [platform, setPlatform] = useState("");
  const [sortBy, setSortBy] = useState("views");
  const [viralOnly, setViralOnly] = useState(false);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ sortBy });
      if (platform) params.set("platform", platform);
      if (viralOnly) params.set("viralOnly", "true");
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/videos?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setVideos(data.videos || []);
      }
    } finally {
      setLoading(false);
    }
  }, [platform, sortBy, viralOnly, q]);

  useEffect(() => {
    const t = setTimeout(load, 180);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <AppShell
      title="Видео"
      subtitle={`Всего роликов: ${videos.length}`}
      onSyncComplete={load}
    >
      <div className="mb-5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Поиск по названию или @каналу..."
            className="w-full rounded-lg border border-zinc-800 bg-[#111113] py-1.5 pl-8 pr-3 text-xs text-white outline-none focus:border-zinc-600"
          />
        </div>

        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-[#111113] px-3 py-1.5 text-xs text-zinc-200 outline-none focus:border-zinc-600"
        >
          <option value="">Все платформы</option>
          {PLATFORM_LIST.map((p) => (
            <option key={p.key} value={p.key}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-[#111113] px-3 py-1.5 text-xs text-zinc-200 outline-none focus:border-zinc-600"
        >
          <option value="views">По просмотрам</option>
          <option value="revenue">По доходу</option>
          <option value="completion">По досмотру</option>
          <option value="clicks">По кликам</option>
          <option value="recent">Сначала свежие</option>
        </select>

        <button
          onClick={() => setViralOnly((v) => !v)}
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
            viralOnly
              ? "border-zinc-500 bg-zinc-800 text-white"
              : "border-zinc-800 bg-[#111113] text-zinc-400 hover:text-zinc-200"
          }`}
        >
          Только вирусные
        </button>
      </div>

      <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-11 animate-pulse rounded-lg bg-zinc-900" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500">
                  <th className="pb-2.5 font-medium">Видео</th>
                  <th className="pb-2.5 font-medium">Платформа / Канал</th>
                  <th className="pb-2.5 font-medium text-right">Просмотры</th>
                  <th className="pb-2.5 font-medium text-right">ER</th>
                  <th className="pb-2.5 font-medium text-right">Хук 3с</th>
                  <th className="pb-2.5 font-medium text-right">Досмотр</th>
                  <th className="pb-2.5 font-medium text-right">Клики / Конв.</th>
                  <th className="pb-2.5 font-medium text-right">Доход</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50 tabular-nums">
                {videos.map((v) => {
                  const er = calcEr(v.views, v.likes, v.comments, v.shares, v.saves);
                  const rev = v.adRevenue + v.affiliateRevenue;
                  return (
                    <tr key={v.id} className="hover:bg-zinc-900/60">
                      <td className="py-3 pr-4 max-w-[320px]">
                        <Link
                          href={`/videos/${v.id}`}
                          className="flex items-center gap-3 font-medium text-zinc-100 hover:text-white"
                        >
                          <div className="flex h-9 w-6 shrink-0 items-center justify-center rounded border border-zinc-800 bg-zinc-900 text-zinc-500">
                            <Play className="h-2.5 w-2.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="line-clamp-1">{v.title}</p>
                            <p className="text-[11px] font-normal text-zinc-500">
                              {formatDuration(v.durationSec)}
                              {v.isViral && " • Вирусный"}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <PlatformBadge platform={v.platform} short />
                          <Link
                            href={`/channels/${v.channel.id}`}
                            className="text-zinc-400 hover:text-white"
                          >
                            {v.channel.handle}
                          </Link>
                        </div>
                      </td>
                      <td className="py-3 text-right font-medium text-zinc-100">
                        {formatCompact(v.views)}
                      </td>
                      <td className="py-3 text-right text-zinc-400">
                        {formatPercent(er, 1)}
                      </td>
                      <td className="py-3 text-right text-zinc-400">
                        {formatPercent(v.hookRate3s, 1)}
                      </td>
                      <td className="py-3 text-right text-zinc-200">
                        {formatPercent(v.completionRate, 1)}
                      </td>
                      <td className="py-3 text-right text-zinc-400">
                        {formatCompact(v.linkClicks)} / {v.conversions}
                      </td>
                      <td className="py-3 text-right font-medium text-zinc-100">
                        {formatCurrency(rev, 0)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
