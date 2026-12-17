import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { generateRawApiKey, getApiKeyExpiresAt, isApiKeyExpired, API_KEY_TTL_DAYS } from "@/lib/api-auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const activeMou = await prisma.partnerApplication.findFirst({
    where: { userId: user.id, status: "ACTIVE" },
  });
  const isSuperAdmin = user.permissions.includes("*");

  const canSubmitEvents = Boolean((activeMou && activeMou.orgType === "ORGANIZER") || isSuperAdmin);

  if (!activeMou && !isSuperAdmin) {
    return NextResponse.json({ keys: [], mouRequired: true, canSubmitEvents: false });
  }

  const rawKeys = await prisma.apiKey.findMany({
    where: { userId: user.id },
    include: { _count: { select: { usageLogs: true } } },
    orderBy: { createdAt: "desc" },
  });

  const keys = rawKeys.map((k) => {
    const expiresAt = getApiKeyExpiresAt(k.createdAt);
    const isExpired = isApiKeyExpired(k.createdAt);
    const daysRemaining = Math.max(0, Math.ceil((expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000)));
    return {
      ...k,
      expiresAt: expiresAt.toISOString(),
      isExpired,
      daysRemaining,
    };
  });

  const hasActiveKey = keys.some((k) => k.isActive && !k.isExpired);

  return NextResponse.json({ keys, mouRequired: false, hasActiveKey, canSubmitEvents });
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

  // Enforce 1 active non-expired key per account (30-day TTL)
  const cutoff = new Date(Date.now() - API_KEY_TTL_DAYS * 24 * 60 * 60 * 1000);
  const existingActive = await prisma.apiKey.findFirst({
    where: {
      userId: user.id,
      isActive: true,
      createdAt: { gt: cutoff },
    },
  });
  if (existingActive) {
    return NextResponse.json(
      { error: `1 บัญชีสร้างได้เพียง 1 Key ที่ใช้งานอยู่ (อายุ ${API_KEY_TTL_DAYS} วัน) กรุณากดยกเลิก Key เดิมก่อนหรือรอให้หมดอายุ` },
      { status: 409 }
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
