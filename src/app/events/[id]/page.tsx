import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";
import { EventActions } from "@/components/EventActions";
import { NearbyHotelsSection } from "@/components/NearbyHotelsSection";
import { haversineDistanceKm, buildGoogleMapsDirectionsUrl } from "@/lib/geo";
import {
  Calendar,
  Clock,
  MapPin,
  ExternalLink,
  ChevronRight,
  Navigation,
} from "lucide-react";

export const revalidate = 60;

const THAI_MONTHS = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
];

function formatThaiDateRange(start: Date, end: Date) {
  const sDay = start.getDate();
  const eDay = end.getDate();
  const sMonth = THAI_MONTHS[start.getMonth()];
  const yearBe = start.getFullYear() + 543;
  if (start.toDateString() === end.toDateString()) {
    return `${sDay} ${sMonth} ${yearBe}`;
  }
  if (start.getMonth() === end.getMonth()) {
    return `${sDay}–${eDay} ${sMonth} ${yearBe}`;
  }
  return `${sDay} ${sMonth} – ${eDay} ${THAI_MONTHS[end.getMonth()]} ${yearBe}`;
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decodedId = (() => {
    try {
      return decodeURIComponent(id);
    } catch {
      return id;
    }
  })();

  const event = await prisma.event.findFirst({
    where: {
      OR: [
        { slug: decodedId },
        { slug: id },
        { id: decodedId },
        { id },
      ],
    },
    include: {
      district: true,
      sources: true,
    },
  });

  if (!event) {
    notFound();
  }

  // Fetch Verified Partner hotels and filter/sort by real Haversine proximity to the event
  const allHotels = await prisma.hotel.findMany({
    where: { isVerifiedPartner: true },
  });
  const nearbyHotels = allHotels
    .map((h) => ({
      id: h.id,
      name: h.name,
      isVerifiedPartner: h.isVerifiedPartner,
      accommodationType: h.accommodationType,
      distanceKm: haversineDistanceKm(event.lat, event.lng, h.lat, h.lng),
      address: h.address,
      googleMapsUrl: h.googleMapsUrl,
      imageUrl: h.imageUrl,
      pricePerNight: h.pricePerNight,
      priceRangeText: h.priceRangeText,
      availableRooms: h.availableRooms,
      availabilityUpdatedAt: h.availabilityUpdatedAt?.toISOString() || null,
      amenities: (() => {
        try {
          return JSON.parse(h.amenitiesJson) as string[];
        } catch {
          return ["Wi-Fi", "ที่จอดรถ"];
        }
      })(),
      promoText: h.promoText,
      phone: h.phone,
    }))
    .filter((h) => h.distanceKm <= 25)
    .sort((a, b) => {
      if (a.isVerifiedPartner !== b.isVerifiedPartner) {
        return a.isVerifiedPartner ? -1 : 1;
      }
      return a.distanceKm - b.distanceKm;
    });

  const googleMapsDirectionsUrl = buildGoogleMapsDirectionsUrl(
    event.lat,
    event.lng,
    event.venueName
  );

  return (
    <div className="min-h-screen bg-white">
      <Navbar darkBorder />
      <main>

      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2">
        <nav className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-slate-900">
            หน้าแรก
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href="/calendar" className="hover:text-slate-900">
            กิจกรรม
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-slate-900 font-medium truncate">รายละเอียดงาน</span>
        </nav>
      </div>

      {/* Event Hero Section (Matching Image 2 in Doc) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Poster */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden border border-slate-100 shadow-sm aspect-[16/10] bg-slate-900">
              <img
                src={event.posterUrl}
                alt={event.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Right Metadata */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block bg-sky-100 text-sky-800 text-xs font-semibold px-3 py-1 rounded-full">
                {event.category}
              </span>
              {event.isFree ? (
                <span className="inline-block bg-emerald-100 text-emerald-800 text-xs font-semibold px-3 py-1 rounded-full">
                  เข้าฟรี
                </span>
              ) : (
                event.priceText && (
                  <span className="inline-block bg-amber-100 text-amber-800 text-xs font-semibold px-3 py-1 rounded-full">
                    {event.priceText}
                  </span>
                )
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
              {event.title}
            </h1>

            <div className="space-y-2.5 text-sm text-slate-700 pt-1">
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="font-medium">
                  {formatThaiDateRange(event.startDate, event.endDate)}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{event.timeLabel}</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                <span>
                  {event.venueName} (อ.{event.district.nameTh})
                </span>
              </div>
            </div>

            <EventActions
              title={event.title}
              description={event.description}
              venueName={event.venueName}
              startDate={event.startDate.toISOString()}
              endDate={event.endDate.toISOString()}
            />
          </div>
        </div>
      </section>

      {/* Event Overview + Mini Map (Matching Image 2) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 border-t border-slate-100">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Overview & Win-Win Source Attribution */}
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-900">ภาพรวมงาน</h2>
            <p className="text-slate-700 text-sm sm:text-base leading-relaxed">
              {event.description}
            </p>

            {/* Win-Win Source Attribution Block */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                แหล่งข้อมูลอ้างอิง (Metadata Attribution)
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm text-slate-700">
                  ที่มา:{" "}
                  <span className="font-semibold text-slate-900">
                    {event.primarySourceName}
                  </span>
                  {event.sources.length > 1 && (
                    <span className="text-xs text-slate-500 ml-2">
                      (รวมข้อมูลจาก {event.sources.length} แหล่ง)
                    </span>
                  )}
                </div>
                {event.primarySourceUrl && (
                  <a
                    href={event.primarySourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline bg-white px-3 py-1.5 rounded-lg border border-blue-200"
                  >
                    อ่านรายละเอียดเพิ่มเติมที่เว็บต้นทาง
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
              {event.sources.length > 1 && (
                <div className="pt-2 border-t border-slate-200 flex flex-wrap gap-2">
                  {event.sources.map((src) => (
                    <a
                      key={src.id}
                      href={src.sourceUrl || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-slate-600 hover:text-blue-600 bg-white px-2.5 py-1 rounded-full border border-slate-200"
                    >
                      {src.sourceName}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Location Map Widget (Real Google Maps Embed) */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden border border-slate-200 bg-slate-100 h-64">
              <iframe
                title={`Google Maps - ${event.venueName}`}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src={`https://maps.google.com/maps?q=${encodeURIComponent(
                  `${event.venueName} (${event.lat},${event.lng})`
                )}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
              />
              <a
                href={googleMapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-3 right-3 bg-white hover:bg-slate-50 text-slate-900 font-semibold text-xs px-4 py-2 rounded-full shadow-md border border-slate-200 flex items-center gap-1.5"
              >
                <Navigation className="w-3.5 h-3.5 text-blue-600" />
                ดูเส้นทางใน Google Maps
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Nearby Partner Hotels Section (Matching Image 2 Bottom Section) */}
      <NearbyHotelsSection
        hotels={nearbyHotels}
        eventVenue={event.venueName}
        eventLat={event.lat}
        eventLng={event.lng}
      />
      </main>
    </div>
  );
}
