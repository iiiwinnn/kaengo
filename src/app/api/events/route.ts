import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { evaluateDuplicate } from "@/lib/dedup";
import { getFallbackPoster } from "@/lib/importer";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const district = await prisma.district.findUnique({
      where: { slug: body.districtSlug || "mueang-khon-kaen" },
    });
    if (!district) {
      return NextResponse.json({ error: "ไม่พบข้อมูลอำเภอ" }, { status: 400 });
    }

    const startDate = new Date(body.startDate);
    const endDate = new Date(body.endDate || body.startDate);
    const lat = Number(body.lat || district.lat);
    const lng = Number(body.lng || district.lng);

    // Run Deduplication check against existing published events
    const existing = await prisma.event.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, title: true, startDate: true, endDate: true, venueName: true, lat: true, lng: true },
    });

    const dup = evaluateDuplicate(
      {
        title: body.title,
        startDate,
        endDate,
        venueName: body.venueName,
        lat,
        lng,
      },
      existing
    );

    if (dup) {
      const candidate = await prisma.duplicateCandidate.create({
        data: {
          incomingTitle: body.title,
          incomingDataJson: JSON.stringify({
            ...body,
            posterUrl: body.posterUrl || getFallbackPoster(body.category),
            sourceName: user.fullName,
          }),
          matchedEventId: dup.matchedEventId,
          similarityScore: dup.similarityScore,
          scoreBreakdownJson: JSON.stringify(dup.breakdown),
          status: "PENDING",
        },
      });
      return NextResponse.json({
        queuedAsDuplicate: true,
        similarityScore: dup.similarityScore,
        candidate,
      });
    }

    const slug = `${body.title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .slice(0, 40)}-${Date.now().toString(36)}`;

    const created = await prisma.event.create({
      data: {
        slug,
        title: body.title,
        description: body.description || body.title,
        category: body.category || "เทศกาล",
        startDate,
        endDate,
        timeLabel: body.timeLabel || "09.00–18.00 น.",
        isFree: Boolean(body.isFree ?? true),
        venueName: body.venueName,
        districtId: district.id,
        lat,
        lng,
        posterUrl: body.posterUrl || getFallbackPoster(body.category || "เทศกาล"),
        primarySourceName: body.sourceName || user.fullName,
        primarySourceUrl: body.sourceUrl || null,
        createdById: user.id,
      },
    });

    revalidatePath("/");
    revalidatePath("/calendar");
    return NextResponse.json({ queuedAsDuplicate: false, event: created });
  } catch (err) {
    console.error("Create event error:", err);
    return NextResponse.json({ error: "ไม่สามารถบันทึกกิจกรรมได้" }, { status: 500 });
  }
}
