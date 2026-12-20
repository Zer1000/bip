"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [email, setEmail] = useState("demo@bip.app");
  const [password, setPassword] = useState("demo1234");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, password, workspaceName };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ошибка входа");
        return;
      }
      router.replace("/");
    } catch {
      setError("Не удалось подключиться к серверу");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ошибка демо-входа");
        return;
      }
      router.replace("/");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0b] p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 text-base font-bold text-zinc-950">
            b
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-white">
            bip
          </h1>
          <p className="mt-1 text-xs text-zinc-500">
            Аналитика 9:16 трафика со всех платформ в одном окне
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800/80 bg-[#111113] p-6">
          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={loading}
            className="mb-5 flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-950 transition hover:bg-white disabled:opacity-60 cursor-pointer"
          >
            Войти в демо-студию
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="relative mb-5 flex items-center justify-center">
            <div className="h-px w-full bg-zinc-800" />
            <span className="absolute bg-[#111113] px-3 text-[11px] text-zinc-500">
              или по почте
            </span>
          </div>

          <div className="mb-4 grid grid-cols-2 rounded-lg bg-[#0a0a0b] p-0.5 text-xs font-medium border border-zinc-800/70">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded-md py-1.5 transition cursor-pointer ${
                mode === "login"
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-500 hover:text-zinc-200"
              }`}
            >
              Вход
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setEmail("");
                setPassword("");
                setError(null);
              }}
              className={`rounded-md py-1.5 transition cursor-pointer ${
                mode === "register"
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-500 hover:text-zinc-200"
              }`}
            >
              Регистрация
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === "register" && (
              <>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Имя</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Максим"
                    className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-2 text-sm text-white outline-none focus:border-zinc-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Команда / студия
                  </label>
                  <input
                    type="text"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    placeholder="My Traffic Team"
                    className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-2 text-sm text-white outline-none focus:border-zinc-600"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="demo@bip.app"
                className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-2 text-sm text-white outline-none focus:border-zinc-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Пароль</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-zinc-800 bg-[#0a0a0b] px-3 py-2 text-sm text-white outline-none focus:border-zinc-600"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 cursor-pointer"
            >
              {loading
                ? "Загрузка..."
                : mode === "login"
                ? "Войти"
                : "Создать аккаунт"}
            </button>
          </form>

          {mode === "login" && (
            <p className="mt-4 text-center text-[11px] text-zinc-500">
              Демо: <code className="text-zinc-400">demo@bip.app</code> /{" "}
              <code className="text-zinc-400">demo1234</code>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
