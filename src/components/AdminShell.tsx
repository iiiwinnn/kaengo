"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import {
  LayoutDashboard,
  FileCheck2,
  CalendarCog,
  BedDouble,
  Users,
  ShieldAlert,
} from "lucide-react";

const ADMIN_LINKS = [
  { href: "/admin", label: "Dashboard ภาพรวม", icon: LayoutDashboard, exact: true },
  { href: "/admin/mou", label: "จัดการคำขอ MOU", icon: FileCheck2 },
  { href: "/admin/events", label: "กิจกรรม & ตรวจซ้ำ", icon: CalendarCog },
  { href: "/admin/hotels", label: "จัดการโรงแรม Partner", icon: BedDouble },
  { href: "/admin/users", label: "จัดการสมาชิก", icon: Users },
  { href: "/admin/roles", label: "เพิ่มยศ & แก้สิทธิ์ (RBAC)", icon: ShieldAlert },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#FAF7F0]">
      <Navbar darkBorder />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white rounded-3xl border border-slate-200 p-3 space-y-1 lg:sticky lg:top-24">
          <div className="px-3 py-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
            ระบบหลังบ้าน (Admin)
          </div>
          {ADMIN_LINKS.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? "bg-slate-900 text-white"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <item.icon className={`w-4 h-4 ${active ? "text-amber-400" : "text-slate-500"}`} />
                {item.label}
              </Link>
            );
          })}
        </aside>

        <main className="lg:col-span-9 space-y-6">{children}</main>
      </div>
    </div>
  );
}
