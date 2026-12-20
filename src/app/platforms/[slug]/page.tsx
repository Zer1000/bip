"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Eye, DollarSign, TrendingUp, Users, Plus, Play } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard } from "@/components/KpiCard";
import { PlatformBadge } from "@/components/PlatformBadge";
import { ViewsTrendChart, RevenueSpendChart } from "@/components/Charts";
import { getPlatformBySlug } from "@/lib/platforms";
import { formatCompact, formatCurrency, formatPercent, calcRoi } from "@/lib/format";

interface PlatformOverview {
  kpis: {
    views: number;
    followers: number;
    followersDelta: number;
    totalRevenue: number;
    spend: number;
    profit: number;
    roi: number;
    rpm: number;
    avgEr: number;
    avgCompletion: number;
    channelsCount: number;
    videosCount: number;
  };
  timeSeries: Array<{ date: string; views: number; revenue: number; spend: number }>;
  topChannels: Array<{
    id: string;
    handle: string;
    displayName: string;
    followers: number;
    totalViews: number;
    avgCompletion: number;
    adRevenue: number;
    affiliateRevenue: number;
    adSpend: number;
  }>;
  topVideos: Array<{
    id: string;
    title: string;
    views: number;
    completionRate: number;
    hookRate3s: number;
    linkClicks: number;
    adRevenue: number;
    affiliateRevenue: number;
    channel: { id: string; handle: string };
  }>;
}

export default function PlatformDetailPage() {
  const params = useParams<{ slug: string }>();
  const meta = getPlatformBySlug(params.slug);
  const [days, setDays] = useState(30);
  const [data, setData] = useState<PlatformOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!meta) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/analytics/overview?days=${days}&platform=${meta.key}`
      );
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, [days, meta]);

  useEffect(() => {
    load();
  }, [load]);

  if (!meta) {
    return (
      <AppShell title="Платформа не найдена">
        <p className="text-xs text-zinc-500">Проверьте URL платформы.</p>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={meta.name}
      subtitle={meta.description}
      onSyncComplete={load}
      actions={
        <>
          <div className="flex rounded-lg border border-zinc-800 bg-[#111113] p-0.5 text-xs">
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  days === d ? "bg-zinc-800 text-white" : "text-zinc-500"
                }`}
              >
                {d} дн.
              </button>
            ))}
          </div>
          <Link
            href="/integrations"
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-950 hover:bg-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Добавить
          </Link>
        </>
      }
    >
      {loading && !data ? (
        <div className="h-64 animate-pulse rounded-xl bg-[#111113] border border-zinc-800" />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label={`Просмотры (${days} дн.)`}
              value={formatCompact(data.kpis.views)}
              badge={`Досмотр ${data.kpis.avgCompletion}%`}
              sublabel={`${data.kpis.videosCount} роликов • ER ${data.kpis.avgEr}%`}
              icon={Eye}
            />
            <KpiCard
              label="Подписчики"
              value={formatCompact(data.kpis.followers)}
              badge={`+${formatCompact(data.kpis.followersDelta)}`}
              badgeTone="positive"
              sublabel={`${data.kpis.channelsCount} каналов`}
              icon={Users}
            />
            <KpiCard
              label="Доход"
              value={formatCurrency(data.kpis.totalRevenue, 0)}
              badge={`RPM $${data.kpis.rpm.toFixed(2)}`}
              sublabel="Монетизация и офферы"
              icon={DollarSign}
            />
            <KpiCard
              label="Прибыль"
              value={formatCurrency(data.kpis.profit, 0)}
              badge={`ROI ${data.kpis.roi > 0 ? "+" : ""}${data.kpis.roi}%`}
              badgeTone={data.kpis.roi >= 0 ? "positive" : "negative"}
              sublabel={`Расход: ${formatCurrency(data.kpis.spend)}`}
              icon={TrendingUp}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
              <h2 className="mb-3 text-sm font-semibold text-zinc-100">
                Просмотры по дням
              </h2>
              <ViewsTrendChart data={data.timeSeries} height={240} />
            </div>
            <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
              <h2 className="mb-3 text-sm font-semibold text-zinc-100">
                Доход и расход
              </h2>
              <RevenueSpendChart data={data.timeSeries} height={240} />
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
            <h2 className="mb-4 text-sm font-semibold text-zinc-100">
              Каналы ({data.topChannels.length})
            </h2>
            {data.topChannels.length === 0 ? (
              <p className="text-xs text-zinc-500">Нет подключённых аккаунтов.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {data.topChannels.map((ch) => {
                  const rev = ch.adRevenue + ch.affiliateRevenue;
                  const roi = calcRoi(rev, ch.adSpend);
                  return (
                    <Link
                      key={ch.id}
                      href={`/channels/${ch.id}`}
                      className="rounded-lg border border-zinc-800/80 bg-[#0a0a0b] p-4 transition hover:border-zinc-700"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-zinc-100">{ch.handle}</p>
                          <p className="text-xs text-zinc-500">{ch.displayName}</p>
                        </div>
                        <PlatformBadge platform={meta.key} short />
                      </div>
                      <div className="mt-4 grid grid-cols-3 gap-2 text-xs tabular-nums">
                        <div>
                          <p className="text-zinc-500">Просмотры</p>
                          <p className="font-medium text-zinc-100">{formatCompact(ch.totalViews)}</p>
                        </div>
                        <div>
                          <p className="text-zinc-500">Досмотр</p>
                          <p className="font-medium text-zinc-200">{formatPercent(ch.avgCompletion, 1)}</p>
                        </div>
                        <div>
                          <p className="text-zinc-500">Доход</p>
                          <p className="font-medium text-emerald-400">
                            {formatCurrency(rev, 0)} ({roi.toFixed(0)}%)
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
            <h2 className="mb-4 text-sm font-semibold text-zinc-100">
              Ролики ({data.topVideos.length})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-500">
                    <th className="pb-2.5 font-medium">Видео</th>
                    <th className="pb-2.5 font-medium">Канал</th>
                    <th className="pb-2.5 font-medium text-right">Просмотры</th>
                    <th className="pb-2.5 font-medium text-right">Хук 3с</th>
                    <th className="pb-2.5 font-medium text-right">Досмотр</th>
                    <th className="pb-2.5 font-medium text-right">Клики</th>
                    <th className="pb-2.5 font-medium text-right">Доход</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50 tabular-nums">
                  {data.topVideos.map((v) => (
                    <tr key={v.id} className="hover:bg-zinc-900/60">
                      <td className="py-3 pr-4">
                        <Link
                          href={`/videos/${v.id}`}
                          className="flex items-center gap-2.5 font-medium text-zinc-100 hover:text-white"
                        >
                          <Play className="h-3 w-3 shrink-0 text-zinc-500" />
                          <span className="line-clamp-1">{v.title}</span>
                        </Link>
                      </td>
                      <td className="py-3 text-zinc-400">{v.channel.handle}</td>
                      <td className="py-3 text-right font-medium text-zinc-100">
                        {formatCompact(v.views)}
                      </td>
                      <td className="py-3 text-right text-zinc-400">{v.hookRate3s}%</td>
                      <td className="py-3 text-right text-zinc-200">{v.completionRate}%</td>
                      <td className="py-3 text-right text-zinc-400">{formatCompact(v.linkClicks)}</td>
                      <td className="py-3 text-right font-medium text-zinc-100">
                        {formatCurrency(v.adRevenue + v.affiliateRevenue, 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
