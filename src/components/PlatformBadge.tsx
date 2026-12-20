"use client";

import { getPlatformMeta } from "@/lib/platforms";
import { cn } from "@/lib/format";

export function PlatformBadge({
  platform,
  short = false,
  className,
}: {
  platform: string;
  short?: boolean;
  className?: string;
}) {
  const meta = getPlatformMeta(platform);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/90 px-2 py-0.5 text-xs font-medium text-zinc-200 whitespace-nowrap",
        className
      )}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0 opacity-90"
        style={{ backgroundColor: meta.color }}
      />
      {short ? meta.shortName : meta.name}
    </span>
  );
}
