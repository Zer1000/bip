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
  const channel = await prisma.channel.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
    include: {
      project: true,
      videos: {
        include: { creative: { select: { id: true, title: true } } },
        orderBy: { publishedAt: "desc" },
      },
      dailyStats: { orderBy: { date: "asc" } },
      syncLogs: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });

  if (!channel) {
    return NextResponse.json({ error: "Канал не найден" }, { status: 404 });
  }

  const projects = await prisma.project.findMany({
    where: { workspaceId: ctx.workspace.id },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ channel, projects });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const existing = await prisma.channel.findFirst({
    where: { id, workspaceId: ctx.workspace.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Канал не найден" }, { status: 404 });
  }

  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (body.projectId !== undefined) data.projectId = body.projectId || null;
  if (body.adSpend !== undefined) data.adSpend = Number(body.adSpend) || 0;
  if (body.affiliateRevenue !== undefined)
    data.affiliateRevenue = Number(body.affiliateRevenue) || 0;
  if (body.displayName !== undefined)
    data.displayName = String(body.displayName).trim() || existing.displayName;

  const updated = await prisma.channel.update({
    where: { id },
    data,
    include: { project: true },
  });

  return NextResponse.json({ ok: true, channel: updated });
}
