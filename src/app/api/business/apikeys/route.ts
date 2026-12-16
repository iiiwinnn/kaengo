import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { generateRawApiKey } from "@/lib/api-auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const activeMou = await prisma.partnerApplication.findFirst({
    where: { userId: user.id, status: "ACTIVE" },
  });
  const isSuperAdmin = user.permissions.includes("*");

  if (!activeMou && !isSuperAdmin) {
    return NextResponse.json({ keys: [], mouRequired: true });
  }

  const keys = await prisma.apiKey.findMany({
    where: { userId: user.id },
    include: { _count: { select: { usageLogs: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ keys, mouRequired: false });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const canManage =
    hasPermission(user.permissions, "apikeys:manage") ||
    hasPermission(user.permissions, "api:tier_private") ||
    hasPermission(user.permissions, "api:tier_government");

  const activeMou = await prisma.partnerApplication.findFirst({
    where: { userId: user.id, status: "ACTIVE" },
  });
  const isSuperAdmin = user.permissions.includes("*");

  if ((!activeMou && !isSuperAdmin) || !canManage) {
    return NextResponse.json(
      { error: "คุณต้องผ่านการอนุมัติและลงนาม MOU (สถานะ ACTIVE) ก่อน จึงจะสามารถสร้าง API Key ได้" },
      { status: 403 }
    );
  }

  const { name, requestedTier } = await req.json();
  const isGovAllowed = hasPermission(user.permissions, "api:tier_government");
  const tier: "PRIVATE" | "GOVERNMENT" =
    requestedTier === "GOVERNMENT" && isGovAllowed ? "GOVERNMENT" : "PRIVATE";

  const { rawKey, keyPrefix, keyHash } = generateRawApiKey(tier);

  const created = await prisma.apiKey.create({
    data: {
      name: name?.trim() || `API Key (${tier})`,
      keyPrefix,
      keyHash,
      tier,
      scopesJson: JSON.stringify(
        tier === "GOVERNMENT"
          ? ["events:read", "hotels:nearby", "analytics:density", "analytics:government", "export:csv"]
          : ["events:read", "hotels:nearby", "analytics:density"]
      ),
      rateLimitPerHour: tier === "GOVERNMENT" ? 5000 : 1000,
      userId: user.id,
    },
  });

  return NextResponse.json({ apiKey: created, rawKey });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await prisma.apiKey.updateMany({
    where: { id, userId: user.id },
    data: { isActive: false },
  });

  return NextResponse.json({ ok: true });
}
