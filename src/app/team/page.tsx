"use client";

import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PlatformBadge } from "@/components/PlatformBadge";
import { formatRelativeTime } from "@/lib/format";

interface TeamData {
  workspace: { id: string; name: string };
  currentUserRole: string;
  members: Array<{
    id: string;
    role: string;
    name: string;
    email: string;
  }>;
  invites: Array<{
    id: string;
    email: string;
    role: string;
    token: string;
  }>;
  syncLogs: Array<{
    id: string;
    platform: string;
    message: string;
    createdAt: string;
  }>;
}

export default function TeamPage() {
  const [data, setData] = useState<TeamData | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("ANALYST");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/team");
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Ошибка приглашения");
      return;
    }
    setEmail("");
    await load();
  }

  async function handleRoleChange(memberId: string, newRole: string) {
    await fetch("/api/team", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId, role: newRole }),
    });
    await load();
  }

  async function handleRemoveMember(memberId: string) {
    if (!confirm("Удалить участника?")) return;
    await fetch(`/api/team?memberId=${memberId}`, { method: "DELETE" });
    await load();
  }

  async function handleRevokeInvite(inviteId: string) {
    await fetch(`/api/team?inviteId=${inviteId}`, { method: "DELETE" });
    await load();
  }

  const canManage = data && ["OWNER", "ADMIN"].includes(data.currentUserRole);

  return (
    <AppShell
      title="Команда"
      subtitle={data ? data.workspace.name : undefined}
      onSyncComplete={load}
    >
      {loading && !data ? (
        <div className="h-64 animate-pulse rounded-xl bg-[#111113] border border-zinc-800" />
      ) : data ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-7 space-y-6">
            {canManage && (
              <form
                onSubmit={handleInvite}
                className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5"
              >
                <h2 className="mb-3 text-sm font-semibold text-zinc-100">
                  Пригласить участника
                </h2>
                <div className="flex flex-wrap gap-2.5">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="colleague@studio.com"
                    className="flex-1 min-w-[200px] rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
                  />
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-1.5 text-xs text-zinc-200 outline-none"
                  >
                    <option value="ADMIN">ADMIN</option>
                    <option value="EDITOR">EDITOR</option>
                    <option value="ANALYST">ANALYST</option>
                  </select>
                  <button
                    type="submit"
                    className="rounded-lg bg-zinc-100 px-3.5 py-1.5 text-xs font-medium text-zinc-950 hover:bg-white cursor-pointer"
                  >
                    Пригласить
                  </button>
                </div>
                {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
              </form>
            )}

            <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
              <h2 className="mb-3 text-sm font-semibold text-zinc-100">
                Участники ({data.members.length})
              </h2>
              <div className="divide-y divide-zinc-800/60">
                {data.members.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-800 text-xs font-semibold text-zinc-200">
                        {m.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-zinc-100">{m.name}</p>
                        <p className="text-xs text-zinc-500">{m.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {m.role === "OWNER" || !canManage ? (
                        <span className="rounded-md border border-zinc-800 bg-[#0a0a0b] px-2 py-0.5 text-[11px] text-zinc-300">
                          {m.role}
                        </span>
                      ) : (
                        <>
                          <select
                            value={m.role}
                            onChange={(e) => handleRoleChange(m.id, e.target.value)}
                            className="rounded-md border border-zinc-800 bg-[#0a0a0b] px-2 py-1 text-xs text-zinc-200 outline-none"
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="EDITOR">EDITOR</option>
                            <option value="ANALYST">ANALYST</option>
                          </select>
                          <button
                            onClick={() => handleRemoveMember(m.id)}
                            className="rounded-md p-1 text-zinc-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {data.invites.length > 0 && (
              <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
                <h2 className="mb-3 text-sm font-semibold text-zinc-100">
                  Приглашения ({data.invites.length})
                </h2>
                <div className="divide-y divide-zinc-800/60">
                  {data.invites.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-medium text-zinc-200">{inv.email}</span>
                        <span className="ml-2 text-zinc-500">{inv.role}</span>
                      </div>
                      {canManage && (
                        <button
                          onClick={() => handleRevokeInvite(inv.id)}
                          className="text-zinc-500 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="xl:col-span-5">
            <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-5">
              <h2 className="mb-3 text-sm font-semibold text-zinc-100">
                Журнал синхронизации
              </h2>
              <div className="divide-y divide-zinc-800/60">
                {data.syncLogs.map((log) => (
                  <div key={log.id} className="py-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <PlatformBadge platform={log.platform} short />
                      <span className="text-[11px] text-zinc-500">
                        {formatRelativeTime(log.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-zinc-400">{log.message}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
