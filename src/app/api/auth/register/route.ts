import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const workspaceName =
      String(body.workspaceName || "").trim() || `${name || "My"} Traffic Studio`;

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Укажите имя, email и пароль не короче 6 символов" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Пользователь с таким email уже зарегистрирован" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const slug = `${workspaceName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "studio"}-${Date.now().toString(36)}`;

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        avatarColor: "#8b5cf6",
      },
    });

    const workspace = await prisma.workspace.create({
      data: {
        name: workspaceName,
        slug,
        members: {
          create: {
            userId: user.id,
            role: "OWNER",
          },
        },
        projects: {
          create: {
            name: "Основная сетка 9:16",
            niche: "Универсальный трафик",
            offerName: "Основной оффер",
            color: "#6366f1",
            targetRoi: 180,
          },
        },
      },
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      workspaceId: workspace.id,
    });

    return NextResponse.json({
      ok: true,
      user: { id: user.id, email: user.email, name: user.name },
      workspace: { id: workspace.id, name: workspace.name },
    });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Ошибка регистрации" }, { status: 500 });
  }
}
