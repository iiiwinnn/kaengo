import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

export async function GET() {
  try {
    await requirePermission("mou:review");
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }

  const applications = await prisma.partnerApplication.findMany({
    include: { user: { select: { fullName: true, email: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ applications });
}
