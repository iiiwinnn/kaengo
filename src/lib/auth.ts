import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { parsePermissions, hasPermission } from "./permissions";

const SESSION_COOKIE = "kkisnow_session";

function getSecret() {
  const secret = process.env.JWT_SECRET || "kkisnow-khonkaen-event-hub-secret-2026";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(userId: string): Promise<string> {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function setSessionCookie(userId: string) {
  const token = await createSessionToken(userId);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  emailVerified: boolean;
  role: {
    id: string;
    name: string;
    slug: string;
    color: string;
  };
  permissions: string[];
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, getSecret());
    if (!payload.sub) return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { role: true },
    });
    if (!user) return null;

    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      emailVerified: user.emailVerified,
      role: {
        id: user.role.id,
        name: user.role.name,
        slug: user.role.slug,
        color: user.role.color,
      },
      permissions: parsePermissions(user.role.permissions),
    };
  } catch {
    return null;
  }
}

export async function requirePermission(permission: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  if (!hasPermission(user.permissions, permission)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}
