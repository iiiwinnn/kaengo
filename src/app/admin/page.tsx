"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { Calendar, CopyCheck, FileCheck2, BedDouble, Activity } from "lucide-react";

interface OverviewData {
  totalEvents: number;
  pendingDuplicates: number;
  mouCounts: { pendingMou: number; revisionMou: number; signingMou: number; activeMou: number };
  verifiedHotels: number;
  totalApiCalls: number;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/overview")
      .then(async (r) => {
        if (!r.ok) {
          throw new Error("คุณไม่มีสิทธิ์เข้าใช้งานระบบหลังบ้าน (กรุณาเข้าสู่ระบบด้วยบัญชี Admin)");
        }
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <AdminShell>
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">ภาพรวมระบบ KKisNow</h1>
          <p className="text-sm text-slate-500">ศูนย์ควบคุมข้อมูลกิจกรรม MOU โรงแรม และสิทธิ์ผู้ใช้งาน</p>
        </div>

        {error ? (
          <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm space-y-3">
            <p>{error}</p>
            <Link href="/login" className="inline-block bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold">
              เข้าสู่ระบบ Admin
            </Link>
          </div>
        ) : !data ? (
          <div className="py-12 text-center text-slate-500 text-sm">กำลังโหลดข้อมูล...</div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Link href="/admin/events" className="p-5 rounded-2xl border border-slate-200 hover:border-amber-400 transition space-y-2">
              <Calendar className="w-6 h-6 text-amber-500" />
              <p className="text-xs text-slate-500 font-medium">กิจกรรมที่เผยแพร่แล้ว</p>
              <p className="text-3xl font-bold text-slate-900">{data.totalEvents}</p>
            </Link>

            <Link href="/admin/events" className="p-5 rounded-2xl border border-amber-200 bg-amber-50/50 hover:border-amber-400 transition space-y-2">
              <CopyCheck className="w-6 h-6 text-amber-600" />
              <p className="text-xs text-amber-800 font-semibold">คิวตรวจข้อมูลซ้ำซ้อน (รอตรวจ)</p>
              <p className="text-3xl font-bold text-amber-900">{data.pendingDuplicates}</p>
            </Link>

            <Link href="/admin/mou" className="p-5 rounded-2xl border border-blue-200 bg-blue-50/50 hover:border-blue-400 transition space-y-2">
              <FileCheck2 className="w-6 h-6 text-blue-600" />
              <p className="text-xs text-blue-800 font-semibold">คำขอ MOU รอตรวจสอบ</p>
              <p className="text-3xl font-bold text-blue-900">{data.mouCounts.pendingMou}</p>
            </Link>

            <Link href="/admin/hotels" className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/50 hover:border-emerald-400 transition space-y-2">
              <BedDouble className="w-6 h-6 text-emerald-600" />
              <p className="text-xs text-emerald-800 font-semibold">Verified Partner Hotels</p>
              <p className="text-3xl font-bold text-emerald-900">{data.verifiedHotels}</p>
            </Link>

            <div className="p-5 rounded-2xl border border-slate-200 space-y-2">
              <Activity className="w-6 h-6 text-slate-700" />
              <p className="text-xs text-slate-500 font-medium">การเรียกใช้ Open API ทั้งหมด</p>
              <p className="text-3xl font-bold text-slate-900">{data.totalApiCalls}</p>
            </div>

            <Link href="/admin/roles" className="p-5 rounded-2xl border border-slate-200 bg-slate-900 text-white hover:bg-slate-800 transition space-y-2">
              <p className="text-xs text-amber-400 font-bold">Dynamic RBAC</p>
              <p className="text-lg font-bold">เพิ่มยศ & แก้สิทธิ์ →</p>
              <p className="text-xs text-slate-300">จัดการสิทธิ์รายโมดูลและ API Tier</p>
            </Link>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
