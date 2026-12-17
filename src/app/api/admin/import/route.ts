import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { scrapeEventsFromUrl, cacheRemoteImageLocally, getFallbackPoster } from "@/lib/importer";
import { evaluateDuplicate } from "@/lib/dedup";

export async function POST(req: NextRequest) {
  let admin;
  try {
    admin = await requirePermission("events:import");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  try {
    const body = await req.json();
    const itemsToProcess = [];

    if (body.mode === "url" && (body.url || body.loadMoreApiUrl)) {
      const targetUrl = body.url || body.loadMoreApiUrl;
      const metas = await scrapeEventsFromUrl(targetUrl, {
        maxPages: typeof body.maxPages === "number" ? body.maxPages : Number(body.maxPages) || 5,
        loadMoreApiUrl: typeof body.loadMoreApiUrl === "string" ? body.loadMoreApiUrl : undefined,
      });
      itemsToProcess.push(...metas);
    } else if (body.mode === "bulk" && Array.isArray(body.items)) {
      for (const item of body.items) {
        const posterUrl = item.posterUrl?.startsWith("http")
          ? await cacheRemoteImageLocally(item.posterUrl, item.category || "")
          : item.posterUrl || "";
        itemsToProcess.push({
          title: item.title,
          description: item.description || item.title,
          category: item.category || "เทศกาล",
          startDate: item.startDate || "2026-12-25",
          endDate: item.endDate || item.startDate || "2026-12-25",
          timeLabel: item.timeLabel || "09.00–18.00 น.",
          venueName: item.venueName || "จังหวัดขอนแก่น",
          districtSlug: item.districtSlug || "mueang-khon-kaen",
          posterUrl,
          sourceName: item.sourceName || "Imported Dataset",
          sourceUrl: item.sourceUrl || null,
          isFree: item.isFree ?? true,
        });
      }
    } else {
      return NextResponse.json({ error: "รูปแบบการนำเข้าไม่ถูกต้อง" }, { status: 400 });
    }

    const existingEvents = await prisma.event.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, title: true, startDate: true, endDate: true, venueName: true, lat: true, lng: true },
    });

    const results = {
      published: 0,
      autoMerged: 0,
      duplicatesFound: 0,
      items: [] as Array<Record<string, unknown>>,
    };

    for (const item of itemsToProcess) {
      const district = await prisma.district.findUnique({
        where: { slug: item.districtSlug || "mueang-khon-kaen" },
      });
      if (!district) continue;

      const startDate = new Date(item.startDate);
      const endDate = new Date(item.endDate || item.startDate);

      const dup = evaluateDuplicate(
        {
          title: item.title,
          startDate,
          endDate,
          venueName: item.venueName,
          lat: district.lat,
          lng: district.lng,
        },
        existingEvents
      );

      if (dup && dup.decision === "AUTO_MERGE") {
        // High confidence duplicate: auto-merge attribution without bothering admin
        const existingSource = item.sourceUrl
          ? await prisma.eventSource.findFirst({
              where: { eventId: dup.matchedEventId, sourceUrl: item.sourceUrl },
            })
          : null;
        if (!existingSource) {
          await prisma.eventSource.create({
            data: {
              eventId: dup.matchedEventId,
              sourceName: item.sourceName,
              sourceUrl: item.sourceUrl,
              rawPayloadJson: JSON.stringify(item),
            },
          });
        }
        results.autoMerged += 1;
        results.items.push({
          status: "AUTO_MERGED",
          title: item.title,
          matchedEventId: dup.matchedEventId,
          score: dup.similarityScore,
          reason: dup.reason,
        });
      } else if (dup) {
        // Uncertain (60%-84%): queue for admin review
        const candidate = await prisma.duplicateCandidate.create({
          data: {
            incomingTitle: item.title,
            incomingDataJson: JSON.stringify(item),
            matchedEventId: dup.matchedEventId,
            similarityScore: dup.similarityScore,
            scoreBreakdownJson: JSON.stringify({ ...dup.breakdown, reason: dup.reason }),
            status: "PENDING",
          },
        });
        results.duplicatesFound += 1;
        results.items.push({
          status: "DUPLICATE_QUEUED",
          title: item.title,
          score: dup.similarityScore,
          reason: dup.reason,
          candidateId: candidate.id,
        });
      } else {
        const slug = `${item.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40)}-${Date.now().toString(36)}`;
        const created = await prisma.event.create({
          data: {
            slug,
            title: item.title,
            description: item.description,
            category: item.category,
            startDate,
            endDate,
            timeLabel: item.timeLabel,
            isFree: item.isFree,
            venueName: item.venueName,
            districtId: district.id,
            lat: district.lat,
            lng: district.lng,
            posterUrl: item.posterUrl,
            primarySourceName: item.sourceName,
            primarySourceUrl: item.sourceUrl,
            createdById: admin.id,
            sources: {
              create: {
                sourceName: item.sourceName,
                sourceUrl: item.sourceUrl,
                rawPayloadJson: JSON.stringify(item),
              },
            },
          },
        });
        results.published += 1;
        results.items.push({ status: "PUBLISHED", title: created.title, id: created.id, posterUrl: created.posterUrl });
        existingEvents.push({
          id: created.id,
          title: created.title,
          startDate,
          endDate,
          venueName: item.venueName,
          lat: district.lat,
          lng: district.lng,
        });
      }
    }

    revalidatePath("/");
    revalidatePath("/calendar");
    return NextResponse.json(results);
  } catch (err) {
    console.error("Import error:", err);
    return NextResponse.json({ error: (err as Error).message || "นำเข้าข้อมูลไม่สำเร็จ" }, { status: 500 });
  }
}
