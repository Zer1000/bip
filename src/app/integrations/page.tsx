"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Trash2, RefreshCw, ExternalLink, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PlatformBadge } from "@/components/PlatformBadge";
import { formatCompact, formatRelativeTime } from "@/lib/format";

interface ProviderInfo {
  key: string;
  name: string;
  description: string;
  envClientIdKey: string;
  oauthConfigured: boolean;
  oauthUrl: string | null;
  connectedCount: number;
}

interface ConnectedChannel {
  id: string;
  platform: string;
  handle: string;
  displayName: string;
  connectionMode: string;
  followers: number;
  totalViews: number;
  lastSyncedAt: string;
}

export default function IntegrationsPage() {
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [channels, setChannels] = useState<ConnectedChannel[]>([]);
  const [projects, setProjects] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedPlatform, setSelectedPlatform] = useState<ProviderInfo | null>(null);
  const [handle, setHandle] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [projectId, setProjectId] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [liveInput, setLiveInput] = useState("");
  const [liveProjectId, setLiveProjectId] = useState("");
  const [liveLoading, setLiveLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/integrations");
    if (res.ok) {
      const data = await res.json();
      setProviders(data.providers || []);
      setChannels(data.channels || []);
      setProjects(data.projects || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleConnectLiveYouTube(e: React.FormEvent) {
    e.preventDefault();
    const inputs = liveInput
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (inputs.length === 0) return;

    setLiveLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: "YOUTUBE_SHORTS",
          mode: "LIVE",
          inputs,
          projectId: liveProjectId || null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const count = data.channels?.length || 1;
        const warn =
          data.errors?.length > 0 ? ` (Ошибки: ${data.errors.join("; ")})` : "";
        setMessage(`Загружено реальных YouTube-каналов: ${count}.${warn}`);
        setLiveInput("");
        await load();
      } else {
        setMessage(data.error || "Ошибка загрузки YouTube-каналов");
      }
    } finally {
      setLiveLoading(false);
    }
  }

  async function handleConnectDemo(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPlatform) return;
    setConnecting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: selectedPlatform.key,
          mode: "DEMO",
          handle,
          displayName,
          projectId: projectId || null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(`Аккаунт ${data.channel.handle} подключён.`);
        setSelectedPlatform(null);
        setHandle("");
        setDisplayName("");
        setProjectId("");
        await load();
      } else {
        setMessage(data.error || "Ошибка подключения");
      }
    } finally {
      setConnecting(false);
    }
  }

  async function handleOAuthConnect(p: ProviderInfo) {
    if (p.oauthConfigured && p.oauthUrl) {
      window.location.href = p.oauthUrl;
    } else {
      setMessage(
        `Для OAuth ${p.name} добавьте ${p.envClientIdKey} в .env. Сейчас доступно Demo-подключение.`
      );
      setSelectedPlatform(p);
    }
  }

  async function handleDisconnect(channelId: string) {
    if (!confirm("Отключить аккаунт?")) return;
    await fetch(`/api/integrations?channelId=${channelId}`, { method: "DELETE" });
    await load();
  }

  async function handleSyncOne(channelId: string) {
    await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channelId }),
    });
    await load();
  }

  return (
    <AppShell
      title="Подключения"
      subtitle="OAuth-интеграции и мгновенное Demo-подключение аккаунтов"
      onSyncComplete={load}
    >
      {message && (
        <div className="mb-5 rounded-lg border border-zinc-800 bg-[#111113] px-4 py-2.5 text-xs text-zinc-200 flex items-center justify-between">
          <span>{message}</span>
          <button onClick={() => setMessage(null)} className="text-zinc-500 hover:text-white">
            ✕
          </button>
        </div>
      )}

      {/* Live YouTube Quick Import */}
      <form
        onSubmit={handleConnectLiveYouTube}
        className="mb-6 rounded-xl border border-zinc-800/80 bg-[#111113] p-5 space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Подключить реальные YouTube-каналы (Live)
            </h2>
            <p className="text-xs text-zinc-500">
              Вставьте ссылки, @handle или UC-идентификаторы (по одному на строку) — подтянутся реальные подписчики, просмотры и ролики
            </p>
          </div>
          <PlatformBadge platform="YOUTUBE_SHORTS" />
        </div>

        <textarea
          rows={3}
          value={liveInput}
          onChange={(e) => setLiveInput(e.target.value)}
          placeholder={"https://www.youtube.com/@chien1337\nUCEt6bJSHEEB757IFgcAbACg\nUC6PDKCZmYpCxDgVweChuQ6Q"}
          className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-2 text-xs text-white outline-none focus:border-zinc-600 font-mono"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <select
            value={liveProjectId}
            onChange={(e) => setLiveProjectId(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-zinc-200 outline-none focus:border-zinc-600"
          >
            <option value="">Без проекта</option>
            {projects.map((pr) => (
              <option key={pr.id} value={pr.id}>
                {pr.name}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={liveLoading || !liveInput.trim()}
            className="rounded-lg bg-zinc-100 px-4 py-1.5 text-xs font-medium text-zinc-950 hover:bg-white disabled:opacity-50 cursor-pointer"
          >
            {liveLoading ? "Загрузка с YouTube..." : "Загрузить реальную статистику"}
          </button>
        </div>
      </form>

      {selectedPlatform && (
        <form
          onSubmit={handleConnectDemo}
          className="mb-6 rounded-xl border border-zinc-700 bg-[#111113] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <PlatformBadge platform={selectedPlatform.key} />
              <h2 className="text-sm font-medium text-zinc-100">
                Новое подключение (Demo)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPlatform(null)}
              className="text-xs text-zinc-500 hover:text-white cursor-pointer"
            >
              Отмена
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">@Handle *</label>
              <input
                required
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="@my_channel"
                className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Название</label>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="My Channel"
                className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Проект</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
              >
                <option value="">Без проекта</option>
                {projects.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    {pr.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={connecting}
              className="rounded-lg bg-zinc-100 px-4 py-1.5 text-xs font-medium text-zinc-950 hover:bg-white disabled:opacity-60 cursor-pointer"
            >
              {connecting ? "Подключение..." : "Подключить"}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {providers.map((p) => (
          <div
            key={p.key}
            className="flex flex-col justify-between rounded-xl border border-zinc-800/80 bg-[#111113] p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <PlatformBadge platform={p.key} />
                <span className="text-xs text-zinc-500">
                  Аккаунтов: <strong className="text-zinc-200">{p.connectedCount}</strong>
                </span>
              </div>
              <p className="mt-3 text-xs text-zinc-500">{p.description}</p>
              <p className="mt-2.5 text-[11px] text-zinc-500">
                {p.oauthConfigured ? "OAuth ключи активны" : `OAuth: ${p.envClientIdKey}`}
              </p>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-zinc-800/70 pt-3.5">
              <button
                onClick={() => setSelectedPlatform(p)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-950 hover:bg-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Добавить (Demo)
              </button>
              <button
                onClick={() => handleOAuthConnect(p)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-zinc-300 hover:border-zinc-700 cursor-pointer"
              >
                OAuth
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
        <h2 className="mb-4 text-sm font-semibold text-zinc-100">
          Подключённые аккаунты ({channels.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500">
                <th className="pb-2.5 font-medium">Аккаунт</th>
                <th className="pb-2.5 font-medium">Платформа</th>
                <th className="pb-2.5 font-medium">Режим</th>
                <th className="pb-2.5 font-medium text-right">Подписчики</th>
                <th className="pb-2.5 font-medium text-right">Просмотры</th>
                <th className="pb-2.5 font-medium text-right">Обновлено</th>
                <th className="pb-2.5 font-medium text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50 tabular-nums">
              {channels.map((ch) => (
                <tr key={ch.id} className="hover:bg-zinc-900/60">
                  <td className="py-2.5 pr-4">
                    <Link
                      href={`/channels/${ch.id}`}
                      className="font-medium text-zinc-100 hover:text-white"
                    >
                      {ch.handle}
                    </Link>
                  </td>
                  <td className="py-2.5 pr-4">
                    <PlatformBadge platform={ch.platform} short />
                  </td>
                  <td className="py-2.5 pr-4 text-zinc-500">{ch.connectionMode}</td>
                  <td className="py-2.5 text-right text-zinc-400">
                    {formatCompact(ch.followers)}
                  </td>
                  <td className="py-2.5 text-right font-medium text-zinc-100">
                    {formatCompact(ch.totalViews)}
                  </td>
                  <td className="py-2.5 text-right text-zinc-500">
                    {formatRelativeTime(ch.lastSyncedAt)}
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => handleSyncOne(ch.id)}
                        className="rounded-md border border-zinc-800 bg-[#0a0a0b] p-1 text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDisconnect(ch.id)}
                        className="rounded-md border border-zinc-800 bg-[#0a0a0b] p-1 text-zinc-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
