import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";
import { PLATFORM_LIST, PLATFORMS, type PlatformKey } from "@/lib/platforms";
import {
  createDemoChannelForWorkspace,
  getOAuthAuthorizationUrl,
} from "@/lib/providers";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [channels, projects] = await Promise.all([
    prisma.channel.findMany({
      where: { workspaceId: ctx.workspace.id },
      include: { project: true, _count: { select: { videos: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.project.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const providers = PLATFORM_LIST.map((meta) => {
    const oauth = getOAuthAuthorizationUrl(meta.key, ctx.workspace.id);
    const connected = channels.filter((c) => c.platform === meta.key);
    return {
      ...meta,
      oauthConfigured: oauth.configured,
      oauthUrl: oauth.url,
      connectedCount: connected.length,
    };
  });

  return NextResponse.json({ providers, channels, projects });
}

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const platform = String(body.platform || "") as PlatformKey;
  const mode = String(body.mode || "DEMO");
  const handle = String(body.handle || "").trim();
  const displayName = String(body.displayName || "").trim();
  const projectId = body.projectId ? String(body.projectId) : null;

  if (!PLATFORMS[platform]) {
    return NextResponse.json({ error: "Неизвестная платформа" }, { status: 400 });
  }

  if (mode === "OAUTH") {
    const oauth = getOAuthAuthorizationUrl(platform, ctx.workspace.id);
    if (!oauth.configured || !oauth.url) {
      return NextResponse.json(
        {
          error: `OAuth-ключи для ${PLATFORMS[platform].name} не заданы в .env (${PLATFORMS[platform].envClientIdKey}). Используйте Demo-подключение или добавьте ключи в .env.`,
        },
        { status: 400 }
      );
    }
    return NextResponse.json({ ok: true, redirectUrl: oauth.url });
  }

  const finalHandle =
    handle || `@${PLATFORMS[platform].slug.replace("-", "_")}_${Math.floor(100 + Math.random() * 900)}`;

  const channel = await createDemoChannelForWorkspace({
    workspaceId: ctx.workspace.id,
    platform,
    handle: finalHandle,
    displayName: displayName || finalHandle.replace("@", ""),
    projectId,
  });

  return NextResponse.json({ ok: true, channel });
}

export async function DELETE(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const channelId = searchParams.get("channelId");
  if (!channelId) {
    return NextResponse.json({ error: "channelId required" }, { status: 400 });
  }

  await prisma.channel.deleteMany({
    where: { id: channelId, workspaceId: ctx.workspace.id },
  });

  return NextResponse.json({ ok: true });
}
