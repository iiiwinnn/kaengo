import type { Metadata } from "next";
import { Noto_Sans_Thai, Prompt } from "next/font/google";
import "./globals.css";

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-noto",
});

const prompt = Prompt({
  subsets: ["thai", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-prompt",
});

export const metadata: Metadata = {
  title: "KKisNow | ขอนแก่น อีเวนต์ — ศูนย์กลางข้อมูลกิจกรรมและที่พักจังหวัดขอนแก่น",
  description:
    "รวมข้อมูลกิจกรรมทั้งจังหวัดขอนแก่น แผนที่แยกอำเภอ ที่พัก Partner Hotel ใกล้งาน ระบบ MOU และ Open API สำหรับภาคเอกชนและภาครัฐ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`${notoSansThai.variable} ${prompt.variable}`}>
      <body className="min-h-screen bg-white text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
