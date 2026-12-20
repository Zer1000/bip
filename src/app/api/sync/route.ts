import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";
import { syncChannelMetrics } from "@/lib/providers";

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const channelId = body.channelId ? String(body.channelId) : null;

  if (channelId) {
    const channel = await prisma.channel.findFirst({
      where: { id: channelId, workspaceId: ctx.workspace.id },
    });
    if (!channel) {
      return NextResponse.json({ error: "Канал не найден" }, { status: 404 });
    }
    const result = await syncChannelMetrics(channel.id);
    return NextResponse.json({ ok: true, ...result });
  }

  // Sync all workspace channels
  const channels = await prisma.channel.findMany({
    where: { workspaceId: ctx.workspace.id },
    select: { id: true },
  });

  let totalAddedViews = 0;
  let totalAddedRevenue = 0;

  for (const ch of channels) {
    const res = await syncChannelMetrics(ch.id);
    totalAddedViews += res.addedViews;
    totalAddedRevenue += res.addedRevenue;
  }

  return NextResponse.json({
    ok: true,
    channelsSynced: channels.length,
    totalAddedViews,
    totalAddedRevenue: Number(totalAddedRevenue.toFixed(2)),
  });
}
