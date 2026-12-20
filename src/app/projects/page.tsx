"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PlatformBadge } from "@/components/PlatformBadge";
import { formatCompact, formatCurrency } from "@/lib/format";

interface ProjectItem {
  id: string;
  name: string;
  niche: string;
  offerName: string;
  targetRoi: number;
  channels: Array<{ id: string; handle: string; platform: string }>;
  stats: {
    views: number;
    revenue: number;
    spend: number;
    profit: number;
    roi: number;
    channelsCount: number;
    videosCount: number;
  };
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState("");
  const [niche, setNiche] = useState("");
  const [offerName, setOfferName] = useState("");
  const [targetRoi, setTargetRoi] = useState("180");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/projects");
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects || []);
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
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        niche,
        offerName,
        targetRoi: Number(targetRoi) || 150,
      }),
    });
    if (res.ok) {
      setName("");
      setNiche("");
      setOfferName("");
      setShowNew(false);
      await load();
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Удалить проект? Каналы останутся.")) return;
    await fetch(`/api/projects?id=${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <AppShell
      title="Проекты и ROI"
      subtitle="Группировка каналов по нишам и офферам"
      onSyncComplete={load}
      actions={
        <button
          onClick={() => setShowNew((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-950 hover:bg-white cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Новый проект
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
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Мобильные игры Tier-1"
              className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Ниша</label>
            <input
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Gaming / Mobile Apps"
              className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Оффер</label>
            <input
              value={offerName}
              onChange={(e) => setOfferName(e.target.value)}
              placeholder="CPI $3.20 / RevShare 40%"
              className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
            />
          </div>
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label className="mb-1 block text-xs text-zinc-400">Целевой ROI %</label>
              <input
                type="number"
                value={targetRoi}
                onChange={(e) => setTargetRoi(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-zinc-100 px-4 py-1.5 text-xs font-medium text-zinc-950 hover:bg-white cursor-pointer"
            >
              Создать
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-56 animate-pulse rounded-xl bg-[#111113] border border-zinc-800" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {projects.map((p) => {
            const hitTarget = p.stats.roi >= p.targetRoi;
            return (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-xl border border-zinc-800/80 bg-[#111113] p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-zinc-100">{p.name}</h2>
                      <p className="text-xs text-zinc-500">{p.niche}</p>
                    </div>
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="rounded-md p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {p.offerName && (
                    <p className="mt-2.5 text-xs text-zinc-400">{p.offerName}</p>
                  )}

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-zinc-800/70 pt-4 text-xs tabular-nums">
                    <div>
                      <p className="text-zinc-500">Просмотры</p>
                      <p className="mt-0.5 text-base font-semibold text-zinc-100">
                        {formatCompact(p.stats.views)}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {p.stats.channelsCount} кан. • {p.stats.videosCount} видео
                      </p>
                    </div>
                    <div>
                      <p className="text-zinc-500">Чистая прибыль</p>
                      <p className="mt-0.5 text-base font-semibold text-zinc-100">
                        {formatCurrency(p.stats.profit, 0)}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {formatCurrency(p.stats.revenue, 0)} / -{formatCurrency(p.stats.spend, 0)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs tabular-nums">
                    <span className="text-zinc-400">
                      ROI{" "}
                      <strong className={hitTarget ? "text-emerald-400" : "text-zinc-200"}>
                        {p.stats.roi}%
                      </strong>{" "}
                      <span className="text-zinc-500">(цель {p.targetRoi}%)</span>
                    </span>
                  </div>
                </div>

                <div className="mt-4 border-t border-zinc-800/70 pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {p.channels.length === 0 ? (
                      <span className="text-xs text-zinc-500">Нет каналов</span>
                    ) : (
                      p.channels.map((ch) => (
                        <Link
                          key={ch.id}
                          href={`/channels/${ch.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-[#0a0a0b] px-2 py-0.5 text-[11px] text-zinc-300 hover:border-zinc-700"
                        >
                          <PlatformBadge platform={ch.platform} short className="border-0 bg-transparent px-0 py-0 text-[10px]" />
                          <span className="text-zinc-400">{ch.handle}</span>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
