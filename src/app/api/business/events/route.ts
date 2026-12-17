import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [events, districts] = await Promise.all([
    prisma.event.findMany({
      where: { createdById: user.id },
      include: { district: { select: { id: true, nameTh: true, slug: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.district.findMany({
      orderBy: { nameTh: "asc" },
      select: { id: true, nameTh: true, slug: true },
    }),
  ]);

  return NextResponse.json({ events, districts });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const id = body.id as string;
  if (!id) {
    return NextResponse.json({ error: "Missing event id" }, { status: 400 });
  }

  const existing = await prisma.event.findUnique({ where: { id } });
  const isSuperAdmin = user.permissions.includes("*");
  if (!existing || (existing.createdById !== user.id && !isSuperAdmin)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const nextStatus =
    body.status === "PUBLISHED" || body.status === "DRAFT" ? body.status : existing.status;

  const updated = await prisma.event.update({
    where: { id },
    data: { status: nextStatus },
  });

  revalidatePath("/");
  revalidatePath("/calendar");
  revalidatePath(`/events/${updated.slug}`);

  return NextResponse.json({ event: updated });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const existing = await prisma.event.findUnique({ where: { id } });
  const isSuperAdmin = user.permissions.includes("*");
  if (!existing || (existing.createdById !== user.id && !isSuperAdmin)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.event.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/calendar");

  return NextResponse.json({ ok: true });
}
