"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { formatCompact, formatCurrency, formatNumber } from "@/lib/format";
import { PLATFORM_LIST, getPlatformMeta } from "@/lib/platforms";

const RU_MONTHS = [
  "янв",
  "фев",
  "мар",
  "апр",
  "май",
  "июн",
  "июл",
  "авг",
  "сен",
  "окт",
  "ноя",
  "дек",
];

function formatRuDate(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const day = Number(parts[2]);
  const monthIdx = Number(parts[1]) - 1;
  return `${day} ${RU_MONTHS[monthIdx] ?? parts[1]}`;
}

interface ViewsPoint {
  date: string;
  views: number;
  linkClicks?: number;
  revenue?: number;
}

function ViewsTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ViewsPoint & { label: string } }>;
}) {
  if (!active || !payload || !payload[0]) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border border-zinc-800 bg-[#111113]/95 px-3 py-2.5 shadow-xl text-xs min-w-[165px]">
      <p className="mb-1.5 font-medium text-zinc-400">{d.label}</p>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-zinc-400">Просмотры</span>
          <span className="font-semibold text-white tabular-nums">
            {formatNumber(d.views)}
          </span>
        </div>
        {d.linkClicks !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-zinc-400">Клики</span>
            <span className="font-medium text-zinc-200 tabular-nums">
              {formatNumber(d.linkClicks)}
            </span>
          </div>
        )}
        {d.revenue !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-zinc-400">Доход</span>
            <span className="font-medium text-emerald-400 tabular-nums">
              {formatCurrency(d.revenue, 2)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function ViewsTrendChart({
  data,
  height = 280,
  showSummary = true,
}: {
  data: ViewsPoint[];
  height?: number;
  showSummary?: boolean;
}) {
  const formatted = data.map((d) => ({
    ...d,
    label: formatRuDate(d.date),
  }));

  const total = formatted.reduce((s, d) => s + d.views, 0);
  const avg = formatted.length > 0 ? Math.round(total / formatted.length) : 0;
  const peak = formatted.reduce(
    (best, d) => (d.views > best.views ? d : best),
    formatted[0] ?? { label: "—", views: 0 }
  );

  return (
    <div>
      {showSummary && formatted.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-zinc-800/70 pb-3 text-xs">
          <div>
            <span className="text-zinc-500">Всего за период: </span>
            <span className="font-semibold text-zinc-100 tabular-nums">
              {formatCompact(total)}
            </span>
          </div>
          <div>
            <span className="text-zinc-500">В среднем в день: </span>
            <span className="font-semibold text-zinc-200 tabular-nums">
              {formatCompact(avg)}
            </span>
          </div>
          <div>
            <span className="text-zinc-500">Пик ({peak.label}): </span>
            <span className="font-semibold text-zinc-100 tabular-nums">
              {formatCompact(peak.views)}
            </span>
          </div>
        </div>
      )}

      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={formatted} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="bipMonoViews" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fafafa" stopOpacity={0.14} />
                <stop offset="100%" stopColor="#fafafa" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#222226" vertical={false} />
            <XAxis
              dataKey="label"
              stroke="#52525b"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              minTickGap={24}
            />
            <YAxis
              stroke="#52525b"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => formatCompact(Number(v))}
            />
            <Tooltip content={<ViewsTooltip />} cursor={{ stroke: "#3f3f46", strokeWidth: 1 }} />
            {avg > 0 && (
              <ReferenceLine
                y={avg}
                stroke="#3f3f46"
                strokeDasharray="4 4"
              />
            )}
            <Area
              type="monotone"
              dataKey="views"
              name="Просмотры"
              stroke="#e4e4e7"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#bipMonoViews)"
              activeDot={{ r: 4, fill: "#ffffff", stroke: "#0a0a0b", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/**
 * Clean, immediately readable ranked horizontal bar chart comparing platforms.
 */
export function PlatformComparisonChart({
  platforms,
  metric = "views",
}: {
  platforms: Array<{
    platform: string;
    name: string;
    color: string;
    views: number;
    revenue: number;
    channelsCount: number;
  }>;
  metric?: "views" | "revenue";
}) {
  const sorted = [...platforms].sort((a, b) =>
    metric === "views" ? b.views - a.views : b.revenue - a.revenue
  );
  const total = sorted.reduce(
    (s, p) => s + (metric === "views" ? p.views : p.revenue),
    0
  );
  const max = Math.max(
    1,
    ...sorted.map((p) => (metric === "views" ? p.views : p.revenue))
  );

  if (sorted.length === 0) {
    return <p className="py-10 text-center text-xs text-zinc-500">Нет данных по платформам</p>;
  }

  return (
    <div className="space-y-3.5 py-2">
      {sorted.map((p) => {
        const val = metric === "views" ? p.views : p.revenue;
        const pctOfMax = Math.max(2, Math.round((val / max) * 100));
        const share = total > 0 ? ((val / total) * 100).toFixed(1) : "0";
        return (
          <div key={p.platform} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: p.color }}
                />
                <span className="font-medium text-zinc-200">{p.name}</span>
                <span className="text-zinc-500">{p.channelsCount} кан.</span>
              </div>
              <div className="flex items-center gap-3 tabular-nums">
                <span className="font-semibold text-white">
                  {metric === "views" ? formatCompact(val) : formatCurrency(val, 0)}
                </span>
                <span className="w-11 text-right text-zinc-500">{share}%</span>
              </div>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800/80">
              <div
                className="h-full rounded-full bg-zinc-200 transition-all duration-300"
                style={{ width: `${pctOfMax}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface MoneyPoint {
  date: string;
  revenue: number;
  spend: number;
}

function MoneyTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: MoneyPoint & { label: string } }>;
}) {
  if (!active || !payload || !payload[0]) return null;
  const d = payload[0].payload;
  const profit = d.revenue - d.spend;
  return (
    <div className="rounded-lg border border-zinc-800 bg-[#111113]/95 px-3 py-2.5 shadow-xl text-xs min-w-[170px]">
      <p className="mb-1.5 font-medium text-zinc-400">{d.label}</p>
      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-zinc-400">Доход</span>
          <span className="font-semibold text-emerald-400">
            {formatCurrency(d.revenue, 2)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-zinc-400">Расход</span>
          <span className="font-medium text-zinc-300">
            {formatCurrency(d.spend, 2)}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-4 border-t border-zinc-800 pt-1">
          <span className="text-zinc-400">Прибыль</span>
          <span
            className={`font-semibold ${
              profit >= 0 ? "text-white" : "text-rose-400"
            }`}
          >
            {formatCurrency(profit, 2)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function RevenueSpendChart({
  data,
  height = 280,
  showSummary = true,
}: {
  data: MoneyPoint[];
  height?: number;
  showSummary?: boolean;
}) {
  const formatted = data.map((d) => ({
    ...d,
    label: formatRuDate(d.date),
  }));

  const totalRev = formatted.reduce((s, d) => s + d.revenue, 0);
  const totalSpend = formatted.reduce((s, d) => s + d.spend, 0);
  const net = totalRev - totalSpend;

  return (
    <div>
      {showSummary && formatted.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/70 pb-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 tabular-nums">
            <div>
              <span className="text-zinc-500">Доход: </span>
              <span className="font-semibold text-emerald-400">
                {formatCurrency(totalRev, 0)}
              </span>
            </div>
            <div>
              <span className="text-zinc-500">Расход: </span>
              <span className="font-semibold text-zinc-300">
                {formatCurrency(totalSpend, 0)}
              </span>
            </div>
            <div>
              <span className="text-zinc-500">Чистыми: </span>
              <span className="font-semibold text-white">
                {formatCurrency(net, 0)}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-zinc-400">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-emerald-400 inline-block" />
              Доход
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 border-t border-dashed border-zinc-500 inline-block" />
              Расход
            </span>
          </div>
        </div>
      )}

      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={formatted} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#222226" vertical={false} />
            <XAxis
              dataKey="label"
              stroke="#52525b"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              minTickGap={24}
            />
            <YAxis
              stroke="#52525b"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `$${v}`}
            />
            <Tooltip content={<MoneyTooltip />} cursor={{ stroke: "#3f3f46", strokeWidth: 1 }} />
            <Line
              type="monotone"
              dataKey="revenue"
              name="Доход"
              stroke="#34d399"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: "#34d399", stroke: "#0a0a0b", strokeWidth: 2 }}
            />
            <Line
              type="monotone"
              dataKey="spend"
              name="Расход"
              stroke="#71717a"
              strokeWidth={1.75}
              strokeDasharray="4 4"
              dot={false}
              activeDot={{ r: 3.5, fill: "#a1a1aa", stroke: "#0a0a0b", strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function RetentionTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: { label: string; pct: number } }>;
}) {
  if (!active || !payload || !payload[0]) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border border-zinc-800 bg-[#111113]/95 px-3 py-2 shadow-xl text-xs">
      <p className="text-zinc-400">Секунда: {d.label}</p>
      <p className="mt-0.5 font-semibold text-white tabular-nums">
        Осталось зрителей: {d.pct}%
      </p>
    </div>
  );
}

export function RetentionCurveChart({
  data,
  height = 220,
}: {
  data: Array<{ second: number; pct: number }>;
  height?: number;
}) {
  const formatted = data.map((d) => ({
    ...d,
    label: `${d.second}с`,
  }));

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={formatted} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="bipMonoRet" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fafafa" stopOpacity={0.14} />
              <stop offset="100%" stopColor="#fafafa" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#222226" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="#52525b"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            stroke="#52525b"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip content={<RetentionTooltip />} cursor={{ stroke: "#3f3f46", strokeWidth: 1 }} />
          <ReferenceLine y={50} stroke="#3f3f46" strokeDasharray="4 4" />
          <Area
            type="monotone"
            dataKey="pct"
            name="Удержание"
            stroke="#e4e4e7"
            strokeWidth={2}
            fill="url(#bipMonoRet)"
            activeDot={{ r: 4, fill: "#ffffff", stroke: "#0a0a0b", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

interface PlatformLinePoint {
  date: string;
  [key: string]: string | number;
}

function PlatformLinesTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{
    dataKey?: string;
    name?: string;
    value?: number;
    color?: string;
    payload?: { label?: string };
  }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const label = payload[0]?.payload?.label || "";
  const sorted = [...payload].sort(
    (a, b) => Number(b.value || 0) - Number(a.value || 0)
  );
  return (
    <div className="rounded-lg border border-zinc-800 bg-[#111113]/95 px-3 py-2.5 shadow-xl text-xs min-w-[180px]">
      <p className="mb-1.5 font-medium text-zinc-400">{label}</p>
      <div className="space-y-1 tabular-nums">
        {sorted.map((item) => (
          <div
            key={String(item.dataKey)}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 text-zinc-300">
              <span
                className="h-1.5 w-1.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              {item.name}
            </span>
            <span className="font-semibold text-white">
              {formatNumber(Number(item.value || 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Clean multi-line chart showing daily views for each active platform,
 * with interactive pill toggles to focus on specific platforms.
 */
export function PlatformLinesChart({
  data,
  activePlatforms,
  height = 290,
}: {
  data: PlatformLinePoint[];
  activePlatforms: string[];
  height?: number;
}) {
  const available = PLATFORM_LIST.filter((p) =>
    activePlatforms.includes(p.key)
  );
  const [selected, setSelected] = useState<string[]>(
    available.map((p) => p.key)
  );

  // Keep selected synced if available platforms change
  const effectiveSelected =
    selected.filter((k) => activePlatforms.includes(k)).length > 0
      ? selected.filter((k) => activePlatforms.includes(k))
      : available.map((p) => p.key);

  const formatted: Array<PlatformLinePoint & { label: string }> = data.map(
    (d) => ({
      ...d,
      label: formatRuDate(String(d.date || "")),
    })
  );

  function togglePlatform(key: string) {
    setSelected((prev) => {
      const current =
        prev.filter((k) => activePlatforms.includes(k)).length > 0
          ? prev.filter((k) => activePlatforms.includes(k))
          : available.map((p) => p.key);
      if (current.includes(key)) {
        if (current.length === 1) return current; // keep at least 1
        return current.filter((k) => k !== key);
      }
      return [...current, key];
    });
  }

  return (
    <div>
      {/* Minimalist interactive platform toggles */}
      <div className="mb-4 flex flex-wrap items-center gap-1.5 border-b border-zinc-800/70 pb-3">
        <button
          type="button"
          onClick={() => setSelected(available.map((p) => p.key))}
          className={`rounded-md border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
            effectiveSelected.length === available.length
              ? "border-zinc-600 bg-zinc-800 text-white"
              : "border-zinc-800 bg-[#0a0a0b] text-zinc-500 hover:text-zinc-300"
          }`}
        >
          Все ({available.length})
        </button>
        {available.map((p) => {
          const isOn = effectiveSelected.includes(p.key);
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => togglePlatform(p.key)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                isOn
                  ? "border-zinc-700 bg-zinc-900 text-zinc-100"
                  : "border-zinc-800/60 bg-transparent text-zinc-600 hover:text-zinc-400"
              }`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full transition-opacity"
                style={{
                  backgroundColor: p.color,
                  opacity: isOn ? 1 : 0.3,
                }}
              />
              {p.shortName}
            </button>
          );
        })}
      </div>

      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={formatted}
            margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#222226"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              stroke="#52525b"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              minTickGap={24}
            />
            <YAxis
              stroke="#52525b"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => formatCompact(Number(v))}
            />
            <Tooltip
              content={<PlatformLinesTooltip />}
              cursor={{ stroke: "#3f3f46", strokeWidth: 1 }}
            />
            {available
              .filter((p) => effectiveSelected.includes(p.key))
              .map((p) => (
                <Line
                  key={p.key}
                  type="monotone"
                  dataKey={p.key}
                  name={p.name}
                  stroke={p.color}
                  strokeWidth={1.75}
                  dot={false}
                  activeDot={{
                    r: 3.5,
                    fill: p.color,
                    stroke: "#0a0a0b",
                    strokeWidth: 1.5,
                  }}
                />
              ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/**
 * Small-multiples grid: one dedicated, ultra-clean daily views chart per platform.
 */
export function PlatformMiniChartsGrid({
  data,
  platforms,
}: {
  data: PlatformLinePoint[];
  platforms: Array<{
    platform: string;
    name: string;
    slug: string;
    color: string;
    views: number;
    channelsCount: number;
  }>;
}) {
  const formatted: Array<PlatformLinePoint & { label: string }> = data.map(
    (d) => ({
      ...d,
      label: formatRuDate(String(d.date || "")),
    })
  );

  if (platforms.length === 0) {
    return (
      <p className="py-10 text-center text-xs text-zinc-500">
        Нет данных по платформам
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {platforms.map((p) => {
        const meta = getPlatformMeta(p.platform);
        const series = formatted.map((d) => ({
          date: String(d.date),
          label: d.label,
          views: Number(d[p.platform] || 0),
        }));
        const periodTotal = series.reduce((s, x) => s + x.views, 0);
        const dailyAvg =
          series.length > 0 ? Math.round(periodTotal / series.length) : 0;

        return (
          <Link
            key={p.platform}
            href={`/platforms/${p.slug}`}
            className="group rounded-xl border border-zinc-800/80 bg-[#0d0d0f] p-4 transition hover:border-zinc-700"
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: meta.color }}
                  />
                  <span className="text-xs font-semibold text-zinc-100 group-hover:text-white">
                    {meta.name}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  ~{formatCompact(dailyAvg)} / день • {p.channelsCount} кан.
                </p>
              </div>
              <span className="text-sm font-semibold text-zinc-100 tabular-nums">
                {formatCompact(periodTotal)}
              </span>
            </div>

            <div style={{ width: "100%", height: 115 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={series}
                  margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id={`miniGrad_${p.platform}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={meta.color}
                        stopOpacity={0.22}
                      />
                      <stop
                        offset="100%"
                        stopColor={meta.color}
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#1e1e22"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    stroke="#52525b"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={30}
                  />
                  <YAxis
                    stroke="#52525b"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatCompact(Number(v))}
                  />
                  <Tooltip
                    content={<ViewsTooltip />}
                    cursor={{ stroke: "#3f3f46", strokeWidth: 1 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="views"
                    name={meta.name}
                    stroke={meta.color}
                    strokeWidth={1.75}
                    fill={`url(#miniGrad_${p.platform})`}
                    activeDot={{
                      r: 3,
                      fill: meta.color,
                      stroke: "#0a0a0b",
                      strokeWidth: 1.5,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

