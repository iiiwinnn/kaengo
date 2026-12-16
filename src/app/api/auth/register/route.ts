import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { fullName, email, phone, password } = await req.json();
    if (!fullName || !email || !password) {
      return NextResponse.json({ error: "กรุณากรอกข้อมูลให้ครบถ้วน" }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json({ error: "อีเมลนี้ถูกใช้งานแล้ว" }, { status: 409 });
    }

    const memberRole = await prisma.role.findUnique({ where: { slug: "member" } });
    if (!memberRole) {
      return NextResponse.json({ error: "ไม่พบข้อมูลสิทธิ์เริ่มต้น" }, { status: 500 });
    }

    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const user = await prisma.user.create({
      data: {
        fullName: fullName.trim(),
        email: normalizedEmail,
        phone: phone?.trim() || null,
        passwordHash: await hashPassword(password),
        emailVerified: false,
        otpCode,
        roleId: memberRole.id,
      },
    });

    await setSessionCookie(user.id);

    return NextResponse.json({
      user: { id: user.id, fullName: user.fullName, email: user.email },
      demoOtp: otpCode, // Returned for smooth demo verification
    });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "ไม่สามารถสร้างบัญชีได้" }, { status: 500 });
  }
}
