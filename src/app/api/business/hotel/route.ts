import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const app = await prisma.partnerApplication.findFirst({
    where: { userId: user.id, orgType: "HOTEL" },
    include: { hotels: true },
  });

  const joinedYear =
    app?.signedAt?.getFullYear() ??
    app?.createdAt?.getFullYear() ??
    new Date().getFullYear();

  return NextResponse.json({ hotels: app?.hotels || [], joinedYear });
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "Missing hotel id" }, { status: 400 });

  const updated = await prisma.hotel.update({
    where: { id: body.id },
    data: {
      name: body.name,
      pricePerNight: body.pricePerNight ? Number(body.pricePerNight) : null,
      priceRangeText: body.priceRangeText || null,
      availableRooms: body.availableRooms !== undefined ? Number(body.availableRooms) : undefined,
      promoText: body.promoText || null,
      googleMapsUrl: body.googleMapsUrl,
      imageUrl: body.imageUrl || undefined,
      phone: body.phone || null,
      availabilityUpdatedAt: new Date(),
    },
  });

  revalidatePath("/events/[id]", "page");
  return NextResponse.json({ hotel: updated });
}
