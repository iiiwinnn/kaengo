"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Code2, Play, Shield, Building2, Globe, Check, Copy } from "lucide-react";

const ENDPOINTS = [
  {
    method: "GET",
    path: "/api/v1/events",
    tier: "PUBLIC / PRIVATE / GOV",
    desc: "ดึงรายการกิจกรรมจังหวัดขอนแก่น (Public จำกัด 20 รายการ/หน้า, MOU ได้ข้อมูลพิกัด+แหล่งที่มาครบ)",
  },
  {
    method: "GET",
    path: "/api/v1/districts",
    tier: "PUBLIC / PRIVATE / GOV",
    desc: "ดึงรายชื่ออำเภอในขอนแก่นพร้อมจำนวนกิจกรรมและโรงแรม",
  },
  {
    method: "GET",
    path: "/api/v1/analytics/density?date=2026-12-24&district=mueang-khon-kaen",
    tier: "PRIVATE / GOVERNMENT",
    desc: "วิเคราะห์ความหนาแน่นกิจกรรมรายอำเภอ + เช็กวันจัดงานชนกัน (ต้องใช้ API Key)",
  },
  {
    method: "GET",
    path: "/api/v1/analytics/government",
    tier: "GOVERNMENT ONLY",
    desc: "รายงานภาพรวมระดับจังหวัด อำเภอที่ยังไม่มีกิจกรรม และรองรับ ?format=csv",
  },
];

