import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { getFallbackPoster } from "@/lib/importer";

export async function GET() {
  try {
    await requirePermission("duplicates:resolve");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const candidates = await prisma.duplicateCandidate.findMany({
    where: { status: "PENDING" },
    include: { matchedEvent: { include: { district: true, sources: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ candidates });
}

export async function POST(req: NextRequest) {
  let admin;
  try {
    admin = await requirePermission("duplicates:resolve");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const { candidateId, action, useIncomingPoster } = await req.json();
  const candidate = await prisma.duplicateCandidate.findUnique({
    where: { id: candidateId },
    include: { matchedEvent: true },
  });
  if (!candidate) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const incoming = JSON.parse(candidate.incomingDataJson);

  if (action === "MERGE") {
    await prisma.eventSource.create({
      data: {
        eventId: candidate.matchedEventId,
        sourceName: incoming.sourceName || "External Source",
        sourceUrl: incoming.sourceUrl || null,
        rawPayloadJson: candidate.incomingDataJson,
      },
    });
    if (useIncomingPoster && incoming.posterUrl) {
      await prisma.event.update({
        where: { id: candidate.matchedEventId },
        data: { posterUrl: incoming.posterUrl },
      });
    }
    await prisma.duplicateCandidate.update({
      where: { id: candidate.id },
      data: { status: "MERGED", resolvedById: admin.id, resolvedAt: new Date() },
    });
  } else if (action === "KEEP_SEPARATE") {
    const district = await prisma.district.findUnique({
      where: { slug: incoming.districtSlug || "mueang-khon-kaen" },
    });
    if (district) {
      await prisma.event.create({
        data: {
          slug: `${incoming.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40)}-${Date.now().toString(36)}`,
          title: incoming.title,
          description: incoming.description || incoming.title,
          category: incoming.category || "เทศกาล",
          startDate: new Date(incoming.startDate || "2026-12-25"),
          endDate: new Date(incoming.endDate || incoming.startDate || "2026-12-25"),
          timeLabel: incoming.timeLabel || "09.00–18.00 น.",
          isFree: incoming.isFree ?? true,
          venueName: incoming.venueName || "จังหวัดขอนแก่น",
          districtId: district.id,
          lat: district.lat,
          lng: district.lng,
          posterUrl: incoming.posterUrl || getFallbackPoster(incoming.category || "เทศกาล"),
          primarySourceName: incoming.sourceName || "KKisNow",
          primarySourceUrl: incoming.sourceUrl || null,
          createdById: admin.id,
        },
      });
    }
    await prisma.duplicateCandidate.update({
      where: { id: candidate.id },
      data: { status: "KEPT_SEPARATE", resolvedById: admin.id, resolvedAt: new Date() },
    });
  } else {
    await prisma.duplicateCandidate.update({
      where: { id: candidate.id },
      data: { status: "REJECTED", resolvedById: admin.id, resolvedAt: new Date() },
    });
  }

  revalidatePath("/");
  revalidatePath("/calendar");
  return NextResponse.json({ ok: true });
}
