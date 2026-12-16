import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  }

  const applications = await prisma.partnerApplication.findMany({
    where: { userId: user.id },
    include: { documents: true, reviewLogs: { orderBy: { createdAt: "desc" } } },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ applications });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อนยื่นคำขอ MOU" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const isSubmit = body.action === "submit";
    const status = isSubmit ? "PENDING_REVIEW" : "DRAFT";

    // Enforce 1 active/pending MOU per account
    const existingApp = await prisma.partnerApplication.findFirst({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
    });

    if (
      existingApp &&
      ["PENDING_REVIEW", "APPROVED_FOR_SIGNING", "ACTIVE"].includes(existingApp.status)
    ) {
      return NextResponse.json(
        {
          error: `บัญชีนี้ได้ยื่นคำขอเข้าร่วม MOU ไปแล้ว (${existingApp.requestCode}) ไม่สามารถยื่นซ้ำได้`,
        },
        { status: 409 }
      );
    }

    const data = {
      userId: user.id,
      status,
      sector: body.sector === "GOVERNMENT" ? "GOVERNMENT" : "PRIVATE",
      orgType: body.orgType || "ORGANIZER",
      orgName: body.orgName || "ไม่ระบุชื่อองค์กร",
      brandName: body.brandName || null,
      registrationType: body.registrationType || null,
      taxId: body.taxId || null,
      address: body.address || null,
      province: body.province || "ขอนแก่น",
      district: body.district || null,
      subdistrict: body.subdistrict || null,
      postalCode: body.postalCode || null,
      coordName: body.coordName || null,
      coordPosition: body.coordPosition || null,
      coordPhone: body.coordPhone || null,
      coordEmail: body.coordEmail || null,
      dynamicDetailsJson: JSON.stringify(body.dynamicDetails || {}),
      signatoryName: body.signatoryName || null,
      signatoryPosition: body.signatoryPosition || null,
      signatoryEmail: body.signatoryEmail || null,
      signatoryStatus: body.signatoryStatus || null,
      mouAccepted: Boolean(body.mouAccepted),
      revisionReason: isSubmit ? null : existingApp?.revisionReason || null,
      submittedAt: isSubmit ? new Date() : null,
    };

    let app;
    const targetId =
      body.id ||
      (existingApp && ["DRAFT", "REVISION_REQUIRED"].includes(existingApp.status)
        ? existingApp.id
        : null);

    if (targetId) {
      app = await prisma.partnerApplication.update({
        where: { id: targetId },
        data: {
          ...data,
          reviewLogs: {
            create: {
              actorName: user.fullName,
              action: isSubmit ? "RESUBMITTED" : "UPDATED_DRAFT",
              note: isSubmit ? "อัปเดตและส่งคำขอ MOU ให้เจ้าหน้าที่ตรวจสอบ" : "บันทึกร่างคำขอ MOU",
            },
          },
        },
      });
    } else {
      const count = await prisma.partnerApplication.count();
      const requestCode = `MOU-${String(count + 1).padStart(3, "0")}`;

      app = await prisma.partnerApplication.create({
        data: {
          ...data,
          requestCode,
          documents: {
            create: (body.documents || []).map(
              (d: { docType: string; fileName: string; fileSize: number; fileUrl: string }) => ({
                docType: d.docType,
                fileName: d.fileName,
                fileSize: d.fileSize || 0,
                fileUrl: d.fileUrl,
              })
            ),
          },
          reviewLogs: {
            create: {
              actorName: user.fullName,
              action: isSubmit ? "SUBMITTED" : "SAVED_DRAFT",
              note: isSubmit ? "ส่งคำขอเข้าร่วม MOU ให้เจ้าหน้าที่ตรวจสอบ" : "บันทึกร่างคำขอ MOU",
            },
          },
        },
      });
    }

    return NextResponse.json({ application: app });
  } catch (err) {
    console.error("MOU submit error:", err);
    return NextResponse.json({ error: "ไม่สามารถบันทึกคำขอ MOU ได้" }, { status: 500 });
  }
}
