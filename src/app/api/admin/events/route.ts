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

  const [events, districts] = await Promise.all([
    prisma.event.findMany({
      include: { district: true, sources: true },
      orderBy: { startDate: "asc" },
    }),
    prisma.district.findMany({
      orderBy: { nameTh: "asc" },
      select: { id: true, nameTh: true, slug: true, lat: true, lng: true },
    }),
  ]);
  return NextResponse.json({ events, districts });
}

export async function PUT(req: NextRequest) {
  try {
    await requirePermission("events:edit");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const body = await req.json();
  const startDate = body.startDate ? new Date(body.startDate) : undefined;
  const endDate = body.endDate ? new Date(body.endDate) : startDate;

  const updated = await prisma.event.update({
    where: { id: body.id },
    data: {
      title: body.title,
      category: typeof body.category === "string" ? body.category : "",
      venueName: body.venueName,
      districtId: body.districtId || undefined,
      lat: body.lat !== undefined ? Number(body.lat) : undefined,
      lng: body.lng !== undefined ? Number(body.lng) : undefined,
      startDate: startDate && !isNaN(startDate.getTime()) ? startDate : undefined,
      endDate: endDate && !isNaN(endDate.getTime()) ? endDate : undefined,
      timeLabel: body.timeLabel,
      posterUrl: typeof body.posterUrl === "string" ? body.posterUrl : "",
      primarySourceName: body.primarySourceName,
      primarySourceUrl: body.primarySourceUrl?.trim() || null,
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

  const deleteAll = req.nextUrl.searchParams.get("all") === "true";
  if (deleteAll) {
    await prisma.event.deleteMany({});
    revalidatePath("/");
    revalidatePath("/calendar");
    revalidatePath("/events/[id]", "page");
    return NextResponse.json({ ok: true, deletedAll: true });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await prisma.event.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/calendar");
  revalidatePath("/events/[id]", "page");
  return NextResponse.json({ ok: true });
}
