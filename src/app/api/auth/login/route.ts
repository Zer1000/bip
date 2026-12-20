import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // One-click demo login
    if (body.demo === true) {
      const demoUser = await prisma.user.findUnique({
        where: { email: "demo@bip.app" },
        include: { memberships: { orderBy: { joinedAt: "asc" } } },
      });
      if (!demoUser || demoUser.memberships.length === 0) {
        return NextResponse.json(
          { error: "Демо-аккаунт не найден. Выполните npm run db:seed" },
          { status: 404 }
        );
      }
      await setSessionCookie({
        userId: demoUser.id,
        email: demoUser.email,
        workspaceId: demoUser.memberships[0].workspaceId,
      });
      return NextResponse.json({
        ok: true,
        user: { id: demoUser.id, email: demoUser.email, name: demoUser.name },
      });
    }

    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Введите email и пароль" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { memberships: { orderBy: { joinedAt: "asc" } } },
    });

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json(
        { error: "Неверный email или пароль" },
        { status: 401 }
      );
    }

    if (user.memberships.length === 0) {
      return NextResponse.json(
        { error: "У пользователя нет активного рабочего пространства" },
        { status: 403 }
      );
    }

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      workspaceId: user.memberships[0].workspaceId,
    });

    return NextResponse.json({
      ok: true,
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Ошибка авторизации" }, { status: 500 });
  }
}
