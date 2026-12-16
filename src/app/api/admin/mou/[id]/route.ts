import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requirePermission("mou:review");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const { id } = await params;
  const application = await prisma.partnerApplication.findUnique({
    where: { id },
    include: {
      user: { select: { fullName: true, email: true, phone: true } },
      documents: true,
      reviewLogs: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!application) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ application });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  let admin;
  try {
    admin = await requirePermission("mou:review");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const { decision, checklist, adminNote, revisionReason } = body;

  let nextStatus = "PENDING_REVIEW";
  if (decision === "APPROVE") nextStatus = "APPROVED_FOR_SIGNING";
  else if (decision === "REVISION") nextStatus = "REVISION_REQUIRED";
  else if (decision === "REJECT") nextStatus = "REJECTED";

  const updated = await prisma.partnerApplication.update({
    where: { id },
    data: {
      status: nextStatus,
      checklistJson: checklist ? JSON.stringify(checklist) : undefined,
      adminNote: adminNote ?? undefined,
      revisionReason: revisionReason ?? undefined,
      reviewedById: admin.id,
      reviewLogs: {
        create: {
          actorName: admin.fullName,
          action: nextStatus,
          note: revisionReason || adminNote || `ดำเนินการ ${nextStatus}`,
        },
      },
    },
  });

  return NextResponse.json({ application: updated });
}
