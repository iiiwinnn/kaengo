import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { ALL_PERMISSIONS } from "@/lib/permissions";

export async function GET() {
  try {
    await requirePermission("roles:manage");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const roles = await prisma.role.findMany({
    include: { _count: { select: { users: true } } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ roles, permissionCatalog: ALL_PERMISSIONS });
}

export async function POST(req: NextRequest) {
  try {
    await requirePermission("roles:manage");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const { name, slug, color, description, permissions } = await req.json();
  if (!name) return NextResponse.json({ error: "กรุณาระบุชื่อยศ" }, { status: 400 });

  const finalSlug =
    (slug || name)
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "") || `role-${Date.now()}`;

  const role = await prisma.role.create({
    data: {
      name: name.trim(),
      slug: finalSlug,
      color: color || "#0F172A",
      description: description || "",
      isSystem: false,
      permissions: JSON.stringify(permissions || ["events:read"]),
    },
  });

  return NextResponse.json({ role });
}

export async function PUT(req: NextRequest) {
  try {
    await requirePermission("roles:manage");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const { id, name, color, description, permissions } = await req.json();
  if (!id) return NextResponse.json({ error: "Missing role id" }, { status: 400 });

  const role = await prisma.role.update({
    where: { id },
    data: {
      name: name?.trim(),
      color,
      description,
      permissions: JSON.stringify(permissions || []),
    },
  });

  return NextResponse.json({ role });
}

export async function DELETE(req: NextRequest) {
  try {
    await requirePermission("roles:manage");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const role = await prisma.role.findUnique({ where: { id } });
  if (!role || role.isSystem) {
    return NextResponse.json({ error: "ไม่สามารถลบยศหลักของระบบได้" }, { status: 400 });
  }

  await prisma.role.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
