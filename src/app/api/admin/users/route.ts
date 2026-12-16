import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("users:manage");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const [users, roles] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        emailVerified: true,
        roleId: true,
        role: { select: { id: true, name: true, color: true, slug: true } },
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.role.findMany({ orderBy: { createdAt: "asc" } }),
  ]);

  return NextResponse.json({ users, roles });
}

export async function PUT(req: NextRequest) {
  try {
    await requirePermission("users:manage");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const { userId, roleId, fullName } = await req.json();
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { roleId, fullName },
    include: { role: true },
  });

  return NextResponse.json({ user: updated });
}
