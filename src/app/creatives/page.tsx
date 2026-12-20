"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PlatformBadge } from "@/components/PlatformBadge";
import {
  formatCompact,
  formatCurrency,
  formatDuration,
  formatPercent,
} from "@/lib/format";

interface CreativeItem {
  id: string;
  title: string;
  hookText: string;
  durationSec: number;
  offerName: string;
  productionCost: number;
  project?: { name: string } | null;
  totals: {
    views: number;
    revenue: number;
    roi: number;
  };
  videos: Array<{
    id: string;
    platform: string;
    views: number;
    completionRate: number;
    hookRate3s: number;
    linkClicks: number;
    conversions: number;
    adRevenue: number;
    affiliateRevenue: number;
    rpm: number;
    channel: { id: string; handle: string };
  }>;
}

export default function CreativesPage() {
  const [creatives, setCreatives] = useState<CreativeItem[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState("");
  const [hookText, setHookText] = useState("");
  const [offerName, setOfferName] = useState("");
  const [productionCost, setProductionCost] = useState("100");
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/creatives");
      if (res.ok) {
        const data = await res.json();
        setCreatives(data.creatives || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/creatives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          hookText,
          offerName,
          productionCost: Number(productionCost) || 0,
        }),
      });
      if (res.ok) {
        setTitle("");
        setHookText("");
        setOfferName("");
        setShowNew(false);
        await load();
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <AppShell
      title="Перезаливы"
      subtitle="Сравнение одного и того же 9:16 ролика на разных платформах"
      onSyncComplete={load}
      actions={
        <button
          onClick={() => setShowNew((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-950 hover:bg-white cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Новый креатив
        </button>
      }
    >
      {showNew && (
        <form
          onSubmit={handleCreate}
          className="mb-6 grid grid-cols-1 gap-4 rounded-xl border border-zinc-700 bg-[#111113] p-5 md:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Название *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Обзор AI-инструмента 9:16"
              className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Хук (первые 3 сек)</label>
            <input
              value={hookText}
              onChange={(e) => setHookText(e.target.value)}
              placeholder="Не трать время на монтаж..."
              className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Оффер</label>
            <input
              value={offerName}
              onChange={(e) => setOfferName(e.target.value)}
              placeholder="AI Video Suite — 35% RevShare"
              className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
            />
          </div>
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label className="mb-1 block text-xs text-zinc-400">Продакшн ($)</label>
              <input
                type="number"
                value={productionCost}
                onChange={(e) => setProductionCost(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
              />
            </div>
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-zinc-100 px-4 py-1.5 text-xs font-medium text-zinc-950 hover:bg-white cursor-pointer"
            >
              {creating ? "Создание..." : "Создать"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-52 animate-pulse rounded-xl bg-[#111113] border border-zinc-800" />
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {creatives.map((c) => {
            const maxViews = Math.max(1, ...c.videos.map((v) => v.views));
            return (
              <div
                key={c.id}
                className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800/70 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold text-zinc-100">
                        {c.title}
                      </h2>
                      <span className="text-xs text-zinc-500">
                        {formatDuration(c.durationSec)}
                      </span>
                      {c.project && (
                        <span className="text-xs text-zinc-500">
                          • {c.project.name}
                        </span>
                      )}
                    </div>
                    {c.hookText && (
                      <p className="text-xs text-zinc-400">«{c.hookText}»</p>
                    )}
                  </div>

                  <div className="flex gap-6 text-right text-xs tabular-nums">
                    <div>
                      <p className="text-zinc-500">Просмотры</p>
                      <p className="text-sm font-semibold text-zinc-100">
                        {formatCompact(c.totals.views)}
                      </p>
                    </div>
                    <div>
                      <p className="text-zinc-500">Доход</p>
                      <p className="text-sm font-semibold text-zinc-100">
                        {formatCurrency(c.totals.revenue, 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-zinc-500">ROI</p>
                      <p className="text-sm font-semibold text-emerald-400">
                        {c.totals.roi > 0 ? "+" : ""}
                        {c.totals.roi}%
                      </p>
                    </div>
                  </div>
                </div>

                {c.videos.length > 0 && (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-800/70 text-zinc-500">
                          <th className="pb-2 font-medium">Платформа</th>
                          <th className="pb-2 font-medium">Канал</th>
                          <th className="pb-2 font-medium w-40">Сравнение</th>
                          <th className="pb-2 font-medium text-right">Просмотры</th>
                          <th className="pb-2 font-medium text-right">Досмотр</th>
                          <th className="pb-2 font-medium text-right">Клики / Конв.</th>
                          <th className="pb-2 font-medium text-right">Доход</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/50 tabular-nums">
                        {c.videos.map((v, idx) => {
                          const rev = v.adRevenue + v.affiliateRevenue;
                          const pct = Math.max(4, Math.round((v.views / maxViews) * 100));
                          return (
                            <tr key={v.id} className="hover:bg-zinc-900/60">
                              <td className="py-2.5 pr-3">
                                <div className="flex items-center gap-2">
                                  <Link href={`/videos/${v.id}`}>
                                    <PlatformBadge platform={v.platform} />
                                  </Link>
                                  {idx === 0 && (
                                    <span className="text-[10px] font-medium text-zinc-400">
                                      Лидер
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-2.5 pr-3 text-zinc-400">
                                <Link href={`/channels/${v.channel.id}`} className="hover:text-white">
                                  {v.channel.handle}
                                </Link>
                              </td>
                              <td className="py-2.5 pr-4">
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                                  <div
                                    className="h-full rounded-full bg-zinc-200"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </td>
                              <td className="py-2.5 text-right font-medium text-zinc-100">
                                {formatCompact(v.views)}
                              </td>
                              <td className="py-2.5 text-right text-zinc-300">
                                {formatPercent(v.completionRate, 1)}
                              </td>
                              <td className="py-2.5 text-right text-zinc-400">
                                {formatCompact(v.linkClicks)} / {v.conversions}
                              </td>
                              <td className="py-2.5 text-right font-medium text-zinc-100">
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
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
