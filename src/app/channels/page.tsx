"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, RefreshCw, Search } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PlatformBadge } from "@/components/PlatformBadge";
import { PLATFORM_LIST } from "@/lib/platforms";
import {
  formatCompact,
  formatCurrency,
  formatPercent,
  formatRelativeTime,
  calcRoi,
} from "@/lib/format";

interface ChannelItem {
  id: string;
  platform: string;
  handle: string;
  displayName: string;
  connectionMode: string;
  followers: number;
  totalViews: number;
  engagementRate: number;
  avgCompletion: number;
  adSpend: number;
  adRevenue: number;
  affiliateRevenue: number;
  lastSyncedAt: string;
  project?: { id: string; name: string } | null;
  _count: { videos: number };
}

export default function ChannelsPage() {
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [platform, setPlatform] = useState("");
  const [search, setSearch] = useState("");
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (platform) params.set("platform", platform);
      const res = await fetch(`/api/channels?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setChannels(data.channels || []);
      }
    } finally {
      setLoading(false);
    }
  }, [platform]);

  useEffect(() => {
    load();
  }, [load]);

  async function syncOne(e: React.MouseEvent, id: string) {
    e.preventDefault();
    e.stopPropagation();
    setSyncingId(id);
    try {
      await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelId: id }),
      });
      await load();
    } finally {
      setSyncingId(null);
    }
  }

  const filtered = channels.filter(
    (c) =>
      c.handle.toLowerCase().includes(search.toLowerCase()) ||
      c.displayName.toLowerCase().includes(search.toLowerCase()) ||
      (c.project?.name || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell
      title="Каналы"
      subtitle={`Подключено аккаунтов: ${channels.length}`}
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
      <div className="mb-5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по @handle, названию или проекту..."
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
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl bg-[#111113] border border-zinc-800" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((ch) => {
            const rev = ch.adRevenue + ch.affiliateRevenue;
            const roi = calcRoi(rev, ch.adSpend);
            return (
              <Link
                key={ch.id}
                href={`/channels/${ch.id}`}
                className="group flex flex-col justify-between rounded-xl border border-zinc-800/80 bg-[#111113] p-5 transition hover:border-zinc-700"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-zinc-100 group-hover:text-white">
                        {ch.handle}
                      </p>
                      <p className="truncate text-xs text-zinc-500">
                        {ch.displayName}
                      </p>
                    </div>
                    <PlatformBadge platform={ch.platform} short />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500">
                    {ch.project && <span>{ch.project.name} •</span>}
                    <span>{ch._count.videos} видео</span>
                    <span>• {ch.connectionMode}</span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3 border-t border-zinc-800/70 pt-3.5 text-xs tabular-nums">
                  <div>
                    <p className="text-zinc-500">Просмотры</p>
                    <p className="mt-0.5 font-medium text-zinc-100">
                      {formatCompact(ch.totalViews)}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Подписчики</p>
                    <p className="mt-0.5 font-medium text-zinc-200">
                      {formatCompact(ch.followers)}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Досмотр</p>
                    <p className="mt-0.5 font-medium text-zinc-200">
                      {formatPercent(ch.avgCompletion, 0)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-zinc-800/60 pt-3 text-xs tabular-nums">
                  <div>
                    <span className="font-medium text-zinc-100">
                      {formatCurrency(rev, 0)}
                    </span>
                    <span className="ml-2 text-emerald-400">
                      ROI {roi > 0 ? "+" : ""}
                      {roi.toFixed(0)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-zinc-500">
                      {formatRelativeTime(ch.lastSyncedAt)}
                    </span>
                    <button
                      onClick={(e) => syncOne(e, ch.id)}
                      title="Обновить"
                      className="rounded-md border border-zinc-800 bg-[#0a0a0b] p-1 text-zinc-400 hover:border-zinc-700 hover:text-white cursor-pointer"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${syncingId === ch.id ? "animate-spin text-white" : ""}`}
                      />
                    </button>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
