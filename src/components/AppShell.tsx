"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Layers,
  Users,
  Video,
  Repeat2,
  FolderKanban,
  Plug,
  ShieldCheck,
  RefreshCw,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/format";
import { PLATFORM_LIST } from "@/lib/platforms";

interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarColor: string;
}

interface AuthState {
  user: AuthUser;
  workspace: { id: string; name: string; slug: string };
  role: string;
}

const NAV_ITEMS = [
  { href: "/", label: "Обзор", icon: LayoutDashboard },
  { href: "/platforms", label: "Платформы", icon: Layers },
  { href: "/channels", label: "Каналы", icon: Users },
  { href: "/videos", label: "Видео", icon: Video },
  { href: "/creatives", label: "Перезаливы", icon: Repeat2 },
  { href: "/projects", label: "Проекты и ROI", icon: FolderKanban },
  { href: "/integrations", label: "Подключения", icon: Plug },
  { href: "/team", label: "Команда", icon: ShieldCheck },
];

export function AppShell({
  title,
  subtitle,
  actions,
  onSyncComplete,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  onSyncComplete?: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => {
        if (res.status === 401) {
          router.replace("/login");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (active && data?.authenticated) {
          setAuth(data);
        }
        if (active) setAuthChecked(true);
      })
      .catch(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSyncAll() {
    if (syncing) return;
    setSyncing(true);
    setSyncToast(null);
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setSyncToast(
          `Обновлено ${data.channelsSynced} каналов: +${Number(data.totalAddedViews || 0).toLocaleString("ru-RU")} просм., +$${data.totalAddedRevenue}`
        );
        onSyncComplete?.();
        setTimeout(() => setSyncToast(null), 5000);
      }
    } finally {
      setSyncing(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0b]">
        <div className="flex items-center gap-2.5 text-zinc-500 text-xs">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-500 border-t-transparent" />
          <span>Загрузка...</span>
        </div>
      </div>
    );
  }

  if (!auth) return null;

  return (
    <div className="flex min-h-screen bg-[#0a0a0b] text-zinc-100">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Minimalist Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-zinc-800/80 bg-[#0d0d0f] transition-transform duration-200 lg:static lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-zinc-800/80 px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 text-xs font-bold text-zinc-950">
              b
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold tracking-tight text-white">
                  bip
                </span>
                <span className="text-[10px] font-medium text-zinc-500">
                  9:16
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 truncate max-w-[130px]">
                {auth.workspace.name}
              </p>
            </div>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                  isActive
                    ? "bg-zinc-800/90 text-white"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-zinc-100" : "text-zinc-500"
                  )}
                />
                {item.label}
              </Link>
            );
          })}

          <div className="pt-5 pb-1.5 px-2.5">
            <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-600">
              Площадки
            </p>
          </div>
          <div className="space-y-0.5">
            {PLATFORM_LIST.map((p) => {
              const active = pathname === `/platforms/${p.slug}`;
              return (
                <Link
                  key={p.key}
                  href={`/platforms/${p.slug}`}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors",
                    active
                      ? "bg-zinc-800/90 text-white font-medium"
                      : "text-zinc-500 hover:bg-zinc-900 hover:text-zinc-300"
                  )}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="truncate">{p.name}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-zinc-800/80 p-2.5 space-y-2">
          <button
            onClick={handleSyncAll}
            disabled={syncing}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={cn("h-3.5 w-3.5 text-zinc-400", syncing && "animate-spin")} />
            {syncing ? "Обновление..." : "Обновить данные"}
          </button>

          <div className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[11px] font-semibold text-zinc-200">
                {auth.user.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-zinc-300">
                  {auth.user.name}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Выйти"
              className="rounded-md p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-[#0a0a0b]/90 px-5 py-2.5 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight text-zinc-50">
                {title}
              </h1>
              {subtitle && (
                <p className="truncate text-xs text-zinc-500">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        </header>

        {syncToast && (
          <div className="mx-5 mt-4 lg:mx-8 rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs text-zinc-200 flex items-center justify-between">
            <span>{syncToast}</span>
            <button
              onClick={() => setSyncToast(null)}
              className="text-zinc-500 hover:text-zinc-200"
            >
              ✕
            </button>
          </div>
        )}

        <main className="flex-1 p-5 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
