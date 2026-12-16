import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("hotels:manage");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const hotels = await prisma.hotel.findMany({
    include: { district: true },
    orderBy: [{ isVerifiedPartner: "desc" }, { name: "asc" }],
  });
  return NextResponse.json({ hotels });
}

export async function PUT(req: NextRequest) {
  try {
    await requirePermission("hotels:verify");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const body = await req.json();
  const updated = await prisma.hotel.update({
    where: { id: body.id },
    data: {
      name: body.name,
      isVerifiedPartner: body.isVerifiedPartner,
      pricePerNight: body.pricePerNight ? Number(body.pricePerNight) : null,
      promoText: body.promoText || null,
      googleMapsUrl: body.googleMapsUrl,
      availabilityUpdatedAt: new Date(),
    },
  });
  revalidatePath("/events/[id]", "page");
  return NextResponse.json({ hotel: updated });
}
