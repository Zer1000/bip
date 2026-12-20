"use client";

import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/format";

interface KpiCardProps {
  label: string;
  value: string;
  sublabel?: string;
  badge?: string;
  badgeTone?: "positive" | "negative" | "neutral";
  icon?: LucideIcon;
  accentColor?: string;
  className?: string;
}

export function KpiCard({
  label,
  value,
  sublabel,
  badge,
  badgeTone = "neutral",
  icon: Icon,
  className,
}: KpiCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-zinc-800/80 bg-[#111113] p-5 transition-colors hover:border-zinc-700/80",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-400">{label}</span>
        {Icon && <Icon className="h-4 w-4 text-zinc-500" />}
      </div>

      <div className="mt-2.5 flex items-baseline gap-2.5">
        <span className="text-2xl font-semibold tracking-tight text-zinc-50 tabular-nums">
          {value}
        </span>
        {badge && (
          <span
            className={cn(
              "text-xs font-medium tabular-nums",
              badgeTone === "positive" && "text-emerald-400",
              badgeTone === "negative" && "text-rose-400",
              badgeTone === "neutral" && "text-zinc-400"
            )}
          >
            {badge}
          </span>
        )}
      </div>

      {sublabel && (
        <p className="mt-1.5 text-xs text-zinc-500">{sublabel}</p>
      )}
    </div>
  );
}
