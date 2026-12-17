import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateOpenApi, logApiUsage } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  const { ctx, error } = await authenticateOpenApi(req);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }

  if (ctx.tier === "PUBLIC") {
    await logApiUsage(null, "/api/v1/analytics/density", "GET", 403);
    return NextResponse.json(
      {
        error: "Endpoint นี้สงวนสิทธิ์เฉพาะพาร์ทเนอร์ MOU (Private หรือ Government API Key)",
        upgradeHint: "สมัครเข้าร่วม MOU ที่ /partner/register เพื่อรับ API Key",
      },
      { status: 403 }
    );
  }

  const sp = req.nextUrl.searchParams;
  const checkDate = sp.get("date"); // optional YYYY-MM-DD conflict check
  const checkDistrict = sp.get("district");

  const [events, occupancyRows] = await Promise.all([
    prisma.event.findMany({
      where: { status: "PUBLISHED" },
      include: { district: true },
    }),
    prisma.hotelMonthlyOccupancy.findMany({
      where: { year: 2026 },
    }),
  ]);

  const THAI_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  const toCrowdSize = (count: number) => {
    if (count < 1000) return { crowdSize: "SMALL", crowdSizeLabel: "ขนาดเล็ก" };
    if (count <= 5000) return { crowdSize: "MEDIUM", crowdSizeLabel: "ขนาดกลาง" };
    return { crowdSize: "LARGE", crowdSizeLabel: "ขนาดใหญ่" };
  };

  const monthlyGuestOverview = THAI_MONTHS.map((label, idx) => {
    const m = idx + 1;
    const totalGuests = occupancyRows
      .filter((r) => r.month === m)
      .reduce((sum, r) => sum + r.guestCount, 0);
    const band = toCrowdSize(totalGuests);
    return ctx.tier === "GOVERNMENT"
      ? { month: m, label, ...band, totalGuests }
      : { month: m, label, ...band };
  });

  // Group by district
  const byDistrict: Record<string, { district: string; slug: string; count: number }> = {};
  const byCategory: Record<string, number> = {};

  for (const ev of events) {
    const slug = ev.district.slug;
    if (!byDistrict[slug]) {
      byDistrict[slug] = { district: ev.district.nameTh, slug, count: 0 };
    }
    byDistrict[slug].count += 1;
    byCategory[ev.category] = (byCategory[ev.category] || 0) + 1;
  }

  let conflicts: Array<{ id: string; title: string; venueName: string; district: string; category: string }> = [];
  if (checkDate) {
    const target = new Date(checkDate).getTime();
    conflicts = events
      .filter((ev) => {
        const s = new Date(ev.startDate.toISOString().slice(0, 10)).getTime();
        const e = new Date(ev.endDate.toISOString().slice(0, 10)).getTime();
        const dateMatch = target >= s && target <= e;
        const distMatch = !checkDistrict || ev.district.slug === checkDistrict;
        return dateMatch && distMatch;
      })
      .map((ev) => ({
        id: ev.id,
        title: ev.title,
        venueName: ev.venueName,
        district: ev.district.nameTh,
        category: ev.category,
      }));
  }

  await logApiUsage(ctx.apiKeyId, "/api/v1/analytics/density", "GET", 200);

  return NextResponse.json({
    tier: ctx.tier,
    totalEvents: events.length,
    byDistrict: Object.values(byDistrict),
    byCategory,
    monthlyGuestOverview,
    ...(checkDate
      ? {
          conflictCheck: {
            date: checkDate,
            district: checkDistrict || "all",
            overlappingCount: conflicts.length,
            congestionLevel:
              conflicts.length === 0
                ? "NONE"
                : conflicts.length <= 2
                ? "MEDIUM"
                : "HIGH",
            recommendation:
              conflicts.length === 0
                ? "ช่วงเวลาเหมาะสม ไม่มีงานใหญ่ชนกัน"
                : conflicts.length <= 2
                ? "มีกิจกรรมร่วมวันเล็กน้อย ควรประสานงานประชาสัมพันธ์ร่วมกัน"
                : "ความหนาแน่นสูง แนะนำพิจารณาขยับวันหรือเลือกอำเภอรอง",
            // PRIVATE tier only receives anonymized district/category breakdown (never event names)
            ...(ctx.tier === "GOVERNMENT"
              ? { overlappingEvents: conflicts }
              : {
                  overlappingSummary: conflicts.map((c) => ({
                    district: c.district,
                    category: c.category || "ทั่วไป",
                  })),
                }),
          },
        }
      : {}),
  });
}
