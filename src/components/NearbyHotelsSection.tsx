"use client";

import React, { useMemo, useState } from "react";
import {
  MapPin,
  Heart,
  Wifi,
  ParkingSquare,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";

export interface NearbyHotelItem {
  id: string;
  name: string;
  isVerifiedPartner: boolean;
  accommodationType: string;
  distanceKm: number;
  address: string;
  googleMapsUrl: string;
  imageUrl: string;
  pricePerNight: number | null;
  priceRangeText: string | null;
  availableRooms: number | null;
  availabilityUpdatedAt: string | null;
  amenities: string[];
  promoText: string | null;
  phone: string | null;
}

interface NearbyHotelsSectionProps {
  hotels: NearbyHotelItem[];
  eventVenue: string;
  eventLat: number;
  eventLng: number;
}

export function NearbyHotelsSection({
  hotels,
  eventVenue,
  eventLat,
  eventLng,
}: NearbyHotelsSectionProps) {
  const [radiusKm, setRadiusKm] = useState<number>(3);
  const [onlyPartner, setOnlyPartner] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    return hotels.filter((h) => {
      if (h.distanceKm > radiusKm) return false;
      if (onlyPartner && !h.isVerifiedPartner) return false;
      return true;
    });
  }, [hotels, radiusKm, onlyPartner]);

  const googleMapsSearchNearVenue = `https://www.google.com/maps/search/hotels+near+${encodeURIComponent(
    eventVenue
  )}/@${eventLat},${eventLng},14z`;

  const toggleFav = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section id="nearby-hotels" className="bg-[#FAF7F0] py-12 border-t border-amber-100/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                มางานนี้{" "}
                <span className="relative inline-block">
                  พักที่ไหนดี?
                  <span className="absolute left-0 right-0 -bottom-1 h-2 bg-amber-300/70 -z-0 rounded-full" />
                </span>
              </h2>
              <span className="text-xs font-medium bg-sky-100 text-sky-800 px-3 py-1 rounded-full">
                คัดเฉพาะที่พักใกล้สถานที่จัดงาน
              </span>
            </div>
            <p className="text-sm text-slate-600 mt-1">
              ค้นหาที่พักใกล้ {eventVenue} (คำนวณระยะทางจริงจากพิกัดงาน · กดเพื่อเปิด Google Maps)
            </p>
          </div>

          <a
            href={googleMapsSearchNearVenue}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline shrink-0"
          >
            <MapPin className="w-4 h-4" />
            ค้นหาโรงแรมทั้งหมดใน Google Maps
          </a>
        </div>

        {/* Distance Pills + Partner Checkbox */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            {[1, 3, 5, 10].map((km) => (
              <button
                key={km}
                type="button"
                onClick={() => setRadiusKm(km)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition ${
                  radiusKm === km
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                }`}
              >
                {km} กม.
              </button>
            ))}
          </div>

          <span className="h-5 w-px bg-slate-300 hidden sm:inline-block" />

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyPartner}
              onChange={(e) => setOnlyPartner(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            โรงแรมพาร์ทเนอร์ (Verified Partner)
          </label>
        </div>

        {/* Hotel Cards Grid */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <p className="text-slate-600 text-sm">
              ไม่พบที่พักในระยะ {radiusKm} กม. ตามเงื่อนไขที่เลือก
            </p>
            <button
              type="button"
              onClick={() => {
                setRadiusKm(10);
                setOnlyPartner(false);
              }}
              className="text-sm font-semibold text-amber-600 hover:underline"
            >
              ขยายระยะทางเป็น 10 กม.
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filtered.map((hotel) => (
              <div
                key={hotel.id}
                onClick={() => window.open(hotel.googleMapsUrl, "_blank", "noopener,noreferrer")}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    window.open(hotel.googleMapsUrl, "_blank", "noopener,noreferrer");
                  }
                }}
                className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-amber-400 transition flex flex-col cursor-pointer"
              >
                <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                  <img
                    src={hotel.imageUrl}
                    alt={hotel.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  {hotel.isVerifiedPartner && (
                    <span className="absolute top-2.5 left-2.5 bg-emerald-600 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 shadow">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verified Partner
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => toggleFav(hotel.id, e)}
                    aria-label="บันทึกที่พัก"
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        favorites.has(hotel.id) ? "fill-rose-500 text-rose-500" : "text-slate-600"
                      }`}
                    />
                  </button>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <h3 className="font-bold text-slate-900 text-sm line-clamp-2 group-hover:text-amber-600 transition">
                      {hotel.name}
                    </h3>
                    <p className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-700">
                        {hotel.distanceKm} กม. จากงาน
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Wifi className="w-3 h-3" /> Wi-Fi
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ParkingSquare className="w-3 h-3" /> ที่จอดรถ
                      </span>
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between gap-2">
                      {hotel.priceRangeText ? (
                        <div className="flex items-baseline gap-1">
                          <span className="text-base font-bold text-slate-900">
                            {hotel.priceRangeText}
                          </span>
                          <span className="text-xs text-slate-500">/ คืน</span>
                        </div>
                      ) : hotel.pricePerNight ? (
                        <div className="flex items-baseline gap-1">
                          <span className="text-lg font-bold text-slate-900">
                            ฿{hotel.pricePerNight.toLocaleString()}
                          </span>
                          <span className="text-xs text-slate-500">/ คืน</span>
                        </div>
                      ) : (
                        <span className="text-sm font-semibold text-slate-600">สอบถามราคา</span>
                      )}

                      {hotel.promoText && (
                        <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2 py-0.5 rounded-md">
                          {hotel.promoText}
                        </span>
                      )}
                    </div>

                    <a
                      href={hotel.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                        hotel.isVerifiedPartner
                          ? "bg-amber-400 hover:bg-amber-500 text-slate-900"
                          : "bg-white hover:bg-slate-50 text-slate-800 border border-slate-300"
                      }`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {hotel.isVerifiedPartner ? "เปิด Google Maps / จองกับโรงแรม" : "เปิด Google Maps"}
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
