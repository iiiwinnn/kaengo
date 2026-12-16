"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { CheckCircle2, ExternalLink } from "lucide-react";

interface HotelRow {
  id: string;
  name: string;
  isVerifiedPartner: boolean;
  pricePerNight: number | null;
  promoText: string | null;
  googleMapsUrl: string;
  district: { nameTh: string };
}

export default function AdminHotelsPage() {
  const [hotels, setHotels] = useState<HotelRow[]>([]);

  const load = () => {
    fetch("/api/admin/hotels")
      .then((r) => (r.ok ? r.json() : { hotels: [] }))
      .then((d) => setHotels(d.hotels || []));
  };

  useEffect(() => {
    load();
  }, []);

  const updateHotel = async (h: HotelRow) => {
    await fetch("/api/admin/hotels", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(h),
    });
    load();
  };

  return (
    <AdminShell>
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">จัดการโรงแรมและสิทธิ์ Partner Hotel</h1>
          <p className="text-xs text-slate-500">
            เปิด-ปิดสถานะ Verified Partner, แก้ไขราคา, โปรโมชัน และลิงก์ Google Maps
          </p>
        </div>

        <div className="space-y-3">
          {hotels.map((h, idx) => (
            <div key={h.id} className="p-4 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-900">{h.name}</p>
                  <p className="text-xs text-slate-500">อ.{h.district.nameTh}</p>
                </div>
                <div className="flex items-center gap-3">
                  <a
                    href={h.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                  >
                    Google Maps <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => updateHotel({ ...h, isVerifiedPartner: !h.isVerifiedPartner })}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 ${
                      h.isVerifiedPartner
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {h.isVerifiedPartner ? "Verified Partner (เปิดอยู่)" : "โรงแรมทั่วไป (คลิกเพื่อเปิดสิทธิ์)"}
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-2">
                <input
                  type="number"
                  placeholder="ราคา/คืน"
                  value={h.pricePerNight ?? ""}
                  onChange={(e) => {
                    const next = [...hotels];
                    next[idx].pricePerNight = e.target.value ? Number(e.target.value) : null;
                    setHotels(next);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  placeholder="โปรโมชัน (เช่น ลด 10%)"
                  value={h.promoText ?? ""}
                  onChange={(e) => {
                    const next = [...hotels];
                    next[idx].promoText = e.target.value;
                    setHotels(next);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="button"
                  onClick={() => updateHotel(h)}
                  className="bg-slate-900 text-white rounded-xl text-xs font-bold py-1.5"
                >
                  บันทึกการเปลี่ยนแปลง
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
