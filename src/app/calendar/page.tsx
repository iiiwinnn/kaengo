import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";
import { Calendar, MapPin, Clock, ArrowRight } from "lucide-react";

export const revalidate = 60;

const THAI_MONTHS = [
  "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
  "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
];

export default async function CalendarPage() {
  const events = await prisma.event.findMany({
    where: { status: "PUBLISHED" },
    include: { district: true },
    orderBy: { startDate: "asc" },
  });

  return (
    <div className="min-h-screen bg-[#FAF7F0]">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2.5">
              <Calendar className="w-7 h-7 text-amber-500" />
              ปฏิทินกิจกรรมจังหวัดขอนแก่น
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              เรียงลำดับตามวันจัดงาน พร้อมข้อมูลอำเภอและลิงก์ดูที่พักใกล้งาน
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {events.map((ev) => {
            const d = ev.startDate;
            return (
              <Link
                key={ev.id}
                href={`/events/${ev.slug}`}
                className="group bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5 hover:border-amber-400 hover:shadow-sm transition"
              >
                <div className="w-16 py-2 rounded-2xl bg-slate-900 text-white flex flex-col items-center justify-center shrink-0">
                  <span className="text-xl font-bold leading-none">{d.getDate()}</span>
                  <span className="text-xs text-amber-400 font-medium mt-1 leading-none">
                    {THAI_MONTHS[d.getMonth()]}
                  </span>
                  <span className="text-[10px] text-slate-300 font-medium mt-1 leading-none">
                    {d.getFullYear() + 543}
                  </span>
                </div>

                {ev.posterUrl ? (
                  <img
                    src={ev.posterUrl}
                    alt={ev.title}
                    className="w-full sm:w-32 h-24 object-cover rounded-xl shrink-0 bg-slate-50"
                  />
                ) : (
                  <div className="w-full sm:w-32 h-24 rounded-xl shrink-0 bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 text-xs font-medium">
                    ไม่มีรูป
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {ev.category && (
                      <span className="text-[11px] font-semibold bg-sky-100 text-sky-800 px-2.5 py-0.5 rounded-full">
                        {ev.category}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400">
                      ที่มา: {ev.primarySourceName}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 group-hover:text-amber-600 transition truncate">
                    {ev.title}
                  </h2>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {ev.timeLabel}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {ev.venueName} · อ.{ev.district.nameTh}
                    </span>
                  </div>
                </div>

                <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-amber-500 hidden sm:block shrink-0" />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
