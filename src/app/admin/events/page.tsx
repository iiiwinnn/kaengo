"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { Globe, Upload, CopyCheck, Edit3, Trash2, Check, X } from "lucide-react";

interface DuplicateCandidateItem {
  id: string;
  incomingTitle: string;
  incomingDataJson: string;
  similarityScore: number;
  scoreBreakdownJson: string;
  matchedEvent: {
    id: string;
    title: string;
    venueName: string;
    posterUrl: string;
    primarySourceName: string;
    startDate: string;
  };
}

interface EventRow {
  id: string;
  title: string;
  category: string;
  venueName: string;
  timeLabel: string;
  isFree: boolean;
  isFeatured: boolean;
  status: string;
  description: string;
  primarySourceName: string;
  district: { nameTh: string };
}

export default function AdminEventsPage() {
  const [tab, setTab] = useState<"import" | "duplicates" | "manage">("duplicates");
  const [importUrl, setImportUrl] = useState("");
  const [bulkJson, setBulkJson] = useState(
    JSON.stringify(
      [
        {
          title: "งานเทศกาลไหมนานาชาติ และผูกเสี่ยว ขอนแก่น 2569",
          category: "เทศกาล",
          startDate: "2026-12-15",
          endDate: "2026-12-26",
          venueName: "สนามหน้าศาลากลางขอนแก่น",
          districtSlug: "mueang-khon-kaen",
          sourceName: "AllThaiEvent",
          sourceUrl: "https://allthaievent.com/event/50100/",
        },
      ],
      null,
      2
    )
  );
  const [importResult, setImportResult] = useState<string>("");
  const [importing, setImporting] = useState(false);

  const [candidates, setCandidates] = useState<DuplicateCandidateItem[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [editingEvent, setEditingEvent] = useState<EventRow | null>(null);

  const loadAll = () => {
    fetch("/api/admin/duplicates")
      .then((r) => (r.ok ? r.json() : { candidates: [] }))
      .then((d) => setCandidates(d.candidates || []));
    fetch("/api/admin/events")
      .then((r) => (r.ok ? r.json() : { events: [] }))
      .then((d) => setEvents(d.events || []));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const runUrlImport = async () => {
    setImporting(true);
    setImportResult("");
    const res = await fetch("/api/admin/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "url", url: importUrl }),
    });
    const data = await res.json();
    setImporting(false);
    setImportResult(JSON.stringify(data, null, 2));
    loadAll();
  };

  const runBulkImport = async () => {
    setImporting(true);
    setImportResult("");
    try {
      const items = JSON.parse(bulkJson);
      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "bulk", items }),
      });
      const data = await res.json();
      setImportResult(JSON.stringify(data, null, 2));
      loadAll();
    } catch (e) {
      setImportResult("JSON ไม่ถูกต้อง: " + String(e));
    } finally {
      setImporting(false);
    }
  };

  const resolveDuplicate = async (
    candidateId: string,
    action: "MERGE" | "KEEP_SEPARATE" | "REJECT",
    useIncomingPoster = false
  ) => {
    await fetch("/api/admin/duplicates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ candidateId, action, useIncomingPoster }),
    });
    loadAll();
  };

  const saveEditEvent = async () => {
    if (!editingEvent) return;
    await fetch("/api/admin/events", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingEvent),
    });
    setEditingEvent(null);
    loadAll();
  };

  const deleteEvent = async (id: string) => {
    if (!confirm("ต้องการลบกิจกรรมนี้หรือไม่?")) return;
    await fetch(`/api/admin/events?id=${id}`, { method: "DELETE" });
    loadAll();
  };

  return (
    <AdminShell>
      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("duplicates")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
            tab === "duplicates" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <CopyCheck className="w-4 h-4 text-amber-400" />
          คิวตรวจข้อมูลซ้ำซ้อน ({candidates.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("import")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
            tab === "import" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Globe className="w-4 h-4 text-sky-400" />
          ดึงข้อมูลจากเว็บอื่น (Metadata & รูปภาพ)
        </button>
        <button
          type="button"
          onClick={() => setTab("manage")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
            tab === "manage" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Edit3 className="w-4 h-4 text-emerald-400" />
          แก้ไข/จัดการกิจกรรมทั้งหมด ({events.length})
        </button>
      </div>

      {/* TAB 1: Duplicate Review Queue */}
      {tab === "duplicates" && (
        <div className="space-y-4">
          {candidates.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              ไม่มีรายการซ้ำซ้อนรอตรวจสอบในขณะนี้
            </div>
          ) : (
            candidates.map((c) => {
              const incoming = JSON.parse(c.incomingDataJson);
              const breakdown = JSON.parse(c.scoreBreakdownJson || "{}");
              return (
                <div key={c.id} className="bg-white rounded-3xl border border-amber-300 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="bg-amber-100 text-amber-900 text-xs font-bold px-3 py-1 rounded-full">
                      ความคล้ายคลึง {c.similarityScore}% (ชื่อ {breakdown.titleScore || 0}% · วัน {breakdown.dateScore || 0}% · สถานที่ {breakdown.geoScore || 0}%)
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => resolveDuplicate(c.id, "MERGE", false)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> รวมข้อมูล (ใช้รูปเดิม)
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveDuplicate(c.id, "MERGE", true)}
                        className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl"
                      >
                        รวมข้อมูล + ใช้รูปใหม่
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveDuplicate(c.id, "KEEP_SEPARATE")}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3.5 py-2 rounded-xl"
                      >
                        แยกเป็นงานใหม่
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveDuplicate(c.id, "REJECT")}
                        className="text-rose-600 hover:bg-rose-50 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" /> ปฏิเสธ
                      </button>
                    </div>
                  </div>

                  {/* Side-by-Side Comparison */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <p className="text-xs font-bold text-slate-500">ข้อมูลที่มีอยู่ในระบบแล้ว</p>
                      <img src={c.matchedEvent.posterUrl} alt="" className="w-full h-36 object-cover rounded-xl" />
                      <p className="font-bold text-slate-900">{c.matchedEvent.title}</p>
                      <p className="text-xs text-slate-600">{c.matchedEvent.venueName}</p>
                      <p className="text-xs text-slate-500">ที่มา: {c.matchedEvent.primarySourceName}</p>
                    </div>

                    <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-2">
                      <p className="text-xs font-bold text-amber-800">ข้อมูลที่ดึงเข้ามาใหม่</p>
                      <img src={incoming.posterUrl || "/images/events/silk-fest.svg"} alt="" className="w-full h-36 object-cover rounded-xl" />
                      <p className="font-bold text-slate-900">{c.incomingTitle}</p>
                      <p className="text-xs text-slate-600">{incoming.venueName}</p>
                      <p className="text-xs text-slate-500">ที่มา: {incoming.sourceName}</p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: URL Metadata Scraper & Bulk Importer */}
      {tab === "import" && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-6">
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">1. ดึงข้อมูลจาก URL เว็บอื่น (เฉพาะ Metadata + ดึงรูปโปสเตอร์มาเก็บ Local)</h2>
            <p className="text-xs text-slate-500">
              ระบบจะดึงเฉพาะชื่อ วันเวลา สถานที่ สรุปย่อ และรูปภาพโปสเตอร์ พร้อมแนบลิงก์เครดิตกลับไปยังเว็บต้นทาง (Win-Win) และตรวจซ้ำอัตโนมัติ
            </p>
            <div className="flex gap-2">
              <input
                value={importUrl}
                onChange={(e) => setImportUrl(e.target.value)}
                placeholder="https://allthaievent.com/event/50100/"
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <button
                type="button"
                disabled={importing || !importUrl}
                onClick={runUrlImport}
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-5 py-2.5 rounded-xl text-sm shrink-0 disabled:opacity-50"
              >
                {importing ? "กำลังดึงข้อมูล..." : "ดึงจาก URL"}
              </button>
            </div>
          </div>

          <div className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Upload className="w-5 h-5 text-amber-500" />
              2. นำเข้าชุดข้อมูล JSON (พร้อมตรวจจับข้อมูลซ้ำอัตโนมัติ)
            </h2>
            <textarea
              rows={8}
              value={bulkJson}
              onChange={(e) => setBulkJson(e.target.value)}
              className="w-full p-3.5 rounded-2xl border border-slate-200 font-mono text-xs"
            />
            <button
              type="button"
              disabled={importing}
              onClick={runBulkImport}
              className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold px-6 py-2.5 rounded-xl text-sm"
            >
              นำเข้าและตรวจจับข้อมูลซ้ำ
            </button>
          </div>

          {importResult && (
            <pre className="bg-slate-950 text-emerald-300 p-4 rounded-2xl text-xs overflow-auto">
              {importResult}
            </pre>
          )}
        </div>
      )}

      {/* TAB 3: Manage & Edit Events */}
      {tab === "manage" && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">รายการกิจกรรมทั้งหมดในระบบ</h2>
          <div className="space-y-2.5">
            {events.map((ev) => (
              <div key={ev.id} className="p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full">
                      {ev.category}
                    </span>
                    <span className="text-xs text-slate-400">อ.{ev.district.nameTh}</span>
                  </div>
                  <p className="font-bold text-slate-900 mt-1">{ev.title}</p>
                  <p className="text-xs text-slate-500">{ev.venueName} · ที่มา: {ev.primarySourceName}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingEvent(ev)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                  >
                    แก้ไขข้อมูล
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteEvent(ev.id)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">แก้ไขข้อมูลกิจกรรม</h3>
            <input
              value={editingEvent.title}
              onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              value={editingEvent.venueName}
              onChange={(e) => setEditingEvent({ ...editingEvent, venueName: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <textarea
              rows={3}
              value={editingEvent.description}
              onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={editingEvent.isFeatured}
                onChange={(e) => setEditingEvent({ ...editingEvent, isFeatured: e.target.checked })}
              />
              แสดงในหมวด "กิจกรรมแนะนำ" หน้าแรก
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingEvent(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">
                ยกเลิก
              </button>
              <button type="button" onClick={saveEditEvent} className="bg-slate-900 text-white px-5 py-2 rounded-xl text-sm font-bold">
                บันทึกการแก้ไข
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
