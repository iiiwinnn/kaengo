import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("events:read");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const events = await prisma.event.findMany({
    include: { district: true, sources: true },
    orderBy: { startDate: "asc" },
  });
  return NextResponse.json({ events });
}

export async function PUT(req: NextRequest) {
  try {
    await requirePermission("events:edit");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const body = await req.json();
  const updated = await prisma.event.update({
    where: { id: body.id },
    data: {
      title: body.title,
      category: body.category,
      venueName: body.venueName,
      timeLabel: body.timeLabel,
      isFree: body.isFree,
      isFeatured: body.isFeatured,
      status: body.status,
      description: body.description,
    },
  });
  revalidatePath("/");
  revalidatePath("/calendar");
  revalidatePath(`/events/${updated.slug}`);
  return NextResponse.json({ event: updated });
}

export async function DELETE(req: NextRequest) {
  try {
    await requirePermission("events:delete");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await prisma.event.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/calendar");
  return NextResponse.json({ ok: true });
}
