import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const video = await prisma.video.findFirst({
    where: { id, channel: { workspaceId: ctx.workspace.id } },
    include: {
      channel: {
        include: { project: true },
      },
      creative: {
        include: {
          videos: {
            include: {
              channel: {
                select: { id: true, handle: true, displayName: true, platform: true },
              },
            },
            orderBy: { views: "desc" },
          },
        },
      },
      dailyStats: { orderBy: { date: "asc" } },
    },
  });

  if (!video) {
    return NextResponse.json({ error: "Видео не найдено" }, { status: 404 });
  }

  return NextResponse.json({
    video: {
      ...video,
      retentionCurve: JSON.parse(video.retentionCurveJson || "[]"),
      trafficSources: JSON.parse(video.trafficSourcesJson || "[]"),
      audienceGeo: JSON.parse(video.audienceGeoJson || "[]"),
    },
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const existing = await prisma.video.findFirst({
    where: { id, channel: { workspaceId: ctx.workspace.id } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Видео не найдено" }, { status: 404 });
  }

  const body = await req.json();
  const spend =
    body.spend !== undefined ? Number(body.spend) || 0 : existing.spend;
  const affiliateRevenue =
    body.affiliateRevenue !== undefined
      ? Number(body.affiliateRevenue) || 0
      : existing.affiliateRevenue;
  const adRevenue =
    body.adRevenue !== undefined
      ? Number(body.adRevenue) || 0
      : existing.adRevenue;
  const totalRev = adRevenue + affiliateRevenue;
  const rpm =
    existing.views > 0
      ? Number(((totalRev / existing.views) * 1000).toFixed(2))
      : 0;
  const cpm =
    existing.views > 0
      ? Number(((spend / existing.views) * 1000).toFixed(2))
      : 0;

  const updated = await prisma.video.update({
    where: { id },
    data: {
      spend,
      affiliateRevenue,
      adRevenue,
      rpm,
      cpm,
    },
  });

  return NextResponse.json({ ok: true, video: updated });
}
