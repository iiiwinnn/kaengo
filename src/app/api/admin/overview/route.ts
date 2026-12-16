import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("admin:access");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const [
    totalEvents,
    pendingDuplicates,
    pendingMou,
    revisionMou,
    signingMou,
    activeMou,
    verifiedHotels,
    totalApiCalls,
  ] = await Promise.all([
    prisma.event.count({ where: { status: "PUBLISHED" } }),
    prisma.duplicateCandidate.count({ where: { status: "PENDING" } }),
    prisma.partnerApplication.count({ where: { status: "PENDING_REVIEW" } }),
    prisma.partnerApplication.count({ where: { status: "REVISION_REQUIRED" } }),
    prisma.partnerApplication.count({ where: { status: "APPROVED_FOR_SIGNING" } }),
    prisma.partnerApplication.count({ where: { status: "ACTIVE" } }),
    prisma.hotel.count({ where: { isVerifiedPartner: true } }),
    prisma.apiUsageLog.count(),
  ]);

  return NextResponse.json({
    totalEvents,
    pendingDuplicates,
    mouCounts: { pendingMou, revisionMou, signingMou, activeMou },
    verifiedHotels,
    totalApiCalls,
  });
}
