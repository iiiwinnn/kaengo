"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { DokKhoonLogo } from "@/components/DokKhoonLogo";
import { KeyRound, Mail, ArrowRight, Sparkles } from "lucide-react";

const DEMO_ACCOUNTS = [
  { label: "Super Admin (จัดการยศ/สิทธิ์/หลังบ้าน)", email: "admin@kkisnow.th", badge: "bg-slate-900 text-white" },
  { label: "เจ้าหน้าที่ตรวจสอบ MOU", email: "mou-officer@kkisnow.th", badge: "bg-blue-600 text-white" },
  { label: "ผู้จัดงานเอกชน (MOU + Open API Private)", email: "organizer@kkisnow.th", badge: "bg-amber-600 text-white" },
  { label: "หน่วยงานภาครัฐ (MOU + Open API Gov)", email: "gov@khonkaen.go.th", badge: "bg-teal-600 text-white" },
  { label: "โรงแรมพาร์ทเนอร์ (Partner Hotel)", email: "hotel@kkisnow.th", badge: "bg-emerald-600 text-white" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "เข้าสู่ระบบไม่สำเร็จ");
        setLoading(false);
        return;
      }
      const slug = data.user?.role?.slug;
      if (slug === "super-admin" || slug === "mou-officer") {
        router.push("/admin");
      } else {
        router.push("/business");
      }
      router.refresh();
    } catch {
      setError("เกิดข้อผิดพลาดในการเชื่อมต่อ");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F0]">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-12 grid md:grid-cols-2 gap-8 items-start">
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
          <div className="flex items-center gap-3 mb-6">
            <DokKhoonLogo className="w-10 h-10" />
            <div>
              <h1 className="text-2xl font-bold text-slate-900">เข้าสู่ระบบ KKisNow</h1>
              <p className="text-sm text-slate-500">สำหรับผู้ประกอบการ พาร์ทเนอร์ และเจ้าหน้าที่</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">อีเมล</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">รหัสผ่าน</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-amber-400 hover:bg-amber-500 text-slate-900 font-semibold py-3 rounded-xl transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            ยังไม่มีบัญชีพาร์ทเนอร์?{" "}
            <Link href="/partner/register" className="font-semibold text-amber-600 hover:underline">
              ลงทะเบียนขอเข้าร่วม MOU
            </Link>
          </p>
        </div>

        {/* Quick Demo Switcher */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
          <div className="flex items-center gap-2 text-amber-600 font-semibold text-sm mb-2">
            <Sparkles className="w-4 h-4" />
            บัญชีทดสอบระบบ (Demo Accounts)
          </div>
          <p className="text-xs text-slate-500 mb-4">
            คลิกเลือกบัญชีด้านล่างเพื่อเติมอีเมลและรหัสผ่าน (<code className="bg-slate-100 px-1.5 py-0.5 rounded">kkisnow123</code>) อัตโนมัติ
          </p>
          <div className="space-y-2.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword("kkisnow123");
                }}
                className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50/40 transition flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-800">{acc.label}</p>
                  <p className="text-xs text-slate-500">{acc.email}</p>
                </div>
                <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full shrink-0 ${acc.badge}`}>
                  เลือกใช้
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
