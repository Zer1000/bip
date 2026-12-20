import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";
import { calcEr, calcRoi, calcRpm } from "@/lib/format";

export async function GET(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const projectId = searchParams.get("projectId") || undefined;

  const creatives = await prisma.creative.findMany({
    where: {
      workspaceId: ctx.workspace.id,
      ...(projectId ? { projectId } : {}),
    },
    include: {
      project: true,
      videos: {
        include: {
          channel: {
            select: { id: true, handle: true, displayName: true, platform: true },
          },
        },
        orderBy: { views: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const enriched = creatives.map((c) => {
    const totalViews = c.videos.reduce((s, v) => s + v.views, 0);
    const totalLikes = c.videos.reduce((s, v) => s + v.likes, 0);
    const totalComments = c.videos.reduce((s, v) => s + v.comments, 0);
    const totalShares = c.videos.reduce((s, v) => s + v.shares, 0);
    const totalSaves = c.videos.reduce((s, v) => s + v.saves, 0);
    const totalClicks = c.videos.reduce((s, v) => s + v.linkClicks, 0);
    const totalConversions = c.videos.reduce((s, v) => s + v.conversions, 0);
    const totalRevenue = Number(
      c.videos.reduce((s, v) => s + v.adRevenue + v.affiliateRevenue, 0).toFixed(2)
    );
    const totalSpend = Number(
      (c.productionCost + c.videos.reduce((s, v) => s + v.spend, 0)).toFixed(2)
    );
    const avgCompletion =
      c.videos.length > 0
        ? Number(
            (
              c.videos.reduce((s, v) => s + v.completionRate, 0) / c.videos.length
            ).toFixed(1)
          )
        : 0;

    const winnerVideo = c.videos[0] ?? null;

    return {
      ...c,
      totals: {
        views: totalViews,
        likes: totalLikes,
        comments: totalComments,
        shares: totalShares,
        saves: totalSaves,
        clicks: totalClicks,
        conversions: totalConversions,
        revenue: totalRevenue,
        spend: totalSpend,
        profit: Number((totalRevenue - totalSpend).toFixed(2)),
        roi: Number(calcRoi(totalRevenue, totalSpend).toFixed(1)),
        rpm: Number(calcRpm(totalRevenue, totalViews).toFixed(2)),
        er: Number(
          calcEr(totalViews, totalLikes, totalComments, totalShares, totalSaves).toFixed(2)
        ),
        avgCompletion,
        platformsCount: c.videos.length,
        winnerPlatform: winnerVideo?.platform ?? null,
      },
    };
  });

  return NextResponse.json({ creatives: enriched });
}

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const title = String(body.title || "").trim();
  if (!title) {
    return NextResponse.json({ error: "Укажите название креатива" }, { status: 400 });
  }

  const creative = await prisma.creative.create({
    data: {
      workspaceId: ctx.workspace.id,
      projectId: body.projectId || null,
      title,
      hookText: String(body.hookText || "").trim(),
      durationSec: Number(body.durationSec) || 25,
      tags: String(body.tags || "").trim(),
      offerName: String(body.offerName || "").trim(),
      productionCost: Number(body.productionCost) || 0,
      accentColor: String(body.accentColor || "#8b5cf6"),
    },
  });

  // Optionally link video IDs
  if (Array.isArray(body.videoIds) && body.videoIds.length > 0) {
    await prisma.video.updateMany({
      where: {
        id: { in: body.videoIds },
        channel: { workspaceId: ctx.workspace.id },
      },
      data: { creativeId: creative.id },
    });
  }

  return NextResponse.json({ ok: true, creative });
}
