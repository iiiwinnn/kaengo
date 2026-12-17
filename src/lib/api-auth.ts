import crypto from "crypto";
import { NextRequest } from "next/server";
import { prisma } from "./prisma";

export type ApiTier = "PUBLIC" | "PRIVATE" | "GOVERNMENT";

export const API_KEY_TTL_DAYS = 30;
const API_KEY_TTL_MS = API_KEY_TTL_DAYS * 24 * 60 * 60 * 1000;

export function getApiKeyExpiresAt(createdAt: Date): Date {
  return new Date(createdAt.getTime() + API_KEY_TTL_MS);
}

export function isApiKeyExpired(createdAt: Date): boolean {
  return Date.now() >= getApiKeyExpiresAt(createdAt).getTime();
}

export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}

export function generateRawApiKey(tier: "PRIVATE" | "GOVERNMENT"): {
  rawKey: string;
  keyPrefix: string;
  keyHash: string;
} {
  const prefixTag = tier === "GOVERNMENT" ? "kk_gov_" : "kk_prv_";
  const randomPart = crypto.randomBytes(20).toString("hex");
  const rawKey = `${prefixTag}${randomPart}`;
  const keyPrefix = rawKey.slice(0, 14) + "...";
  const keyHash = hashApiKey(rawKey);
  return { rawKey, keyPrefix, keyHash };
}

export interface ApiAuthContext {
  tier: ApiTier;
  apiKeyId: string | null;
  ownerName: string | null;
}

export async function authenticateOpenApi(req: NextRequest): Promise<{
  ctx: ApiAuthContext;
  error?: { status: number; message: string };
}> {
  const rawKey =
    req.headers.get("x-api-key") ||
    req.nextUrl.searchParams.get("api_key") ||
    "";

  if (!rawKey) {
    return {
      ctx: { tier: "PUBLIC", apiKeyId: null, ownerName: null },
    };
  }

  const keyHash = hashApiKey(rawKey.trim());
  const keyRecord = await prisma.apiKey.findUnique({
    where: { keyHash },
    include: {
      user: {
        select: {
          fullName: true,
          role: { select: { slug: true } },
          applications: { where: { status: "ACTIVE" }, select: { id: true } },
        },
      },
    },
  });

  if (!keyRecord || !keyRecord.isActive) {
    return {
      ctx: { tier: "PUBLIC", apiKeyId: null, ownerName: null },
      error: { status: 401, message: "Invalid or revoked API Key" },
    };
  }

  if (isApiKeyExpired(keyRecord.createdAt)) {
    return {
      ctx: { tier: "PUBLIC", apiKeyId: null, ownerName: null },
      error: { status: 401, message: `API Key หมดอายุแล้ว (ครบกำหนด ${API_KEY_TTL_DAYS} วัน) กรุณาสร้าง Key ใหม่` },
    };
  }

  const isSuperAdmin = keyRecord.user.role.slug === "super-admin";
  if (!isSuperAdmin && keyRecord.user.applications.length === 0) {
    return {
      ctx: { tier: "PUBLIC", apiKeyId: null, ownerName: null },
      error: { status: 403, message: "API Key ถูกระงับ: บัญชีผู้ถือ Key ยังไม่มีสถานะ MOU ACTIVE" },
    };
  }

  await prisma.apiKey.update({
    where: { id: keyRecord.id },
    data: { lastUsedAt: new Date() },
  });

  return {
    ctx: {
      tier: (keyRecord.tier === "GOVERNMENT" ? "GOVERNMENT" : "PRIVATE") as ApiTier,
      apiKeyId: keyRecord.id,
      ownerName: keyRecord.user.fullName,
    },
  };
}

export async function logApiUsage(
  apiKeyId: string | null,
  endpoint: string,
  method: string,
  statusCode: number
) {
  try {
    await prisma.apiUsageLog.create({
      data: { apiKeyId, endpoint, method, statusCode },
    });
  } catch {
    // non-fatal logging
  }
}
