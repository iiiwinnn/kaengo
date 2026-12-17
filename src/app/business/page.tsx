"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Key, Plus, Copy, Trash2, CalendarPlus, BedDouble, CheckCircle2, AlertTriangle } from "lucide-react";

interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  tier: string;
  rateLimitPerHour: number;
  isActive: boolean;
  expiresAt?: string;
  isExpired?: boolean;
  daysRemaining?: number;
  _count: { usageLogs: number };
}

interface HotelItem {
  id: string;
  name: string;
  isVerifiedPartner: boolean;
  pricePerNight: number | null;
  priceRangeText: string | null;
  availableRooms: number | null;
  promoText: string | null;
  googleMapsUrl: string;
  imageUrl: string;
  phone: string | null;
}

const THAI_MONTHS_12 = [
  "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
  "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
];

export default function BusinessDashboardPage() {
  const [user, setUser] = useState<{ fullName: string; role: { name: string; color: string }; permissions: string[] } | null>(null);
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [mouRequired, setMouRequired] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [revealedKey, setRevealedKey] = useState("");
  const currentYear = new Date().getFullYear();
  const [hotels, setHotels] = useState<HotelItem[]>([]);
  const [joinedYear, setJoinedYear] = useState<number>(currentYear);
  const [occYear, setOccYear] = useState<number>(currentYear);
  const [occHotelId, setOccHotelId] = useState<string>("");
  const [occMonths, setOccMonths] = useState<number[]>(Array(12).fill(0));
  const [occSaving, setOccSaving] = useState(false);

  // Event submission form
  const [evTitle, setEvTitle] = useState("");
  const [evCategory, setEvCategory] = useState("");
  const [evDate, setEvDate] = useState("2026-12-28");
  const [evEndDate, setEvEndDate] = useState("2026-12-28");
  const [evTimeLabel, setEvTimeLabel] = useState("09.00–18.00 น.");
  const [evVenue, setEvVenue] = useState("");
  const [evDistrict, setEvDistrict] = useState("mueang-khon-kaen");
  const [evMapsUrl, setEvMapsUrl] = useState("");
  const [evPosterUrl, setEvPosterUrl] = useState("");
  const [evDesc, setEvDesc] = useState("");
  const [evSourceName, setEvSourceName] = useState("");
  const [evSourceUrl, setEvSourceUrl] = useState("");
  const [myEvents, setMyEvents] = useState<Array<{
    id: string;
    slug: string;
    title: string;
    category: string;
    startDate: string;
    venueName: string;
    posterUrl: string;
    status: string;
    district: { nameTh: string };
  }>>([]);
  const [allDistricts, setAllDistricts] = useState<Array<{ id: string; nameTh: string; slug: string }>>([]);
  const [canSubmitEvents, setCanSubmitEvents] = useState(false);
  const [evFeedback, setEvFeedback] = useState<{ type: "ok" | "dup" | "err"; msg: string } | null>(null);

  const loadMyEvents = () => {
    fetch("/api/business/events")
      .then((r) => (r.ok ? r.json() : { events: [], districts: [] }))
      .then((d) => {
        setMyEvents(d.events || []);
        if (Array.isArray(d.districts) && d.districts.length > 0) {
          setAllDistricts(d.districts);
        }
      });
  };

  const loadData = async () => {
    const me = await fetch("/api/auth/me").then((r) => r.json());
    setUser(me.user || null);
    if (me.user) {
      fetch("/api/business/apikeys")
        .then((r) => (r.ok ? r.json() : { keys: [], mouRequired: true, canSubmitEvents: false }))
        .then((d) => {
          setKeys(d.keys || []);
          setMouRequired(Boolean(d.mouRequired));
          const canSubmit = Boolean(d.canSubmitEvents);
          setCanSubmitEvents(canSubmit);
          if (canSubmit) loadMyEvents();
        });
      fetch("/api/business/hotel")
        .then((r) => (r.ok ? r.json() : { hotels: [], joinedYear: currentYear }))
        .then((d) => {
          const list = d.hotels || [];
          setHotels(list);
          if (d.joinedYear) {
            setJoinedYear(d.joinedYear);
          }
          if (list.length > 0) {
            setOccHotelId(list[0].id);
          }
        });
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const createApiKey = async () => {
    const isGov = user?.permissions.includes("api:tier_government") || user?.permissions.includes("*");
    const res = await fetch("/api/business/apikeys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newKeyName || "KKisNow Analytics Key",
        requestedTier: isGov ? "GOVERNMENT" : "PRIVATE",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setRevealedKey(data.rawKey);
      setNewKeyName("");
      loadData();
    } else {
      alert(data.error);
    }
  };

  const revokeKey = async (id: string) => {
    await fetch(`/api/business/apikeys?id=${id}`, { method: "DELETE" });
    loadData();
  };

  const submitEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setEvFeedback(null);
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: evTitle,
        category: evCategory,
        startDate: evDate,
        endDate: evEndDate || evDate,
        timeLabel: evTimeLabel || "09.00–18.00 น.",
        venueName: evVenue,
        districtSlug: evDistrict,
        googleMapsUrl: evMapsUrl.trim() || undefined,
        posterUrl: evPosterUrl.trim(),
        description: evDesc,
        sourceName: evSourceName.trim() || undefined,
        sourceUrl: evSourceUrl.trim() || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setEvFeedback({ type: "err", msg: data.error || "ส่งกิจกรรมไม่สำเร็จ" });
      return;
    }
    if (data.queuedAsDuplicate) {
      setEvFeedback({
        type: "dup",
        msg: `ตรวจพบข้อมูลคล้ายคลึงกัน (${data.similarityScore}%) ระบบส่งเข้าคิวตรวจสอบข้อมูลซ้ำให้แอดมินแล้ว`,
      });
    } else {
      setEvFeedback({
        type: "ok",
        msg: "บันทึกเป็นฉบับร่าง (Draft) สำเร็จ! กิจกรรมจะยังไม่แสดงต่อสาธารณะจนกว่าคุณจะกด 'เผยแพร่' ในรายการกิจกรรมของฉันด้านล่าง",
      });
      setEvTitle("");
      setEvVenue("");
      setEvMapsUrl("");
      setEvPosterUrl("");
      setEvDesc("");
      setEvSourceName("");
      setEvSourceUrl("");
      loadMyEvents();
    }
  };

  const toggleMyEventPublish = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    await fetch("/api/business/events", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: nextStatus }),
    });
    loadMyEvents();
  };

  const deleteMyEvent = async (id: string) => {
    if (!confirm("ต้องการลบกิจกรรมนี้หรือไม่?")) return;
    await fetch(`/api/business/events?id=${id}`, { method: "DELETE" });
    loadMyEvents();
  };

  useEffect(() => {
    if (!occHotelId) return;
    fetch(`/api/business/hotel/occupancy?hotelId=${encodeURIComponent(occHotelId)}&year=${occYear}`)
      .then((r) => (r.ok ? r.json() : { rows: [] }))
      .then((d) => {
        const arr = Array(12).fill(0);
        for (const row of d.rows || []) {
          if (row.month >= 1 && row.month <= 12) arr[row.month - 1] = row.guestCount;
        }
        setOccMonths(arr);
      });
  }, [occHotelId, occYear]);

  const saveOccupancy = async () => {
    if (!occHotelId) return;
    setOccSaving(true);
    const res = await fetch("/api/business/hotel/occupancy", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        hotelId: occHotelId,
        year: occYear,
        months: occMonths.map((guestCount, idx) => ({ month: idx + 1, guestCount })),
      }),
    });
    setOccSaving(false);
    if (res.ok) {
      alert("บันทึกสถิติผู้เข้าพักรายเดือนเรียบร้อยแล้ว!");
    }
  };

  const updateHotel = async (h: HotelItem) => {
    const res = await fetch("/api/business/hotel", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(h),
    });
    if (res.ok) {
      alert("อัปเดตข้อมูล Partner Hotel เรียบร้อย!");
      loadData();
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF7F0]">
        <Navbar />
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">กรุณาเข้าสู่ระบบ Business Dashboard</h1>
          <Link href="/login" className="inline-block bg-slate-900 text-white px-6 py-3 rounded-xl font-bold text-sm">
            ไปหน้าเข้าสู่ระบบ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F0]">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200">
          <div>
            <span
              className="inline-block text-xs font-bold text-white px-3 py-1 rounded-full mb-2"
              style={{ backgroundColor: user.role.color }}
            >
              {user.role.name}
            </span>
            <h1 className="text-2xl font-bold text-slate-900">สวัสดี, {user.fullName}</h1>
          </div>
          <div className="flex gap-3">
            <Link href="/partner/status" className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold hover:bg-slate-50">
              สถานะ MOU
            </Link>
            <Link href="/open-api" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800">
              Open API Playground
            </Link>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left: API Key Management */}
          <div className={`${canSubmitEvents ? "lg:col-span-6" : "lg:col-span-12"} bg-white rounded-3xl border border-slate-200 p-6 space-y-5`}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Key className="w-5 h-5 text-amber-500" />
                Open API Keys (สำหรับวิเคราะห์ช่วงจัดงาน)
              </h2>
            </div>

            {mouRequired ? (
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                <p className="text-sm font-bold text-amber-900">
                  ยังไม่มีสิทธิ์สร้าง API Key (ต้องทำ MOU ให้เสร็จสมบูรณ์ก่อน)
                </p>
                <p className="text-xs text-amber-800">
                  เมื่อคุณยื่นคำขอ MOU ผ่านการตรวจสอบจากเจ้าหน้าที่ และกดลงนาม MOU เรียบร้อยแล้ว ระบบจะปลดล็อกปุ่มสร้าง API Key ให้อัตโนมัติ
                </p>
                <div className="flex gap-2">
                  <Link href="/partner/register" className="bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-xl">
                    สมัครเข้าร่วม MOU
                  </Link>
                  <Link href="/partner/status" className="bg-white border border-amber-300 text-amber-900 text-xs font-bold px-4 py-2 rounded-xl">
                    เช็กสถานะ MOU
                  </Link>
                </div>
              </div>
            ) : (
              <>
            {(() => {
              const activeKey = keys.find((k) => k.isActive && !k.isExpired);
              return activeKey ? (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                  <p className="font-bold text-slate-900">
                    1 บัญชีสร้างได้ 1 Key ที่ใช้งานอยู่ (อายุ 30 วัน)
                  </p>
                  <p>
                    Key ปัจจุบันเหลืออายุอีก <strong>{activeKey.daysRemaining ?? 30} วัน</strong>
                    {activeKey.expiresAt
                      ? ` (หมดอายุ ${new Date(activeKey.expiresAt).toLocaleDateString("th-TH")})`
                      : ""}
                    {" "}— หากต้องการสร้างใหม่ กรุณากด <strong>ยกเลิก Key</strong> ด้านล่างหรือรอให้หมดอายุ
                  </p>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="ตั้งชื่อ API Key เช่น Dashboard วิเคราะห์งาน"
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                  <button
                    type="button"
                    onClick={createApiKey}
                    className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold px-4 py-2 rounded-xl text-sm flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-4 h-4" /> สร้าง Key
                  </button>
                </div>
              );
            })()}

            {revealedKey && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                <p className="text-xs font-bold text-emerald-800">
                  สร้าง API Key สำเร็จ (กรุณาคัดลอกเก็บไว้ทันที):
                </p>
                <div className="flex items-center justify-between gap-2 bg-white p-2 rounded-lg border border-emerald-200 font-mono text-xs">
                  <span className="truncate">{revealedKey}</span>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(revealedKey)}
                    className="text-emerald-700 font-bold flex items-center gap-1 shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {keys.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">ยังไม่มี API Key</p>
              ) : (
                keys.map((k) => (
                  <div key={k.id} className="p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{k.name}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${k.tier === "GOVERNMENT" ? "bg-teal-100 text-teal-800" : "bg-amber-100 text-amber-800"}`}>
                          {k.tier}
                        </span>
                        {!k.isActive ? (
                          <span className="text-[10px] text-rose-600 font-semibold">(ยกเลิกแล้ว)</span>
                        ) : k.isExpired ? (
                          <span className="text-[10px] text-amber-700 font-semibold">(หมดอายุครบ 30 วัน)</span>
                        ) : (
                          <span className="text-[10px] text-emerald-700 font-semibold">
                            (เหลือ {k.daysRemaining ?? 30} วัน)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        {k.keyPrefix} · เรียกใช้แล้ว {k._count.usageLogs} ครั้ง
                      </p>
                    </div>
                    {k.isActive && !k.isExpired && (
                      <button
                        type="button"
                        onClick={() => revokeKey(k.id)}
                        className="inline-flex items-center gap-1 text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg text-xs font-semibold shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> ยกเลิก Key
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
            </>
            )}
          </div>

          {/* Right: Submit Event (Event Organizer MOU ACTIVE / Super Admin only) */}
          {canSubmitEvents && (
          <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <CalendarPlus className="w-5 h-5 text-blue-600" />
              แจ้งข้อมูลกิจกรรมใหม่ (ตรวจซ้ำซ้อนอัตโนมัติ)
            </h2>

            {evFeedback && (
              <div
                className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                  evFeedback.type === "ok"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : evFeedback.type === "dup"
                    ? "bg-amber-50 text-amber-900 border border-amber-200"
                    : "bg-rose-50 text-rose-800 border border-rose-200"
                }`}
              >
                {evFeedback.type === "ok" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                {evFeedback.msg}
              </div>
            )}

            <form onSubmit={submitEvent} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">ชื่อกิจกรรม *</label>
                <input required value={evTitle} onChange={(e) => setEvTitle(e.target.value)} placeholder="ชื่อกิจกรรม *" className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">หมวดหมู่ / แท็ก</label>
                  <select value={evCategory} onChange={(e) => setEvCategory(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                    <option value="">ไม่ใส่แท็ก</option>
                    <option value="เทศกาล">เทศกาล</option>
                    <option value="คอนเสิร์ต">คอนเสิร์ต</option>
                    <option value="งานวิ่ง">งานวิ่ง</option>
                    <option value="งานสัมมนา">งานสัมมนา</option>
                    <option value="งานแสดงสินค้า">งานแสดงสินค้า</option>
                    <option value="ดาราศาสตร์">ดาราศาสตร์</option>
                    <option value="วัฒนธรรม">วัฒนธรรม</option>
                    <option value="กีฬา">กีฬา</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">เวลาจัดงาน</label>
                  <input value={evTimeLabel} onChange={(e) => setEvTimeLabel(e.target.value)} placeholder="09.00–18.00 น." className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">วันเริ่มต้น *</label>
                  <input type="date" value={evDate} onChange={(e) => setEvDate(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">วันสิ้นสุด</label>
                  <input type="date" value={evEndDate} onChange={(e) => setEvEndDate(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">สถานที่จัดงาน *</label>
                  <input required value={evVenue} onChange={(e) => setEvVenue(e.target.value)} placeholder="เช่น ศูนย์ประชุมไคซ์ (KICE)" className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">อำเภอ *</label>
                  <select value={evDistrict} onChange={(e) => setEvDistrict(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white">
                    {allDistricts.length > 0 ? (
                      allDistricts.map((d) => (
                        <option key={d.slug} value={d.slug}>อ.{d.nameTh}</option>
                      ))
                    ) : (
                      <option value="mueang-khon-kaen">อ.เมืองขอนแก่น</option>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">ลิงก์ Google Maps สถานที่จัดงาน (เพื่อปักหมุดและจับคู่โรงแรมใกล้เคียง)</label>
                <input value={evMapsUrl} onChange={(e) => setEvMapsUrl(e.target.value)} placeholder="https://maps.app.goo.gl/..." className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-600">รูปโปสเตอร์กิจกรรม (วาง URL หรืออัปโหลดไฟล์)</label>
                <div className="flex gap-2">
                  <input value={evPosterUrl} onChange={(e) => setEvPosterUrl(e.target.value)} placeholder="https://..." className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs" />
                  <label className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-3 py-2 rounded-xl cursor-pointer shrink-0 flex items-center">
                    อัปโหลดรูป
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const fd = new FormData();
                        fd.append("file", f);
                        const res = await fetch("/api/upload", { method: "POST", body: fd });
                        const d = await res.json();
                        if (res.ok && d.fileUrl) setEvPosterUrl(d.fileUrl);
                      }}
                    />
                  </label>
                </div>
                {evPosterUrl && (
                  <img src={evPosterUrl} alt="poster preview" className="h-24 rounded-xl object-cover border border-slate-200" />
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">ภาพรวมงาน / รายละเอียด</label>
                <textarea rows={3} value={evDesc} onChange={(e) => setEvDesc(e.target.value)} placeholder="รายละเอียดกิจกรรม..." className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">ชื่อผู้จัด / แหล่งที่มา</label>
                  <input value={evSourceName} onChange={(e) => setEvSourceName(e.target.value)} placeholder="เช่น ชื่อบริษัท / เพจผู้จัด" className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">ลิงก์รายละเอียดเพิ่มเติม / จองบัตร</label>
                  <input value={evSourceUrl} onChange={(e) => setEvSourceUrl(e.target.value)} placeholder="https://..." className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" />
                </div>
              </div>

              <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-sm">
                บันทึกเป็นฉบับร่าง (ยังไม่เผยแพร่ Public)
              </button>
            </form>
          </div>
          )}
        </div>

        {/* Organizer's Own Events (Draft & Published control) */}
        {canSubmitEvents && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <CalendarPlus className="w-5 h-5 text-amber-500" />
                กิจกรรมของฉัน ({myEvents.length}) — กด &quot;เผยแพร่&quot; เมื่อพร้อมแสดงบนหน้าเว็บ
              </h2>
            </div>
            {myEvents.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">ยังไม่มีกิจกรรมที่ส่งเข้ามา</p>
            ) : (
              <div className="space-y-3">
                {myEvents.map((ev) => (
                  <div key={ev.id} className="p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {ev.posterUrl ? (
                        <img src={ev.posterUrl} alt={ev.title} className="w-16 h-12 rounded-xl object-cover shrink-0 bg-slate-50" />
                      ) : (
                        <div className="w-16 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-[10px] text-slate-400 shrink-0">
                          ไม่มีรูป
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            ev.status === "PUBLISHED"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}>
                            {ev.status === "PUBLISHED" ? "เผยแพร่แล้ว (Public)" : "ฉบับร่าง (ยังไม่ Public)"}
                          </span>
                          {ev.category && (
                            <span className="text-[11px] font-semibold bg-sky-50 text-sky-700 px-2 py-0.5 rounded-full">
                              {ev.category}
                            </span>
                          )}
                        </div>
                        <p className="font-bold text-sm text-slate-900 truncate mt-1">{ev.title}</p>
                        <p className="text-xs text-slate-500">
                          {new Date(ev.startDate).toLocaleDateString("th-TH")} · {ev.venueName} · อ.{ev.district.nameTh}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleMyEventPublish(ev.id, ev.status)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                          ev.status === "PUBLISHED"
                            ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                            : "bg-emerald-600 hover:bg-emerald-700 text-white"
                        }`}
                      >
                        {ev.status === "PUBLISHED" ? "ซ่อนเป็นฉบับร่าง" : "เผยแพร่ (Public)"}
                      </button>
                      <Link
                        href={`/events/${ev.slug}`}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                      >
                        ดูหน้างาน
                      </Link>
                      <button
                        type="button"
                        onClick={() => deleteMyEvent(ev.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Partner Hotel Disclosure Panel */}
        {hotels.length > 0 && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BedDouble className="w-5 h-5 text-emerald-600" />
              จัดการข้อมูล Partner Hotel (อัปเดตแล้วแสดงผลทันทีพร้อมลิงก์ Google Maps)
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {hotels.map((h, idx) => (
                <div key={h.id} className="p-4 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">{h.name}</span>
                    {h.isVerifiedPartner && (
                      <span className="text-[11px] font-bold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                        ✓ Verified Partner
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-slate-500">ช่วงราคาห้องพัก (บาท/คืน)</label>
                      <input
                        value={h.priceRangeText ?? ""}
                        onChange={(e) => {
                          const next = [...hotels];
                          next[idx].priceRangeText = e.target.value;
                          setHotels(next);
                        }}
                        placeholder="เช่น ฿990 - ฿1,800"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500">ราคาเริ่มต้น (ตัวเลข)</label>
                      <input
                        type="number"
                        value={h.pricePerNight ?? ""}
                        onChange={(e) => {
                          const next = [...hotels];
                          next[idx].pricePerNight = Number(e.target.value);
                          setHotels(next);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500">ลิงก์ Google Maps</label>
                    <input
                      value={h.googleMapsUrl}
                      onChange={(e) => {
                        const next = [...hotels];
                        next[idx].googleMapsUrl = e.target.value;
                        setHotels(next);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500">รูปภาพจริงของโรงแรม (URL หรืออัปโหลดไฟล์)</label>
                    <div className="flex gap-2">
                      <input
                        value={h.imageUrl}
                        onChange={(e) => {
                          const next = [...hotels];
                          next[idx].imageUrl = e.target.value;
                          setHotels(next);
                        }}
                        placeholder="https://..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                      <label className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold px-3 py-1.5 rounded-lg cursor-pointer shrink-0">
                        อัปโหลดรูป
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const fd = new FormData();
                            fd.append("file", f);
                            const res = await fetch("/api/upload", { method: "POST", body: fd });
                            const d = await res.json();
                            if (res.ok && d.fileUrl) {
                              const next = [...hotels];
                              next[idx].imageUrl = d.fileUrl;
                              setHotels(next);
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateHotel(h)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl"
                  >
                    บันทึกข้อมูลโรงแรม
                  </button>
                </div>
              ))}
            </div>

            {/* 12-Month Guest Count Form */}
            <div className="pt-6 border-t border-slate-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    รายงานจำนวนผู้เข้าพักในแต่ละเดือนของปี (คน)
                  </h3>
                  <p className="text-xs text-slate-500">
                    ข้อมูลรายโรงแรมเปิดเผยเฉพาะภาครัฐและผู้ดูแลระบบ · ภาคเอกชนเห็นเฉพาะภาพรวมจังหวัด
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {hotels.length > 1 && (
                    <select
                      value={occHotelId}
                      onChange={(e) => setOccHotelId(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold"
                    >
                      {hotels.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <select
                    value={occYear}
                    onChange={(e) => setOccYear(Number(e.target.value))}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold"
                  >
                    {Array.from(
                      { length: Math.max(1, currentYear - Math.min(joinedYear, currentYear) + 1) },
                      (_, i) => Math.min(joinedYear, currentYear) + i
                    ).map((y) => (
                      <option key={y} value={y}>
                        ปี {y + 543} ({y})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {THAI_MONTHS_12.map((mLabel, mIdx) => (
                  <div key={mLabel} className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      {mLabel}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={occMonths[mIdx]}
                      onChange={(e) => {
                        const next = [...occMonths];
                        next[mIdx] = Math.max(0, Number(e.target.value) || 0);
                        setOccMonths(next);
                      }}
                      className="w-full px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-900"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-slate-600">
                  รวมทั้งปี: <strong className="text-slate-900">{occMonths.reduce((a, b) => a + b, 0).toLocaleString()}</strong> คน
                </p>
                <button
                  type="button"
                  disabled={occSaving}
                  onClick={saveOccupancy}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl"
                >
                  {occSaving ? "กำลังบันทึก..." : "บันทึกข้อมูลผู้เข้าพักรายเดือน"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
