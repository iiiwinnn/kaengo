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
  const [evCategory, setEvCategory] = useState("เทศกาล");
  const [evDate, setEvDate] = useState("2026-12-28");
  const [evVenue, setEvVenue] = useState("");
  const [evDistrict, setEvDistrict] = useState("mueang-khon-kaen");
  const [evDesc, setEvDesc] = useState("");
  const [evFeedback, setEvFeedback] = useState<{ type: "ok" | "dup" | "err"; msg: string } | null>(null);

  const loadData = async () => {
    const me = await fetch("/api/auth/me").then((r) => r.json());
    setUser(me.user || null);
    if (me.user) {
      fetch("/api/business/apikeys")
        .then((r) => (r.ok ? r.json() : { keys: [], mouRequired: true }))
        .then((d) => {
          setKeys(d.keys || []);
          setMouRequired(Boolean(d.mouRequired));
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
        endDate: evDate,
        venueName: evVenue,
        districtSlug: evDistrict,
        description: evDesc,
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
      setEvFeedback({ type: "ok", msg: "เผยแพร่กิจกรรมขึ้นหน้าเว็บไซต์สำเร็จ!" });
      setEvTitle("");
      setEvVenue("");
      setEvDesc("");
    }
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
          <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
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
                        {!k.isActive && <span className="text-[10px] text-rose-600 font-semibold">(ถูกเพิกถอน)</span>}
                      </div>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        {k.keyPrefix} · เรียกใช้แล้ว {k._count.usageLogs} ครั้ง
                      </p>
                    </div>
                    {k.isActive && (
                      <button type="button" onClick={() => revokeKey(k.id)} className="text-rose-500 hover:text-rose-700 p-1.5">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
            </>
            )}
          </div>

          {/* Right: Submit Event (with Dedup Check) */}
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
              <input required value={evTitle} onChange={(e) => setEvTitle(e.target.value)} placeholder="ชื่อกิจกรรม *" className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <select value={evCategory} onChange={(e) => setEvCategory(e.target.value)} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm">
                  <option>เทศกาล</option>
                  <option>คอนเสิร์ต</option>
                  <option>งานวิ่ง</option>
                  <option>งานสัมมนา</option>
                  <option>งานแสดงสินค้า</option>
                  <option>ดาราศาสตร์</option>
                  <option>วัฒนธรรม</option>
                </select>
                <input type="date" value={evDate} onChange={(e) => setEvDate(e.target.value)} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input required value={evVenue} onChange={(e) => setEvVenue(e.target.value)} placeholder="สถานที่จัดงาน *" className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                <select value={evDistrict} onChange={(e) => setEvDistrict(e.target.value)} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm">
                  <option value="mueang-khon-kaen">เมืองขอนแก่น</option>
                  <option value="ubonratana">อุบลรัตน์</option>
                  <option value="chum-phae">ชุมแพ</option>
                  <option value="phu-wiang">ภูเวียง</option>
                  <option value="ban-phai">บ้านไผ่</option>
                  <option value="nam-phong">น้ำพอง</option>
                </select>
              </div>
              <textarea rows={2} value={evDesc} onChange={(e) => setEvDesc(e.target.value)} placeholder="รายละเอียดโดยย่อ" className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-sm">
                ส่งข้อมูลกิจกรรมเข้าสู่ศูนย์กลาง
              </button>
            </form>
          </div>
        </div>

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