export default function OpenApiPage() {
  const [selectedEndpoint, setSelectedEndpoint] = useState(ENDPOINTS[0].path);
  const [apiKey, setApiKey] = useState("");
  const [responseText, setResponseText] = useState<string>("");
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const runTest = async () => {
    setLoading(true);
    setResponseText("");
    try {
      const headers: Record<string, string> = {};
      if (apiKey.trim()) headers["x-api-key"] = apiKey.trim();
      const res = await fetch(selectedEndpoint, { headers });
      setStatusCode(res.status);
      const data = await res.json();
      setResponseText(JSON.stringify(data, null, 2));
    } catch (e) {
      setResponseText(String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F0]">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {/* Header */}
        <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 bg-amber-400 text-slate-900 text-xs font-bold px-3 py-1 rounded-full">
              <Code2 className="w-3.5 h-3.5" />
              KKisNow Open Data & Open API v1
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold">
              ศูนย์กลางข้อมูลเปิดกิจกรรมจังหวัดขอนแก่น
            </h1>
            <p className="text-slate-300 text-sm leading-relaxed">
              เชื่อมต่อข้อมูลกิจกรรม ที่พัก และความหนาแน่นการจัดงานแบบ Real-time
              แบ่งระดับสิทธิ์ชัดเจนสำหรับประชาชนทั่วไป ภาคเอกชน (MOU) และหน่วยงานภาครัฐ (MOU)
            </p>
          </div>
          <Link
            href="/partner/register"
            className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold px-6 py-3.5 rounded-2xl text-sm shrink-0 text-center transition"
          >
            ทำ MOU เพื่อขอรับ API Key
          </Link>
        </div>

        {/* 3 Tier Comparison */}
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2 text-slate-700 font-bold">
              <Globe className="w-5 h-5 text-sky-600" />
              Public Tier (บุคคลทั่วไป)
            </div>
            <p className="text-xs text-slate-500">ไม่ต้องใช้ API Key · อ่านข้อมูลพื้นฐาน</p>
            <ul className="space-y-2 text-sm text-slate-700">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> กิจกรรมพื้นฐาน (สูงสุด 20/หน้า)</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> รายชื่ออำเภอ & จำนวนงาน</li>
              <li className="text-slate-400 text-xs pt-1">ไม่รวมข้อมูลวิเคราะห์ความหนาแน่น</li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl border-2 border-amber-400 p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 font-bold">
                <Building2 className="w-5 h-5 text-amber-500" />
                Private Tier (ภาคเอกชน MOU)
              </div>
              <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                kk_prv_...
              </span>
            </div>
            <p className="text-xs text-slate-500">สำหรับผู้จัดงานและธุรกิจที่ผ่าน MOU</p>
            <ul className="space-y-2 text-sm text-slate-700">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> ข้อมูลกิจกรรมเต็ม + พิกัด + แหล่งที่มา</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> วิเคราะห์ความหนาแน่น & เช็กวันชน</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Rate Limit 1,000 req/ชม.</li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl border-2 border-teal-500 p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 font-bold">
                <Shield className="w-5 h-5 text-teal-600" />
                Government Tier (ภาครัฐ MOU)
              </div>
              <span className="text-[10px] font-bold bg-teal-100 text-teal-800 px-2 py-0.5 rounded-full">
                kk_gov_...
              </span>
            </div>
            <p className="text-xs text-slate-500">สำหรับหน่วยงานราชการ หอการค้า และจังหวัด</p>
            <ul className="space-y-2 text-sm text-slate-700">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> สิทธิ์ทั้งหมดของภาคเอกชน</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> รายงานเชิงนโยบายรายอำเภอ + Unserved</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Export รายงาน CSV + 5,000 req/ชม.</li>
            </ul>
          </div>
        </div>

        {/* Interactive API Playground */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">ทดลองเรียกใช้งาน Open API (Live Playground)</h2>
              <p className="text-xs text-slate-500 mt-1">
                เลือก Endpoint และทดลองใส่ API Key เพื่อดูการตอบกลับจริงจากฐานข้อมูล
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setApiKey("")}
                className="text-xs bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg font-medium"
              >
                ไม่ใส่ Key (Public)
              </button>
              <button
                type="button"
                onClick={() => setApiKey("kk_prv_demo_private_organizer_key_2026")}
                className="text-xs bg-amber-100 hover:bg-amber-200 text-amber-900 px-3 py-1.5 rounded-lg font-semibold"
              >
                ใส่ Demo Key เอกชน
              </button>
              <button
                type="button"
                onClick={() => setApiKey("kk_gov_demo_government_khonkaen_key_2026")}
                className="text-xs bg-teal-100 hover:bg-teal-200 text-teal-900 px-3 py-1.5 rounded-lg font-semibold"
              >
                ใส่ Demo Key ภาครัฐ
              </button>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3">
              {ENDPOINTS.map((ep) => (
                <button
                  key={ep.path}
                  type="button"
                  onClick={() => setSelectedEndpoint(ep.path)}
                  className={`w-full text-left p-4 rounded-2xl border transition ${
                    selectedEndpoint === ep.path
                      ? "border-slate-900 bg-slate-50"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                      {ep.method}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500">{ep.tier}</span>
                  </div>
                  <p className="font-mono text-xs text-slate-900 break-all">{ep.path}</p>
                  <p className="text-xs text-slate-500 mt-1">{ep.desc}</p>
                </button>
              ))}
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="x-api-key (เว้นว่างสำหรับ Public Tier)"
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <button
                  type="button"
                  onClick={runTest}
                  disabled={loading}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-semibold px-5 py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 shrink-0"
                >
                  <Play className="w-4 h-4 text-amber-400" />
                  {loading ? "กำลังส่ง..." : "Send Request"}
                </button>
              </div>

              <div className="bg-slate-950 text-slate-100 rounded-2xl p-4 font-mono text-xs min-h-[280px] max-h-[420px] overflow-auto">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800 text-slate-400">
                  <span>Response {statusCode ? `(HTTP ${statusCode})` : ""}</span>
                  {responseText && (
                    <button
                      type="button"
                      onClick={() => navigator.clipboard.writeText(responseText)}
                      className="flex items-center gap-1 hover:text-white"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </button>
                  )}
                </div>
                <pre className="whitespace-pre-wrap break-words">
                  {responseText || "// กด Send Request เพื่อดูผลลัพธ์ JSON"}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
