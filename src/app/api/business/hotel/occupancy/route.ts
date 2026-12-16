import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const hotelId = req.nextUrl.searchParams.get("hotelId");
  const year = Number(req.nextUrl.searchParams.get("year") || 2026);
  if (!hotelId) return NextResponse.json({ error: "Missing hotelId" }, { status: 400 });

  const rows = await prisma.hotelMonthlyOccupancy.findMany({
    where: { hotelId, year },
    orderBy: { month: "asc" },
  });

  return NextResponse.json({ year, hotelId, rows });
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { hotelId, year, months } = await req.json();
  if (!hotelId || !year || !Array.isArray(months)) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  for (const item of months) {
    const m = Number(item.month);
    const guestCount = Math.max(0, Number(item.guestCount) || 0);
    if (m >= 1 && m <= 12) {
      await prisma.hotelMonthlyOccupancy.upsert({
        where: { hotelId_year_month: { hotelId, year: Number(year), month: m } },
        update: { guestCount },
        create: { hotelId, year: Number(year), month: m, guestCount },
      });
    }
  }

  return NextResponse.json({ ok: true });
}
