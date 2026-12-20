import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";
import crypto from "crypto";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [members, invites, syncLogs] = await Promise.all([
    prisma.workspaceMember.findMany({
      where: { workspaceId: ctx.workspace.id },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatarColor: true },
        },
      },
      orderBy: { joinedAt: "asc" },
    }),
    prisma.workspaceInvite.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.syncLog.findMany({
      where: { workspaceId: ctx.workspace.id },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
  ]);

  return NextResponse.json({
    workspace: ctx.workspace,
    currentUserRole: ctx.role,
    members: members.map((m) => ({
      id: m.id,
      userId: m.userId,
      role: m.role,
      joinedAt: m.joinedAt,
      name: m.user.name,
      email: m.user.email,
      avatarColor: m.user.avatarColor,
    })),
    invites,
    syncLogs,
  });
}

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["OWNER", "ADMIN"].includes(ctx.role)) {
    return NextResponse.json(
      { error: "Недостаточно прав для приглашения участников" },
      { status: 403 }
    );
  }

  const body = await req.json();
  const email = String(body.email || "").trim().toLowerCase();
  const role = ["ADMIN", "EDITOR", "ANALYST"].includes(body.role)
    ? body.role
    : "ANALYST";

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Укажите корректный email" }, { status: 400 });
  }

  // Check if user already exists in workspace
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    const alreadyMember = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId: ctx.workspace.id,
          userId: existingUser.id,
        },
      },
    });
    if (alreadyMember) {
      return NextResponse.json(
        { error: "Этот пользователь уже состоит в команде" },
        { status: 409 }
      );
    }
  }

  const token = `inv_${crypto.randomBytes(12).toString("hex")}`;
  const invite = await prisma.workspaceInvite.create({
    data: {
      workspaceId: ctx.workspace.id,
      email,
      role,
      token,
      status: "PENDING",
    },
  });

  return NextResponse.json({ ok: true, invite });
}

export async function PATCH(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["OWNER", "ADMIN"].includes(ctx.role)) {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }

  const body = await req.json();
  const memberId = String(body.memberId || "");
  const role = String(body.role || "");

  if (!memberId || !["ADMIN", "EDITOR", "ANALYST"].includes(role)) {
    return NextResponse.json({ error: "Неверные параметры" }, { status: 400 });
  }

  const target = await prisma.workspaceMember.findUnique({
    where: { id: memberId },
  });
  if (!target || target.workspaceId !== ctx.workspace.id) {
    return NextResponse.json({ error: "Участник не найден" }, { status: 404 });
  }
  if (target.role === "OWNER") {
    return NextResponse.json(
      { error: "Нельзя изменить роль владельца" },
      { status: 400 }
    );
  }

  const updated = await prisma.workspaceMember.update({
    where: { id: memberId },
    data: { role },
  });

  return NextResponse.json({ ok: true, member: updated });
}

export async function DELETE(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["OWNER", "ADMIN"].includes(ctx.role)) {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const inviteId = searchParams.get("inviteId");
  const memberId = searchParams.get("memberId");

  if (inviteId) {
    await prisma.workspaceInvite.deleteMany({
      where: { id: inviteId, workspaceId: ctx.workspace.id },
    });
    return NextResponse.json({ ok: true });
  }

  if (memberId) {
    const target = await prisma.workspaceMember.findUnique({
      where: { id: memberId },
    });
    if (!target || target.workspaceId !== ctx.workspace.id) {
      return NextResponse.json({ error: "Участник не найден" }, { status: 404 });
    }
    if (target.role === "OWNER") {
      return NextResponse.json(
        { error: "Нельзя удалить владельца рабочего пространства" },
        { status: 400 }
      );
    }
    await prisma.workspaceMember.delete({ where: { id: memberId } });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Укажите inviteId или memberId" }, { status: 400 });
}
