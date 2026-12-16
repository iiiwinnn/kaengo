"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { CheckCircle2, Clock, AlertCircle, FileSignature, XCircle, ArrowRight } from "lucide-react";

interface Application {
  id: string;
  requestCode: string;
  status: string;
  sector: string;
  orgType: string;
  orgName: string;
  revisionReason: string | null;
  adminNote: string | null;
  submittedAt: string | null;
  createdAt: string;
}

const STATUS_BADGE: Record<string, { label: string; color: string; desc: string }> = {
  DRAFT: { label: "ฉบับร่าง", color: "bg-slate-100 text-slate-700", desc: "ยังไม่ได้ส่งให้เจ้าหน้าที่ตรวจสอบ" },
  PENDING_REVIEW: { label: "🟡 รอตรวจสอบ", color: "bg-amber-100 text-amber-900", desc: "เจ้าหน้าที่จะแจ้งผลการพิจารณาผ่านระบบและอีเมล" },
  REVISION_REQUIRED: { label: "🟠 ขอแก้ไขข้อมูล", color: "bg-orange-100 text-orange-900", desc: "กรุณาตรวจสอบข้อความจากเจ้าหน้าที่และอัปเดตข้อมูล" },
  APPROVED_FOR_SIGNING: { label: "🔵 ผ่านการตรวจสอบ (รอลงนาม MOU)", color: "bg-blue-100 text-blue-900", desc: "กดลงนาม MOU ด้านล่างเพื่อเปิดใช้งานสิทธิ Verified Partner ทันที" },
  ACTIVE: { label: "🟢 อนุมัติแล้ว (Verified Partner)", color: "bg-emerald-100 text-emerald-900", desc: "ยินดีต้อนรับเข้าสู่เครือข่าย KKisNow" },
  REJECTED: { label: "🔴 ไม่ผ่านการพิจารณา", color: "bg-rose-100 text-rose-900", desc: "โปรดตรวจสอบเหตุผลจากเจ้าหน้าที่" },
};

export default function PartnerStatusPage() {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [signingId, setSigningId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    fetch("/api/mou")
      .then((r) => (r.ok ? r.json() : { applications: [] }))
      .then((d) => setApps(d.applications || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSign = async (id: string) => {
    setSigningId(id);
    const res = await fetch(`/api/mou/${id}/sign`, { method: "POST" });
    setSigningId(null);
    if (res.ok) {
      load();
    }
  };

  const getTimelineStep = (status: string) => {
    if (status === "ACTIVE") return 4;
    if (status === "APPROVED_FOR_SIGNING") return 3;
    if (status === "PENDING_REVIEW" || status === "REVISION_REQUIRED") return 2;
    return 1;
  };

  return (
    <div className="min-h-screen bg-[#FAF7F0]">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">ติดตามสถานะคำขอ MOU</h1>
          {apps.length === 0 && !loading && (
            <Link href="/partner/register" className="text-sm font-semibold text-amber-700 hover:underline">
              + สมัครเข้าร่วม MOU
            </Link>
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl p-10 text-center text-slate-500 text-sm">กำลังโหลดข้อมูล...</div>
        ) : apps.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center space-y-3 border border-slate-200">
            <p className="text-slate-600 text-sm">ยังไม่มีคำขอเข้าร่วม MOU ในบัญชีนี้</p>
            <Link href="/partner/register" className="inline-block bg-amber-400 text-slate-900 font-bold px-5 py-2.5 rounded-xl text-sm">
              เริ่มสมัครเข้าร่วม MOU
            </Link>
          </div>
        ) : (
          apps.map((app) => {
            const info = STATUS_BADGE[app.status] || STATUS_BADGE.PENDING_REVIEW;
            const currentStep = getTimelineStep(app.status);

            return (
              <div key={app.id} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
                {/* Top Status Card */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <span className={`inline-block text-xs font-bold px-3 py-1 rounded-full ${info.color}`}>
                      {info.label}
                    </span>
                    <h2 className="text-xl font-bold text-slate-900 mt-2">{app.orgName}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">{info.desc}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">เลขที่คำขอ</p>
                    <p className="font-mono font-bold text-slate-900">{app.requestCode}</p>
                  </div>
                </div>

                {/* 4-Step Horizontal Timeline */}
                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { n: 1, label: "01 ส่งคำขอแล้ว", icon: Clock },
                    { n: 2, label: "02 เจ้าหน้าที่ตรวจสอบ", icon: AlertCircle },
                    { n: 3, label: "03 ลงนาม MOU", icon: FileSignature },
                    { n: 4, label: "04 เปิดใช้งานสมาชิก", icon: CheckCircle2 },
                  ].map((t) => {
                    const active = currentStep >= t.n;
                    return (
                      <div key={t.n} className="flex flex-col items-center gap-1.5">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center ${
                            active ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-400"
                          }`}
                        >
                          <t.icon className="w-4 h-4" />
                        </div>
                        <span className={`text-[11px] font-semibold ${active ? "text-slate-900" : "text-slate-400"}`}>
                          {t.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Admin message / Action */}
                {(app.revisionReason || app.adminNote) && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900">
                    <strong>ข้อความจากเจ้าหน้าที่:</strong> {app.revisionReason || app.adminNote}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="text-xs text-slate-500">
                    ภาคส่วน: {app.sector === "GOVERNMENT" ? "ภาครัฐ" : "ภาคเอกชน"} · ประเภท: {app.orgType}
                  </div>

                  {app.status === "APPROVED_FOR_SIGNING" && (
                    <button
                      type="button"
                      disabled={signingId === app.id}
                      onClick={() => handleSign(app.id)}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm flex items-center gap-2"
                    >
                      <FileSignature className="w-4 h-4" />
                      {signingId === app.id ? "กำลังลงนาม..." : "ดูและลงนามเอกสาร MOU"}
                    </button>
                  )}

                  {app.status === "ACTIVE" && (
                    <Link
                      href="/business"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm flex items-center gap-2"
                    >
                      เข้าสู่ Business Dashboard <ArrowRight className="w-4 h-4" />
                    </Link>
                  )}

                  {app.status === "REJECTED" && (
                    <span className="text-xs text-rose-600 flex items-center gap-1">
                      <XCircle className="w-4 h-4" /> ติดต่อเจ้าหน้าที่เพื่อขอทบทวน
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
