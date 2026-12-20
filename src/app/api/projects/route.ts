import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";
import { calcRoi, calcRpm } from "@/lib/format";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const projects = await prisma.project.findMany({
    where: { workspaceId: ctx.workspace.id },
    include: {
      channels: {
        include: { _count: { select: { videos: true } } },
      },
      _count: { select: { creatives: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const enriched = projects.map((p) => {
    const views = p.channels.reduce((s, c) => s + c.totalViews, 0);
    const followers = p.channels.reduce((s, c) => s + c.followers, 0);
    const clicks = p.channels.reduce((s, c) => s + c.linkClicks, 0);
    const conversions = p.channels.reduce((s, c) => s + c.conversions, 0);
    const revenue = Number(
      p.channels.reduce((s, c) => s + c.adRevenue + c.affiliateRevenue, 0).toFixed(2)
    );
    const spend = Number(
      p.channels.reduce((s, c) => s + c.adSpend, 0).toFixed(2)
    );
    const videosCount = p.channels.reduce((s, c) => s + c._count.videos, 0);

    return {
      ...p,
      stats: {
        views,
        followers,
        clicks,
        conversions,
        revenue,
        spend,
        profit: Number((revenue - spend).toFixed(2)),
        roi: Number(calcRoi(revenue, spend).toFixed(1)),
        rpm: Number(calcRpm(revenue, views).toFixed(2)),
        channelsCount: p.channels.length,
        videosCount,
      },
    };
  });

  return NextResponse.json({ projects: enriched });
}

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const name = String(body.name || "").trim();
  const niche = String(body.niche || "").trim() || "Общий трафик";
  if (!name) {
    return NextResponse.json({ error: "Укажите название проекта / сетки" }, { status: 400 });
  }

  const project = await prisma.project.create({
    data: {
      workspaceId: ctx.workspace.id,
      name,
      niche,
      offerName: String(body.offerName || "").trim(),
      offerUrl: String(body.offerUrl || "").trim(),
      color: String(body.color || "#8b5cf6"),
      targetRoi: Number(body.targetRoi) || 150,
    },
  });

  return NextResponse.json({ ok: true, project });
}

export async function DELETE(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  await prisma.project.deleteMany({
    where: { id, workspaceId: ctx.workspace.id },
  });

  return NextResponse.json({ ok: true });
}
