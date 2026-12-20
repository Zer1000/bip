import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function GET(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const platform = searchParams.get("platform") || undefined;
  const projectId = searchParams.get("projectId") || undefined;

  const channels = await prisma.channel.findMany({
    where: {
      workspaceId: ctx.workspace.id,
      ...(platform ? { platform } : {}),
      ...(projectId ? { projectId } : {}),
    },
    include: {
      project: true,
      _count: { select: { videos: true } },
    },
    orderBy: { totalViews: "desc" },
  });

  return NextResponse.json({ channels });
}
