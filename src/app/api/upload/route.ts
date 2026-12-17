import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "ไม่พบไฟล์ที่อัปโหลด" }, { status: 400 });
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "ขนาดไฟล์ต้องไม่เกิน 10 MB" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const ext = path.extname(file.name) || ".pdf";
    const filename = `${crypto.randomBytes(10).toString("hex")}${ext}`;
    const mime = file.type || "application/octet-stream";

    // Prefer Supabase Storage public bucket when configured
    const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (supabaseUrl && supabaseKey && mime.startsWith("image/")) {
      try {
        const uploadRes = await fetch(
          `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/hotel-images/${filename}`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${supabaseKey}`,
              apikey: supabaseKey,
              "Content-Type": mime,
              "x-upsert": "true",
            },
            body: buffer,
          }
        );
        if (uploadRes.ok) {
          const publicUrl = `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/hotel-images/${filename}`;
          return NextResponse.json({
            fileName: file.name,
            fileSize: file.size,
            fileUrl: publicUrl,
          });
        }
      } catch {
        // Fall through to local/inline fallback
      }
    }

    try {
      const uploadDir = path.join(process.cwd(), "public", "uploads", "mou");
      await fs.mkdir(uploadDir, { recursive: true });
      await fs.writeFile(path.join(uploadDir, filename), buffer);

      return NextResponse.json({
        fileName: file.name,
        fileSize: file.size,
        fileUrl: `/uploads/mou/${filename}`,
      });
    } catch {
      // Fallback on read-only serverless filesystem (e.g. Vercel):
      // store metadata safely (or small inline data URL for images/PDFs under 1.5MB)
      const mime = file.type || "application/octet-stream";
      const fileUrl =
        buffer.length <= 1500000
          ? `data:${mime};base64,${buffer.toString("base64")}`
          : `/uploads/demo-cert.pdf`;

      return NextResponse.json({
        fileName: file.name,
        fileSize: file.size,
        fileUrl,
      });
    }
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "อัปโหลดไฟล์ไม่สำเร็จ" }, { status: 500 });
  }
}
