import React from "react";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";
import { HomeExplorer } from "@/components/HomeExplorer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [events, districts] = await Promise.all([
    prisma.event.findMany({
      where: { status: "PUBLISHED" },
      include: { district: true },
      orderBy: { startDate: "asc" },
    }),
    prisma.district.findMany({
      orderBy: { nameTh: "asc" },
    }),
  ]);

  const serializedEvents = events.map((ev) => ({
    id: ev.id,
    slug: ev.slug,
    title: ev.title,
    description: ev.description,
    category: ev.category,
    startDate: ev.startDate.toISOString(),
    endDate: ev.endDate.toISOString(),
    timeLabel: ev.timeLabel,
    isFree: ev.isFree,
    isFeatured: ev.isFeatured,
    isAnnualMajor: ev.isAnnualMajor,
    venueName: ev.venueName,
    posterUrl: ev.posterUrl,
    district: {
      id: ev.district.id,
      slug: ev.district.slug,
      nameTh: ev.district.nameTh,
    },
  }));

  const serializedDistricts = districts.map((d) => ({
    id: d.id,
    slug: d.slug,
    nameTh: d.nameTh,
    count: 0,
  }));

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <HomeExplorer events={serializedEvents} districts={serializedDistricts} />
    </div>
  );
}
