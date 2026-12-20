import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function GET(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const platform = searchParams.get("platform") || undefined;
  const projectId = searchParams.get("projectId") || undefined;
  const channelId = searchParams.get("channelId") || undefined;
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const sortBy = searchParams.get("sortBy") || "views";
  const viralOnly = searchParams.get("viralOnly") === "true";

  const orderByMap: Record<string, Record<string, "asc" | "desc">> = {
    views: { views: "desc" },
    revenue: { affiliateRevenue: "desc" },
    completion: { completionRate: "desc" },
    viral: { viralScore: "desc" },
    recent: { publishedAt: "desc" },
    clicks: { linkClicks: "desc" },
  };

  const videos = await prisma.video.findMany({
    where: {
      channel: {
        workspaceId: ctx.workspace.id,
        ...(projectId ? { projectId } : {}),
      },
      ...(platform ? { platform } : {}),
      ...(channelId ? { channelId } : {}),
      ...(viralOnly ? { isViral: true } : {}),
    },
    include: {
      channel: {
        select: {
          id: true,
          handle: true,
          displayName: true,
          platform: true,
          avatarColor: true,
          project: { select: { id: true, name: true, color: true } },
        },
      },
      creative: { select: { id: true, title: true } },
    },
    orderBy: orderByMap[sortBy] ?? { views: "desc" },
    take: 120,
  });

  const filtered = q
    ? videos.filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          v.channel.handle.toLowerCase().includes(q) ||
          v.channel.displayName.toLowerCase().includes(q)
      )
    : videos;

  return NextResponse.json({ videos: filtered });
}
