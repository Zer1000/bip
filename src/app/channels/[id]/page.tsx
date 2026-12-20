"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Eye,
  Users,
  DollarSign,
  TrendingUp,
  RefreshCw,
  Save,
  ArrowLeft,
  Play,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiCard } from "@/components/KpiCard";
import { PlatformBadge } from "@/components/PlatformBadge";
import { ViewsTrendChart, RevenueSpendChart } from "@/components/Charts";
import {
  formatCompact,
  formatCurrency,
  formatPercent,
  formatDuration,
  calcRoi,
  calcRpm,
} from "@/lib/format";

interface ChannelDetail {
  id: string;
  platform: string;
  handle: string;
  displayName: string;
  followers: number;
  followersGrowth: number;
  totalViews: number;
  engagementRate: number;
  avgCompletion: number;
  adSpend: number;
  adRevenue: number;
  affiliateRevenue: number;
  conversions: number;
  projectId: string | null;
  videos: Array<{
    id: string;
    title: string;
    durationSec: number;
    views: number;
    likes: number;
    completionRate: number;
    hookRate3s: number;
    linkClicks: number;
    conversions: number;
    adRevenue: number;
    affiliateRevenue: number;
    creative?: { id: string; title: string } | null;
  }>;
  dailyStats: Array<{
    date: string;
    views: number;
    adRevenue: number;
    affiliateRevenue: number;
    spend: number;
  }>;
}

export default function ChannelDetailPage() {
  const params = useParams<{ id: string }>();
  const [channel, setChannel] = useState<ChannelDetail | null>(null);
  const [projects, setProjects] = useState<Array<{ id: string; name: string }>>([]);
  const [projectId, setProjectId] = useState("");
  const [adSpend, setAdSpend] = useState("");
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/channels/${params.id}`);
      if (res.ok) {
        const data = await res.json();
        setChannel(data.channel);
        setProjects(data.projects || []);
        setProjectId(data.channel.projectId || "");
        setAdSpend(String(data.channel.adSpend || 0));
      }
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch(`/api/channels/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: projectId || null,
          adSpend: Number(adSpend) || 0,
        }),
      });
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function handleSyncChannel() {
    setSyncing(true);
    try {
      await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelId: params.id }),
      });
      await load();
    } finally {
      setSyncing(false);
    }
  }

  if (loading && !channel) {
    return (
      <AppShell title="Загрузка...">
        <div className="h-64 animate-pulse rounded-xl bg-[#111113] border border-zinc-800" />
      </AppShell>
    );
  }

  if (!channel) {
    return (
      <AppShell title="Канал не найден">
        <Link href="/channels" className="text-xs text-zinc-400 hover:text-white">
          ← Каналы
        </Link>
      </AppShell>
    );
  }

  const totalRev = channel.adRevenue + channel.affiliateRevenue;
  const roi = calcRoi(totalRev, channel.adSpend);
  const rpm = calcRpm(totalRev, channel.totalViews);
  const chartData = channel.dailyStats.map((d) => ({
    date: d.date,
    views: d.views,
    revenue: Number((d.adRevenue + d.affiliateRevenue).toFixed(2)),
    spend: d.spend,
  }));

  return (
    <AppShell
      title={channel.handle}
      subtitle={`${channel.displayName} • ${channel.videos.length} видео`}
      onSyncComplete={load}
      actions={
        <>
          <Link
            href="/channels"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#111113] px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Каналы
          </Link>
          <PlatformBadge platform={channel.platform} />
          <button
            onClick={handleSyncChannel}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-950 hover:bg-white disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Обновление..." : "Обновить"}
          </button>
        </>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Просмотры"
            value={formatCompact(channel.totalViews)}
            badge={`Досмотр ${channel.avgCompletion}%`}
            sublabel={`ER ${channel.engagementRate}%`}
            icon={Eye}
          />
          <KpiCard
            label="Подписчики"
            value={formatCompact(channel.followers)}
            badge={`+${formatCompact(channel.followersGrowth)}`}
            badgeTone="positive"
            icon={Users}
          />
          <KpiCard
            label="Доход"
            value={formatCurrency(totalRev, 0)}
            badge={`RPM $${rpm.toFixed(2)}`}
            sublabel={`${formatCompact(channel.conversions)} конверсий`}
            icon={DollarSign}
          />
          <KpiCard
            label="Прибыль"
            value={formatCurrency(totalRev - channel.adSpend, 0)}
            badge={`ROI ${roi > 0 ? "+" : ""}${roi.toFixed(0)}%`}
            badgeTone={roi >= 0 ? "positive" : "negative"}
            sublabel={`Расход: ${formatCurrency(channel.adSpend)}`}
            icon={TrendingUp}
          />
        </div>

        <form
          onSubmit={handleSaveSettings}
          className="flex flex-wrap items-end gap-4 rounded-xl border border-zinc-800/80 bg-[#111113] p-4"
        >
          <div className="min-w-[200px] flex-1">
            <label className="mb-1 block text-xs text-zinc-400">Проект / сетка</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
            >
              <option value="">Без проекта</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="w-40">
            <label className="mb-1 block text-xs text-zinc-400">Расход ($)</label>
            <input
              type="number"
              step="0.01"
              value={adSpend}
              onChange={(e) => setAdSpend(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-4 py-1.5 text-xs font-medium text-zinc-950 hover:bg-white cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Сохранение..." : "Сохранить"}
          </button>
        </form>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
            <h2 className="mb-3 text-sm font-semibold text-zinc-100">
              Просмотры по дням
            </h2>
            <ViewsTrendChart data={chartData} height={240} />
          </div>
          <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
            <h2 className="mb-3 text-sm font-semibold text-zinc-100">
              Доход и расход
            </h2>
            <RevenueSpendChart data={chartData} height={240} />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
          <h2 className="mb-4 text-sm font-semibold text-zinc-100">
            Видео канала ({channel.videos.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500">
                  <th className="pb-2.5 font-medium">Видео</th>
                  <th className="pb-2.5 font-medium text-right">Длит.</th>
                  <th className="pb-2.5 font-medium text-right">Просмотры</th>
                  <th className="pb-2.5 font-medium text-right">Хук 3с</th>
                  <th className="pb-2.5 font-medium text-right">Досмотр</th>
                  <th className="pb-2.5 font-medium text-right">Клики / Конв.</th>
                  <th className="pb-2.5 font-medium text-right">Доход</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50 tabular-nums">
                {channel.videos.map((v) => (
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
                    <td className="py-3 text-right text-zinc-500">
                      {formatDuration(v.durationSec)}
                    </td>
                    <td className="py-3 text-right font-medium text-zinc-100">
                      {formatCompact(v.views)}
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
                      {formatCurrency(v.adRevenue + v.affiliateRevenue, 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
