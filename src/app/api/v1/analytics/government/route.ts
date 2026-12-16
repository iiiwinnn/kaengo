import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateOpenApi, logApiUsage } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  const { ctx, error } = await authenticateOpenApi(req);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }

  if (ctx.tier !== "GOVERNMENT") {
    await logApiUsage(ctx.apiKeyId, "/api/v1/analytics/government", "GET", 403);
    return NextResponse.json(
      {
        error: "Endpoint นี้สงวนสิทธิ์เฉพาะหน่วยงานภาครัฐ (GOVERNMENT Tier API Key)",
        currentTier: ctx.tier,
      },
      { status: 403 }
    );
  }

  const [districts, events, hotels, applications, occupancyRows] = await Promise.all([
    prisma.district.findMany({ include: { _count: { select: { events: true, hotels: true } } } }),
    prisma.event.findMany({ where: { status: "PUBLISHED" }, include: { district: true } }),
    prisma.hotel.findMany(),
    prisma.partnerApplication.findMany({ where: { status: "ACTIVE" } }),
    prisma.hotelMonthlyOccupancy.findMany({
      where: { year: 2026 },
      include: { hotel: { select: { id: true, name: true } } },
      orderBy: [{ hotelId: "asc" }, { month: "asc" }],
    }),
  ]);

  const unservedDistricts = districts
    .filter((d) => d._count.events === 0)
    .map((d) => ({ slug: d.slug, nameTh: d.nameTh }));

  const format = req.nextUrl.searchParams.get("format");
  await logApiUsage(ctx.apiKeyId, "/api/v1/analytics/government", "GET", 200);

  if (format === "csv") {
    const header = "District,PublishedEvents,HotelsCount\n";
    const rows = districts
      .map((d) => `"${d.nameTh}",${d._count.events},${d._count.hotels}`)
      .join("\n");
    return new NextResponse("\uFEFF" + header + rows, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="khonkaen-provincial-report.csv"',
      },
    });
  }

  return NextResponse.json({
    tier: "GOVERNMENT",
    provincialSummary: {
      totalPublishedEvents: events.length,
      totalDistrictsCovered: districts.length - unservedDistricts.length,
      totalDistricts: districts.length,
      unservedDistricts,
      totalHotels: hotels.length,
      verifiedPartnerHotels: hotels.filter((h) => h.isVerifiedPartner).length,
      activeMouPartners: {
        private: applications.filter((a) => a.sector === "PRIVATE").length,
        government: applications.filter((a) => a.sector === "GOVERNMENT").length,
      },
    },
    districtBreakdown: districts.map((d) => ({
      nameTh: d.nameTh,
      slug: d.slug,
      eventsCount: d._count.events,
      hotelsCount: d._count.hotels,
    })),
    monthlyGuestByHotel: Object.values(
      occupancyRows.reduce((acc, row) => {
        if (!acc[row.hotelId]) {
          acc[row.hotelId] = { hotelId: row.hotelId, hotelName: row.hotel.name, year: row.year, months: {} as Record<number, number>, totalGuests: 0 };
        }
        acc[row.hotelId].months[row.month] = row.guestCount;
        acc[row.hotelId].totalGuests += row.guestCount;
        return acc;
      }, {} as Record<string, { hotelId: string; hotelName: string; year: number; months: Record<number, number>; totalGuests: number }>)
    ),
  });
}
