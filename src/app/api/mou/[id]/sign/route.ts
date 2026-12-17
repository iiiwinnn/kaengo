import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { extractGoogleMapsInfo, resolveHotelPhotoUrl } from "@/lib/geo";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  }

  const { id } = await params;
  const app = await prisma.partnerApplication.findUnique({ where: { id } });
  if (!app || app.userId !== user.id) {
    return NextResponse.json({ error: "ไม่พบคำขอ MOU" }, { status: 404 });
  }

  if (app.status !== "APPROVED_FOR_SIGNING") {
    return NextResponse.json({ error: "คำขอยังไม่อยู่ในขั้นตอนลงนาม" }, { status: 400 });
  }

  // Upgrade user's role based on orgType / sector
  let targetRoleSlug = app.sector === "GOVERNMENT" ? "partner-government" : "partner-private";
  if (app.orgType === "HOTEL") {
    targetRoleSlug = "partner-hotel";
  }

  const targetRole = await prisma.role.findUnique({ where: { slug: targetRoleSlug } });
  if (targetRole) {
    await prisma.user.update({
      where: { id: user.id },
      data: { roleId: targetRole.id },
    });
  }

  const updated = await prisma.partnerApplication.update({
    where: { id: app.id },
    data: {
      status: "ACTIVE",
      signedAt: new Date(),
      mouAccepted: true,
      reviewLogs: {
        create: {
          actorName: user.fullName,
          action: "SIGNED_MOU",
          note: "ผู้ประกอบการลงนามข้อตกลง MOU สำเร็จ เปิดใช้งานสิทธิ Verified Partner",
        },
      },
    },
  });

  // If Hotel partner, ensure a Verified Partner Hotel entry exists
  if (app.orgType === "HOTEL") {
    const existingHotel = await prisma.hotel.findFirst({
      where: { partnerApplicationId: app.id },
    });
    if (!existingHotel) {
      const mueang = await prisma.district.findUnique({ where: { slug: "mueang-khon-kaen" } });
      let details: Record<string, string> = {};
      try {
        details = JSON.parse(app.dynamicDetailsJson);
      } catch {}

      if (mueang) {
        const minP = details.priceMin ? Number(details.priceMin) : null;
        const maxP = details.priceMax ? Number(details.priceMax) : null;
        const priceRangeText =
          minP && maxP
            ? `฿${minP.toLocaleString()} - ฿${maxP.toLocaleString()}`
            : minP
            ? `เริ่มต้น ฿${minP.toLocaleString()}`
            : null;
        const mapsUrl =
          details.googleMapsUrl?.startsWith("http")
            ? details.googleMapsUrl
            : details.bookingChannel?.startsWith("http")
            ? details.bookingChannel
            : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                details.hotelName || app.orgName
              )}`;

        const gmapsInfo = await extractGoogleMapsInfo(mapsUrl);
        const hotelDisplayName = details.hotelName || app.orgName;
        const resolvedImageUrl = await resolveHotelPhotoUrl({
          hotelName: hotelDisplayName,
          mapsUrl,
          lat: gmapsInfo.lat,
          lng: gmapsInfo.lng,
          explicitImageUrl: details.imageUrl,
          mapsPhotoUrl: gmapsInfo.photoUrl,
          websiteUrl: gmapsInfo.websiteUrl,
        });

        await prisma.hotel.create({
          data: {
            name: details.hotelName || app.orgName,
            partnerApplicationId: app.id,
            isVerifiedPartner: true,
            accommodationType: "โรงแรม",
            lat: gmapsInfo.lat ?? 16.433,
            lng: gmapsInfo.lng ?? 102.831,
            districtId: mueang.id,
            address: details.hotelAddress || app.address || "จังหวัดขอนแก่น",
            googleMapsUrl: mapsUrl,
            imageUrl: resolvedImageUrl,
            pricePerNight: minP || 1200,
            priceRangeText,
            totalRooms: Number(details.roomCount || 40),
            availableRooms: 15,
            availabilityUpdatedAt: new Date(),
            promoText: null,
            phone: app.coordPhone,
          },
        });
      }
    }
  }

  revalidatePath("/events/[id]", "page");
  return NextResponse.json({ application: updated });
}
