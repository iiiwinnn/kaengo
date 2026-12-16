"use client";

import React, { useState } from "react";
import { BedDouble, CalendarPlus, Bookmark, Share2, Check } from "lucide-react";

interface EventActionsProps {
  title: string;
  description: string;
  venueName: string;
  startDate: string;
  endDate: string;
}

export function EventActions({
  title,
  description,
  venueName,
  startDate,
  endDate,
}: EventActionsProps) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const scrollToHotels = () => {
    const el = document.getElementById("nearby-hotels");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  const downloadIcs = () => {
    const fmt = (iso: string) =>
      new Date(iso).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//KKisNow//KhonKaenEventHub//TH",
      "BEGIN:VEVENT",
      `SUMMARY:${title}`,
      `DESCRIPTION:${description.replace(/\n/g, " ")}`,
      `LOCATION:${venueName}`,
      `DTSTART:${fmt(startDate)}`,
      `DTEND:${fmt(endDate)}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.slice(0, 30)}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 pt-2">
      <button
        type="button"
        onClick={scrollToHotels}
        className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 shadow-xs transition"
      >
        <BedDouble className="w-4 h-4" />
        ดูที่พักใกล้งาน
      </button>

      <button
        type="button"
        onClick={downloadIcs}
        className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 transition"
      >
        <CalendarPlus className="w-4 h-4 text-slate-600" />
        เพิ่มลงปฏิทิน
      </button>

      <button
        type="button"
        onClick={() => setSaved(!saved)}
        aria-label="บันทึก"
        className={`w-10 h-10 rounded-full border flex items-center justify-center transition ${
          saved
            ? "bg-amber-50 border-amber-400 text-amber-600"
            : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
        }`}
      >
        <Bookmark className={`w-4 h-4 ${saved ? "fill-amber-500" : ""}`} />
      </button>

      <button
        type="button"
        onClick={handleShare}
        aria-label="แชร์"
        className="w-10 h-10 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center transition"
      >
        {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
      </button>
    </div>
  );
}
