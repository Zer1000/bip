"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Eye,
  Heart,
  DollarSign,
  TrendingUp,
  Plus,
  ArrowUpRight,
  Play,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard } from "@/components/KpiCard";
import { PlatformBadge } from "@/components/PlatformBadge";
import {
  ViewsTrendChart,
  PlatformComparisonChart,
  PlatformLinesChart,
  PlatformMiniChartsGrid,
  RevenueSpendChart,
} from "@/components/Charts";
import {
  formatCompact,
  formatCurrency,
  formatPercent,
  formatDuration,
  calcRoi,
} from "@/lib/format";

interface OverviewData {
  days: number;
  kpis: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
    saves: number;
    followers: number;
    followersDelta: number;
    watchTimeHours: number;
    linkClicks: number;
    conversions: number;
    adRevenue: number;
    affiliateRevenue: number;
    totalRevenue: number;
    spend: number;
    profit: number;
    roi: number;
    rpm: number;
    avgEr: number;
    avgCompletion: number;
    ctr: number;
    cr: number;
    channelsCount: number;
    videosCount: number;
  };
  timeSeries: Array<{
    date: string;
    views: number;
    revenue: number;
    spend: number;
    linkClicks: number;
    [key: string]: string | number;
  }>;
  platformBreakdown: Array<{
    platform: string;
    name: string;
    slug: string;
    color: string;
    channelsCount: number;
    videosCount: number;
    followers: number;
    views: number;
    revenue: number;
    spend: number;
    avgCompletion: number;
    er: number;
    rpm: number;
    roi: number;
  }>;
  topChannels: Array<{
    id: string;
    handle: string;
    displayName: string;
    platform: string;
    followers: number;
    totalViews: number;
    engagementRate: number;
    adRevenue: number;
    affiliateRevenue: number;
    adSpend: number;
    _count: { videos: number };
  }>;
  topVideos: Array<{
    id: string;
    title: string;
    platform: string;
    durationSec: number;
    views: number;
    completionRate: number;
    adRevenue: number;
    affiliateRevenue: number;
    isViral: boolean;
    channel: { id: string; handle: string };
  }>;
  projects: Array<{ id: string; name: string }>;
}

