"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { DokKhoonLogo } from "./DokKhoonLogo";
import { LogOut, ShieldCheck, Building2, ChevronDown, Menu, X } from "lucide-react";

interface NavUser {
  id: string;
  fullName: string;
  email: string;
  role: { name: string; slug: string; color: string };
  permissions: string[];
}

export function Navbar({ darkBorder = false }: { darkBorder?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<NavUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => setUser(d.user || null))
      .catch(() => setUser(null));
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMenuOpen(false);
    router.push("/");
    router.refresh();
  };

  const navLinks = [
    { href: "/", label: "สำรวจกิจกรรม" },
    { href: "/calendar", label: "ปฏิทิน" },
    { href: "/planner", label: "วางแผนจัดงาน" },
    { href: "/open-api", label: "Open API" },
  ];

  const hasAdminAccess =
    user?.permissions.includes("*") || user?.permissions.includes("admin:access");

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left Logo */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <DokKhoonLogo className="w-8 h-8" />
          <span className="h-5 w-px bg-slate-200 hidden sm:inline-block" />
          <div className="flex flex-col leading-tight">
            <span className="font-bold text-lg text-slate-900 tracking-tight">
              ขอนแก่น อีเวนต์
            </span>
            <span className="text-[10px] font-medium text-slate-400 tracking-wider uppercase">
              KKisNow Hub
            </span>
          </div>
        </Link>

        {/* Center Nav */}
        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/" || pathname.startsWith("/events")
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-5 text-sm font-medium transition-colors ${
                  active ? "text-slate-900 font-semibold" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-400 rounded-full" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-4">
          <span className="h-5 w-px bg-slate-200" />
          <Link
            href="/partner/register"
            className="text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors"
          >
            สำหรับธุรกิจ
          </Link>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-900 px-3 py-1.5 rounded-full text-sm font-medium transition"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: user.role.color }}
                />
                <span className="max-w-[140px] truncate">{user.fullName.split(" ")[0]}</span>
                <ChevronDown className="w-4 h-4 text-slate-500" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-sm font-semibold text-slate-900 truncate">{user.fullName}</p>
                    <span
                      className="inline-block mt-1 text-[11px] font-semibold text-white px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: user.role.color }}
                    >
                      {user.role.name}
                    </span>
                  </div>
                  <Link
                    href="/business"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Building2 className="w-4 h-4 text-amber-500" />
                    Business Dashboard / API Key
                  </Link>
                  <Link
                    href="/partner/status"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Building2 className="w-4 h-4 text-blue-500" />
                    ติดตามสถานะ MOU
                  </Link>
                  {hasAdminAccess && (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-amber-50"
                    >
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      ระบบหลังบ้าน (Admin)
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50 border-t border-slate-100 mt-1"
                  >
                    <LogOut className="w-4 h-4" />
                    ออกจากระบบ
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-5 py-2 rounded-full transition shadow-sm"
            >
              เข้าสู่ระบบ
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
          aria-label="เปิดเมนู"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-slate-100 px-4 py-3 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-sm font-medium text-slate-700"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/partner/register"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-amber-600"
          >
            สำหรับธุรกิจ (สมัคร MOU)
          </Link>
          {user ? (
            <>
              <Link href="/business" onClick={() => setMobileOpen(false)} className="block py-2 text-sm text-slate-700">
                Business Dashboard
              </Link>
              {hasAdminAccess && (
                <Link href="/admin" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-semibold text-emerald-700">
                  ระบบหลังบ้าน (Admin)
                </Link>
              )}
              <button onClick={handleLogout} className="block py-2 text-sm text-rose-600">
                ออกจากระบบ
              </button>
            </>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="block text-center bg-slate-900 text-white py-2 rounded-full text-sm font-medium"
            >
              เข้าสู่ระบบ
            </Link>
          )}
        </div>
      )}

      {/* Traditional Isan Geometric Diamond Strip */}
      <div className={darkBorder ? "isan-border" : "isan-border-light"} />
    </header>
  );
}
