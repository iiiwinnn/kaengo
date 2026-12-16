"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { CalendarSearch, AlertTriangle, CheckCircle2, Download } from "lucide-react";

interface DistrictStat {
  slug: string;
  nameTh: string;
  publishedEvents: number;
  hotelsCount: number;
}

export default function PlannerPage() {
  const [districts, setDistricts] = useState<DistrictStat[]>([]);
  const [monthlyGuests, setMonthlyGuests] = useState<Array<{ label: string; totalGuests: number }>>([]);
  const [checkDate, setCheckDate] = useState("2026-12-24");
  const [checkDistrict, setCheckDistrict] = useState("mueang-khon-kaen");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [conflictResult, setConflictResult] = useState<{
    overlappingCount: number;
    recommendation: string;
    overlappingEvents: Array<{ id: string; title: string; venueName: string; district: string }>;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    fetch("/api/v1/districts")
      .then((r) => r.json())
      .then((d) => setDistricts(d.data || []))
      .catch(() => {});
  }, []);

  const runConflictCheck = async () => {
    setErrorMsg("");
    setConflictResult(null);
    if (!apiKeyInput.trim()) {
      setErrorMsg("กรุณากรอก API Key ที่ได้รับจากการทำ MOU ก่อนใช้งาน");
      return;
    }
    const res = await fetch(
      `/api/v1/analytics/density?date=${encodeURIComponent(checkDate)}&district=${encodeURIComponent(checkDistrict)}`,
      {
        headers: {
          "x-api-key": apiKeyInput.trim(),
        },
      }
    );
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "API Key ไม่ถูกต้องหรือยังไม่ได้ทำ MOU");
      return;
    }
    setConflictResult(data.conflictCheck);
    if (data.monthlyGuestOverview) {
      setMonthlyGuests(data.monthlyGuestOverview);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F0]">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              วางแผนจัดงาน & วิเคราะห์ความหนาแน่น (Event Timing Analytics)
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              ช่วยผู้จัดงานภาคเอกชนและหน่วยงานภาครัฐเลือกวัน-พื้นที่จัดงานไม่ให้ชนกับงานใหญ่
            </p>
          </div>
          {apiKeyInput.trim() ? (
            <a
              href={`/api/v1/analytics/government?format=csv&api_key=${encodeURIComponent(apiKeyInput.trim())}`}
              className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition self-start"
            >
              <Download className="w-4 h-4" />
              Export รายงานจังหวัด (CSV ภาครัฐ)
            </a>
          ) : (
            <Link
              href="/partner/register"
              className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition self-start"
            >
              ทำ MOU เพื่อรับสิทธิ์วิเคราะห์ & Export
            </Link>
          )}
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Chart: Event Density by District */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              ความหนาแน่นกิจกรรมและโรงแรมรายอำเภอ
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={districts}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="nameTh" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="publishedEvents" name="จำนวนกิจกรรม" fill="#FACC15" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="hotelsCount" name="จำนวนที่พัก" fill="#0F172A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Conflict Checker Tool */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
              <CalendarSearch className="w-5 h-5 text-amber-500" />
              เช็กวันจัดงานชนกัน (Conflict Checker)
            </div>
            <p className="text-xs text-slate-500">
              ฟีเจอร์สำหรับผู้จัดงาน MOU เพื่อวิเคราะห์ว่าวันและอำเภอเป้าหมายมีงานอื่นจัดอยู่หรือไม่
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  API Key (จากบัญชีที่ผ่าน MOU แล้ว) *
                </label>
                <input
                  type="text"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="วาง kk_prv_... หรือ kk_gov_..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  วันที่ต้องการจัดงาน
                </label>
                <input
                  type="date"
                  value={checkDate}
                  onChange={(e) => setCheckDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  อำเภอเป้าหมาย
                </label>
                <select
                  value={checkDistrict}
                  onChange={(e) => setCheckDistrict(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                >
                  <option value="">ทุกอำเภอ</option>
                  {districts.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      อำเภอ{d.nameTh}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={runConflictCheck}
                className="w-full bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold py-2.5 rounded-xl text-sm transition"
              >
                วิเคราะห์ช่วงเวลา
              </button>
            </div>

            {errorMsg && <p className="text-xs text-rose-600">{errorMsg}</p>}

            {conflictResult && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm">
                  {conflictResult.overlappingCount === 0 ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                  )}
                  พบงานในช่วงวันเดียวกัน: {conflictResult.overlappingCount} งาน
                </div>
                <p className="text-xs text-slate-600">{conflictResult.recommendation}</p>
                {conflictResult.overlappingEvents.length > 0 && (
                  <ul className="space-y-1 pt-1">
                    {conflictResult.overlappingEvents.map((ev) => (
                      <li key={ev.id} className="text-xs text-slate-700">
                        • {ev.title} ({ev.venueName})
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
              ต้องการเชื่อมต่อข้อมูลนี้เข้ากับระบบของคุณ?{" "}
              <Link href="/open-api" className="text-blue-600 font-semibold hover:underline">
                ดู Open API Docs
              </Link>
            </div>
          </div>
        </div>

        {/* Provincial Monthly Guest Overview (Unlocked with Partner API Key) */}
        {monthlyGuests.length > 0 && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                ภาพรวมผู้เข้าพักรายเดือนทั้งจังหวัดขอนแก่น (ปี 2569)
              </h2>
              <p className="text-xs text-slate-500">
                สถิติรวมระดับจังหวัดจากโรงแรมพาร์ทเนอร์ (ไม่เปิดเผยตัวเลขรายโรงแรมต่อภาคเอกชน)
              </p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyGuests}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="totalGuests" name="ผู้เข้าพักรวม (คน)" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