export default function DashboardPage() {
  const [days, setDays] = useState(30);
  const [projectId, setProjectId] = useState("");
  const [chartTab, setChartTab] = useState<
    "views" | "platformLines" | "platforms" | "money"
  >("views");
  const [platformChartMode, setPlatformChartMode] = useState<"single" | "grid">(
    "single"
  );
  const [platformMetric, setPlatformMetric] = useState<"views" | "revenue">(
    "views"
  );
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ days: String(days) });
      if (projectId) params.set("projectId", projectId);
      const res = await fetch(`/api/analytics/overview?${params.toString()}`);
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [days, projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const dailyAvgViews = data ? Math.round(data.kpis.views / Math.max(1, days)) : 0;

  return (
    <AppShell
      title="Обзор"
      subtitle="Сводная статистика со всех подключённых 9:16 площадок"
      onSyncComplete={loadData}
      actions={
        <>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-[#111113] px-3 py-1.5 text-xs text-zinc-200 outline-none focus:border-zinc-600"
          >
            <option value="">Все проекты</option>
            {data?.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <div className="flex rounded-lg border border-zinc-800 bg-[#111113] p-0.5 text-xs">
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`rounded-md px-2.5 py-1 font-medium transition cursor-pointer ${
                  days === d
                    ? "bg-zinc-800 text-white"
                    : "text-zinc-500 hover:text-zinc-200"
                }`}
              >
                {d} дн.
              </button>
            ))}
          </div>

          <Link
            href="/integrations"
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-950 transition hover:bg-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Подключить
          </Link>
        </>
      }
    >
      {loading && !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-zinc-800/80 bg-[#111113]"
            />
          ))}
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* 4 Primary KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label={`Просмотры (${days} дн.)`}
              value={formatCompact(data.kpis.views)}
              sublabel={`~${formatCompact(dailyAvgViews)} в день • ${data.kpis.videosCount} видео`}
              icon={Eye}
            />
            <KpiCard
              label="Средний досмотр"
              value={formatPercent(data.kpis.avgCompletion, 1)}
              badge={`ER ${formatPercent(data.kpis.avgEr, 1)}`}
              sublabel={`${formatCompact(data.kpis.likes)} лайков • ${formatCompact(data.kpis.shares)} репостов`}
              icon={Heart}
            />
            <KpiCard
              label="Общий доход"
              value={formatCurrency(data.kpis.totalRevenue, 0)}
              badge={`RPM $${data.kpis.rpm.toFixed(2)}`}
              badgeTone="neutral"
              sublabel={`Офферы ${formatCurrency(data.kpis.affiliateRevenue)} • Монетизация ${formatCurrency(data.kpis.adRevenue)}`}
              icon={DollarSign}
            />
            <KpiCard
              label="Чистая прибыль"
              value={formatCurrency(data.kpis.profit, 0)}
              badge={`ROI ${data.kpis.roi > 0 ? "+" : ""}${data.kpis.roi}%`}
              badgeTone={data.kpis.roi >= 0 ? "positive" : "negative"}
              sublabel={`Расход: ${formatCurrency(data.kpis.spend)}`}
              icon={TrendingUp}
            />
          </div>

          {/* Compact Secondary Metrics Strip */}
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-zinc-800/80 bg-[#111113] px-5 py-3.5 sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <p className="text-[11px] text-zinc-500">Каналы</p>
              <p className="mt-0.5 text-sm font-semibold text-zinc-100 tabular-nums">
                {data.kpis.channelsCount}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Подписчики</p>
              <p className="mt-0.5 text-sm font-semibold text-zinc-100 tabular-nums">
                {formatCompact(data.kpis.followers)}
                <span className="ml-1.5 text-[11px] font-normal text-emerald-400">
                  +{formatCompact(data.kpis.followersDelta)}
                </span>
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Клики по ссылкам</p>
              <p className="mt-0.5 text-sm font-semibold text-zinc-100 tabular-nums">
                {formatCompact(data.kpis.linkClicks)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">CTR (клики / просм.)</p>
              <p className="mt-0.5 text-sm font-semibold text-zinc-100 tabular-nums">
                {formatPercent(data.kpis.ctr, 2)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Конверсии (CR)</p>
              <p className="mt-0.5 text-sm font-semibold text-zinc-100 tabular-nums">
                {formatCompact(data.kpis.conversions)}
                <span className="ml-1.5 text-[11px] font-normal text-zinc-500">
                  ({formatPercent(data.kpis.cr, 1)})
                </span>
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Время просмотра</p>
              <p className="mt-0.5 text-sm font-semibold text-zinc-100 tabular-nums">
                {formatCompact(data.kpis.watchTimeHours)} ч
              </p>
            </div>
          </div>

          {/* Main Chart Section */}
          <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap rounded-lg border border-zinc-800 bg-[#0a0a0b] p-0.5 text-xs">
                <button
                  onClick={() => setChartTab("views")}
                  className={`rounded-md px-3 py-1.5 font-medium transition cursor-pointer ${
                    chartTab === "views"
                      ? "bg-zinc-800 text-white"
                      : "text-zinc-500 hover:text-zinc-200"
                  }`}
                >
                  Общие просмотры
                </button>
                <button
                  onClick={() => setChartTab("platformLines")}
                  className={`rounded-md px-3 py-1.5 font-medium transition cursor-pointer ${
                    chartTab === "platformLines"
                      ? "bg-zinc-800 text-white"
                      : "text-zinc-500 hover:text-zinc-200"
                  }`}
                >
                  Графики по платформам
                </button>
                <button
                  onClick={() => setChartTab("platforms")}
                  className={`rounded-md px-3 py-1.5 font-medium transition cursor-pointer ${
                    chartTab === "platforms"
                      ? "bg-zinc-800 text-white"
                      : "text-zinc-500 hover:text-zinc-200"
                  }`}
                >
                  Рейтинг платформ
                </button>
                <button
                  onClick={() => setChartTab("money")}
                  className={`rounded-md px-3 py-1.5 font-medium transition cursor-pointer ${
                    chartTab === "money"
                      ? "bg-zinc-800 text-white"
                      : "text-zinc-500 hover:text-zinc-200"
                  }`}
                >
                  Доход и расход
                </button>
              </div>

              {chartTab === "platformLines" && (
                <div className="flex rounded-lg border border-zinc-800 bg-[#0a0a0b] p-0.5 text-xs">
                  <button
                    onClick={() => setPlatformChartMode("single")}
                    className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                      platformChartMode === "single"
                        ? "bg-zinc-800 text-white"
                        : "text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    На одном графике
                  </button>
                  <button
                    onClick={() => setPlatformChartMode("grid")}
                    className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                      platformChartMode === "grid"
                        ? "bg-zinc-800 text-white"
                        : "text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    Отдельные графики
                  </button>
                </div>
              )}

              {chartTab === "platforms" && (
                <div className="flex rounded-lg border border-zinc-800 bg-[#0a0a0b] p-0.5 text-xs">
                  <button
                    onClick={() => setPlatformMetric("views")}
                    className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                      platformMetric === "views"
                        ? "bg-zinc-800 text-white"
                        : "text-zinc-500"
                    }`}
                  >
                    Просмотры
                  </button>
                  <button
                    onClick={() => setPlatformMetric("revenue")}
                    className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                      platformMetric === "revenue"
                        ? "bg-zinc-800 text-white"
                        : "text-zinc-500"
                    }`}
                  >
                    Доход ($)
                  </button>
                </div>
              )}
            </div>

            {chartTab === "views" && <ViewsTrendChart data={data.timeSeries} />}
            {chartTab === "platformLines" &&
              (platformChartMode === "single" ? (
                <PlatformLinesChart
                  data={data.timeSeries}
                  activePlatforms={data.platformBreakdown.map((p) => p.platform)}
                />
              ) : (
                <PlatformMiniChartsGrid
                  data={data.timeSeries}
                  platforms={data.platformBreakdown}
                />
              ))}
            {chartTab === "platforms" && (
              <PlatformComparisonChart
                platforms={data.platformBreakdown}
                metric={platformMetric}
              />
            )}
            {chartTab === "money" && <RevenueSpendChart data={data.timeSeries} />}
          </div>

          {/* Platform Breakdown Table */}
          <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-100">
                По платформам
              </h2>
              <Link
                href="/platforms"
                className="text-xs text-zinc-400 hover:text-white transition"
              >
                Все платформы →
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800/80 text-zinc-500">
                    <th className="pb-2.5 font-medium">Платформа</th>
                    <th className="pb-2.5 font-medium text-right">Каналы</th>
                    <th className="pb-2.5 font-medium text-right">Просмотры</th>
                    <th className="pb-2.5 font-medium text-right">Досмотр</th>
                    <th className="pb-2.5 font-medium text-right">ER</th>
                    <th className="pb-2.5 font-medium text-right">RPM</th>
                    <th className="pb-2.5 font-medium text-right">Доход</th>
                    <th className="pb-2.5 font-medium text-right">ROI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50 tabular-nums">
                  {data.platformBreakdown.map((p) => (
                    <tr
                      key={p.platform}
                      className="transition hover:bg-zinc-900/70"
                    >
                      <td className="py-3 pr-4">
                        <Link
                          href={`/platforms/${p.slug}`}
                          className="inline-flex items-center gap-2 hover:opacity-80"
                        >
                          <PlatformBadge platform={p.platform} />
                        </Link>
                      </td>
                      <td className="py-3 text-right text-zinc-400">
                        {p.channelsCount}
                      </td>
                      <td className="py-3 text-right font-medium text-zinc-100">
                        {formatCompact(p.views)}
                      </td>
                      <td className="py-3 text-right text-zinc-300">
                        {formatPercent(p.avgCompletion, 1)}
                      </td>
                      <td className="py-3 text-right text-zinc-400">
                        {formatPercent(p.er, 1)}
                      </td>
                      <td className="py-3 text-right text-zinc-400">
                        ${p.rpm.toFixed(2)}
                      </td>
                      <td className="py-3 text-right font-medium text-zinc-100">
                        {formatCurrency(p.revenue, 0)}
                      </td>
                      <td className="py-3 text-right">
                        <span
                          className={`font-medium ${
                            p.roi >= 0 ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {p.roi > 0 ? "+" : ""}
                          {p.roi}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom 2 columns: Top Channels + Top Videos */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {/* Top Channels */}
            <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-100">
                  Топ каналов
                </h2>
                <Link
                  href="/channels"
                  className="text-xs text-zinc-400 hover:text-white transition"
                >
                  Все каналы →
                </Link>
              </div>
              <div className="divide-y divide-zinc-800/60">
                {data.topChannels.slice(0, 6).map((ch) => {
                  const rev = ch.adRevenue + ch.affiliateRevenue;
                  const roi = calcRoi(rev, ch.adSpend);
                  return (
                    <Link
                      key={ch.id}
                      href={`/channels/${ch.id}`}
                      className="flex items-center justify-between gap-3 py-3 transition hover:opacity-80"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-zinc-100">
                            {ch.handle}
                          </span>
                          <PlatformBadge platform={ch.platform} short />
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {formatCompact(ch.followers)} подп. • {ch._count.videos} видео
                        </p>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <p className="text-sm font-medium text-zinc-100">
                          {formatCompact(ch.totalViews)}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {formatCurrency(rev, 0)} ·{" "}
                          <span className="text-emerald-400">
                            ROI {roi.toFixed(0)}%
                          </span>
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Top Videos */}
            <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-100">
                  Топ видео
                </h2>
                <Link
                  href="/videos"
                  className="text-xs text-zinc-400 hover:text-white transition"
                >
                  Все видео →
                </Link>
              </div>
              <div className="divide-y divide-zinc-800/60">
                {data.topVideos.slice(0, 6).map((v) => {
                  const rev = v.adRevenue + v.affiliateRevenue;
                  return (
                    <Link
                      key={v.id}
                      href={`/videos/${v.id}`}
                      className="flex items-center justify-between gap-3 py-3 transition hover:opacity-80"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-10 w-7 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-zinc-500">
                          <Play className="h-3 w-3" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-zinc-100">
                            {v.title}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-500">
                            <PlatformBadge platform={v.platform} short className="px-1.5 py-0 text-[10px]" />
                            <span className="truncate">{v.channel.handle}</span>
                            <span>· {formatDuration(v.durationSec)}</span>
                            <span>· {v.completionRate}% досмотр</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-right tabular-nums">
                        <div>
                          <p className="text-sm font-medium text-zinc-100">
                            {formatCompact(v.views)}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {formatCurrency(rev, 0)}
                          </p>
                        </div>
                        <ArrowUpRight className="h-3.5 w-3.5 text-zinc-600" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
