import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateOpenApi, logApiUsage } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  const { ctx, error } = await authenticateOpenApi(req);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }

  const districts = await prisma.district.findMany({
    include: {
      _count: {
        select: {
          events: { where: { status: "PUBLISHED" } },
          hotels: true,
        },
      },
    },
    orderBy: { nameTh: "asc" },
  });

  await logApiUsage(ctx.apiKeyId, "/api/v1/districts", "GET", 200);

  return NextResponse.json({
    tier: ctx.tier,
    data: districts.map((d) => ({
      slug: d.slug,
      nameTh: d.nameTh,
      nameEn: d.nameEn,
      lat: d.lat,
      lng: d.lng,
      publishedEvents: d._count.events,
      hotelsCount: d._count.hotels,
    })),
  });
}
