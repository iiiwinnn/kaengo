"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { Search } from "lucide-react";

interface MouRow {
  id: string;
  requestCode: string;
  orgName: string;
  orgType: string;
  sector: string;
  status: string;
  createdAt: string;
}

const STATUS_LABEL: Record<string, string> = {
  PENDING_REVIEW: "🟡 รอตรวจสอบ",
  REVISION_REQUIRED: "🟠 รอแก้ไข",
  APPROVED_FOR_SIGNING: "🔵 รอลงนาม",
  ACTIVE: "🟢 อนุมัติแล้ว",
  REJECTED: "🔴 ไม่ผ่าน",
  DRAFT: "ฉบับร่าง",
};

export default function AdminMouListPage() {
  const [apps, setApps] = useState<MouRow[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    fetch("/api/admin/mou")
      .then((r) => (r.ok ? r.json() : { applications: [] }))
      .then((d) => setApps(d.applications || []));
  }, []);

  const filtered = apps.filter((a) => {
    if (statusFilter && a.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return a.orgName.toLowerCase().includes(q) || a.requestCode.toLowerCase().includes(q);
    }
    return true;
  });

  const counts = {
    pending: apps.filter((a) => a.status === "PENDING_REVIEW").length,
    revision: apps.filter((a) => a.status === "REVISION_REQUIRED").length,
    signing: apps.filter((a) => a.status === "APPROVED_FOR_SIGNING").length,
    active: apps.filter((a) => a.status === "ACTIVE").length,
  };

  return (
    <AdminShell>
      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">คำขอใหม่</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{counts.pending}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">รอแก้ไขข้อมูล</p>
          <p className="text-2xl font-bold text-orange-600 mt-1">{counts.revision}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">รอลงนาม</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{counts.signing}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500">สมาชิกที่อนุมัติแล้ว</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{counts.active}</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-slate-900">จัดการคำขอเข้าร่วม MOU</h1>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาชื่อองค์กร / เลขคำขอ"
                className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            >
              <option value="">ทุกสถานะ</option>
              <option value="PENDING_REVIEW">รอตรวจสอบ</option>
              <option value="REVISION_REQUIRED">รอแก้ไข</option>
              <option value="APPROVED_FOR_SIGNING">รอลงนาม</option>
              <option value="ACTIVE">อนุมัติแล้ว</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-3 px-2">เลขคำขอ</th>
                <th className="py-3 px-2">ชื่อองค์กร</th>
                <th className="py-3 px-2">ประเภท / ภาคส่วน</th>
                <th className="py-3 px-2">สถานะ</th>
                <th className="py-3 px-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="py-3 px-2 font-mono font-bold text-xs">{a.requestCode}</td>
                  <td className="py-3 px-2 font-semibold text-slate-900">{a.orgName}</td>
                  <td className="py-3 px-2 text-xs text-slate-600">
                    {a.orgType} ({a.sector})
                  </td>
                  <td className="py-3 px-2 text-xs font-semibold">{STATUS_LABEL[a.status] || a.status}</td>
                  <td className="py-3 px-2 text-right">
                    <Link
                      href={`/admin/mou/${a.id}`}
                      className="inline-block bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg"
                    >
                      {a.status === "PENDING_REVIEW" ? "ตรวจสอบ" : "ดูรายละเอียด"}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
