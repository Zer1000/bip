"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, Heart, Clock, DollarSign, Save, Play } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard } from "@/components/KpiCard";
import { PlatformBadge } from "@/components/PlatformBadge";
import { RetentionCurveChart, ViewsTrendChart } from "@/components/Charts";
import {
  formatCompact,
  formatCurrency,
  formatDuration,
  formatPercent,
  calcEr,
  calcRoi,
} from "@/lib/format";

interface VideoDetail {
  id: string;
  platform: string;
  title: string;
  durationSec: number;
  views: number;
  uniqueViewers: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  avgWatchTimeSec: number;
  completionRate: number;
  hookRate3s: number;
  swipeAwayRate: number;
  linkClicks: number;
  conversions: number;
  adRevenue: number;
  affiliateRevenue: number;
  spend: number;
  rpm: number;
  viralScore: number;
  isViral: boolean;
  retentionCurve: Array<{ second: number; pct: number }>;
  trafficSources: Array<{ source: string; pct: number }>;
  audienceGeo: Array<{ country: string; pct: number }>;
  dailyStats: Array<{ date: string; views: number; revenue: number }>;
  channel: { id: string; handle: string; displayName: string };
  creative?: {
    id: string;
    title: string;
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
  } | null;
}

export default function VideoDetailPage() {
  const params = useParams<{ id: string }>();
  const [video, setVideo] = useState<VideoDetail | null>(null);
  const [spend, setSpend] = useState("");
  const [affRev, setAffRev] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/videos/${params.id}`);
      if (res.ok) {
        const data = await res.json();
        setVideo(data.video);
        setSpend(String(data.video.spend));
        setAffRev(String(data.video.affiliateRevenue));
      }
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSaveFinance(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch(`/api/videos/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spend: Number(spend) || 0,
          affiliateRevenue: Number(affRev) || 0,
        }),
      });
      await load();
    } finally {
      setSaving(false);
    }
  }

  if (loading && !video) {
    return (
      <AppShell title="Загрузка...">
        <div className="h-64 animate-pulse rounded-xl bg-[#111113] border border-zinc-800" />
      </AppShell>
    );
  }

  if (!video) {
    return (
      <AppShell title="Видео не найдено">
        <Link href="/videos" className="text-xs text-zinc-400 hover:text-white">
          ← Все видео
        </Link>
      </AppShell>
    );
  }

  const totalRev = video.adRevenue + video.affiliateRevenue;
  const er = calcEr(video.views, video.likes, video.comments, video.shares, video.saves);
  const roi = calcRoi(totalRev, video.spend);

  return (
    <AppShell
      title={video.title}
      subtitle={`${video.channel.handle} • ${formatDuration(video.durationSec)}`}
      onSyncComplete={load}
      actions={
        <>
          <Link
            href="/videos"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#111113] px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Видео
          </Link>
          <PlatformBadge platform={video.platform} />
        </>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Просмотры"
            value={formatCompact(video.views)}
            sublabel={`Уникальные: ${formatCompact(video.uniqueViewers)}`}
            icon={Eye}
          />
          <KpiCard
            label="Удержание (досмотр)"
            value={formatPercent(video.completionRate, 1)}
            badge={`Хук 3с: ${video.hookRate3s}%`}
            sublabel={`Ср. время ${video.avgWatchTimeSec}с из ${video.durationSec}с • Свайп ${video.swipeAwayRate}%`}
            icon={Clock}
          />
          <KpiCard
            label="Вовлечённость (ER)"
            value={formatPercent(er, 2)}
            sublabel={`${formatCompact(video.likes)} лайк. • ${formatCompact(video.shares)} реп. • ${formatCompact(video.saves)} сохр.`}
            icon={Heart}
          />
          <KpiCard
            label="Доход и ROI"
            value={formatCurrency(totalRev, 2)}
            badge={`ROI ${roi > 0 ? "+" : ""}${roi.toFixed(0)}%`}
            badgeTone={roi >= 0 ? "positive" : "negative"}
            sublabel={`RPM $${video.rpm.toFixed(2)} • ${formatCompact(video.linkClicks)} клик. • ${video.conversions} конв.`}
            icon={DollarSign}
          />
        </div>

        {/* Retention Curve + Daily Views */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">
                  Кривая удержания
                </h2>
                <p className="text-xs text-zinc-500">
                  Процент зрителей по секундам ролика (пунктир — 50%)
                </p>
              </div>
              <span className="text-xs font-medium text-zinc-300 tabular-nums">
                Досмотр {video.completionRate}%
              </span>
            </div>
            <RetentionCurveChart data={video.retentionCurve} height={240} />
          </div>

          <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
            <h2 className="mb-3 text-sm font-semibold text-zinc-100">
              Просмотры по дням
            </h2>
            <ViewsTrendChart data={video.dailyStats} height={200} />
          </div>
        </div>

        {/* Traffic Sources + Audience Geo + Finance Edit */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
            <h2 className="mb-4 text-sm font-semibold text-zinc-100">
              Источники трафика
            </h2>
            <div className="space-y-3">
              {video.trafficSources.map((src) => (
                <div key={src.source} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-400">{src.source}</span>
                    <span className="font-medium text-zinc-100 tabular-nums">{src.pct}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-zinc-200"
                      style={{ width: `${src.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
            <h2 className="mb-4 text-sm font-semibold text-zinc-100">
              География аудитории
            </h2>
            <div className="space-y-3">
              {video.audienceGeo.map((g) => (
                <div key={g.country} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-400">{g.country}</span>
                    <span className="font-medium text-zinc-100 tabular-nums">{g.pct}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-zinc-300"
                      style={{ width: `${g.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSaveFinance}
            className="flex flex-col justify-between rounded-xl border border-zinc-800/80 bg-[#111113] p-5 space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-100">
                  Экономика ролика
                </h2>
                <Link
                  href={`/channels/${video.channel.id}`}
                  className="text-xs text-zinc-400 hover:text-white"
                >
                  {video.channel.handle} →
                </Link>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Расход / буст ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={spend}
                  onChange={(e) => setSpend(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-2 text-xs text-white outline-none focus:border-zinc-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  Доход с оффера / партнёрки ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={affRev}
                  onChange={(e) => setAffRev(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-2 text-xs text-white outline-none focus:border-zinc-600"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-zinc-100 px-4 py-2 text-xs font-medium text-zinc-950 hover:bg-white cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Сохранение..." : "Обновить ROI"}
            </button>
          </form>
        </div>

        {/* Cross-Platform Comparison */}
        {video.creative && video.creative.videos.length > 1 && (
          <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">
                  Этот же ролик на других платформах ({video.creative.videos.length})
                </h2>
                <p className="text-xs text-zinc-500">{video.creative.title}</p>
              </div>
              <Link href="/creatives" className="text-xs text-zinc-400 hover:text-white">
                Все перезаливы →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-500">
                    <th className="pb-2.5 font-medium">Платформа</th>
                    <th className="pb-2.5 font-medium">Канал</th>
                    <th className="pb-2.5 font-medium text-right">Просмотры</th>
                    <th className="pb-2.5 font-medium text-right">Хук 3с</th>
                    <th className="pb-2.5 font-medium text-right">Досмотр</th>
                    <th className="pb-2.5 font-medium text-right">Клики / Конв.</th>
                    <th className="pb-2.5 font-medium text-right">Доход</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 tabular-nums">
                  {video.creative.videos.map((sv) => (
                    <tr
                      key={sv.id}
                      className={sv.id === video.id ? "bg-zinc-800/40" : "hover:bg-zinc-900/60"}
                    >
                      <td className="py-2.5">
                        <Link href={`/videos/${sv.id}`} className="inline-flex items-center gap-2">
                          <Play className="h-3 w-3 text-zinc-500" />
                          <PlatformBadge platform={sv.platform} />
                        </Link>
                      </td>
                      <td className="py-2.5 text-zinc-400">{sv.channel.handle}</td>
                      <td className="py-2.5 text-right font-medium text-zinc-100">
                        {formatCompact(sv.views)}
                      </td>
                      <td className="py-2.5 text-right text-zinc-400">{sv.hookRate3s}%</td>
                      <td className="py-2.5 text-right text-zinc-300">{sv.completionRate}%</td>
                      <td className="py-2.5 text-right text-zinc-400">
                        {formatCompact(sv.linkClicks)} / {sv.conversions}
                      </td>
                      <td className="py-2.5 text-right font-medium text-zinc-100">
                        {formatCurrency(sv.adRevenue + sv.affiliateRevenue, 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
