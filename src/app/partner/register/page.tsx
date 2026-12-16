"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import {
  CheckCircle2,
  Upload,
  FileText,
  Trash2,
  Building2,
  ArrowRight,
  ArrowLeft,
  Save,
  ShieldCheck,
} from "lucide-react";

type OrgType =
  | "ORGANIZER"
  | "VENUE"
  | "HOTEL"
  | "LOCAL_BUSINESS"
  | "ASSOCIATION"
  | "GOVERNMENT_AGENCY";

const ORG_TYPE_OPTIONS: Array<{ value: OrgType; label: string }> = [
  { value: "ORGANIZER", label: "ผู้จัดงาน (Event Organizer)" },
  { value: "HOTEL", label: "โรงแรม / ที่พัก (Partner Hotel)" },
  { value: "VENUE", label: "สถานที่จัดงาน (Venue)" },
  { value: "LOCAL_BUSINESS", label: "ธุรกิจท้องถิ่น" },
  { value: "ASSOCIATION", label: "สมาคม / หอการค้า / เครือข่าย" },
  { value: "GOVERNMENT_AGENCY", label: "หน่วยงานภาครัฐ" },
];

export default function PartnerRegisterPage() {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [existingId, setExistingId] = useState<string | null>(null);
  const [lockedApp, setLockedApp] = useState<{ requestCode: string; orgName: string; status: string } | null>(null);

  // Step 0: Account + OTP
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(true);
  const [otpSent, setOtpSent] = useState(false);
  const [demoOtp, setDemoOtp] = useState("");
  const [otpInput, setOtpInput] = useState("");

  // Step 1: Org Info + Dynamic Form
  const [sector, setSector] = useState<"PRIVATE" | "GOVERNMENT">("PRIVATE");
  const [orgType, setOrgType] = useState<OrgType>("ORGANIZER");
  const [orgName, setOrgName] = useState("");
  const [brandName, setBrandName] = useState("");
  const [registrationType, setRegistrationType] = useState("บริษัทจำกัด");
  const [taxId, setTaxId] = useState("");
  const [address, setAddress] = useState("");
  const [district, setDistrict] = useState("เมืองขอนแก่น");
  const [subdistrict, setSubdistrict] = useState("ในเมือง");
  const [postalCode, setPostalCode] = useState("40000");

  const [sameAsRegistrant, setSameAsRegistrant] = useState(true);
  const [coordName, setCoordName] = useState("");
  const [coordPosition, setCoordPosition] = useState("");
  const [coordPhone, setCoordPhone] = useState("");
  const [coordEmail, setCoordEmail] = useState("");
  const [dynamicDetails, setDynamicDetails] = useState<Record<string, string>>({});

  // Step 2: Documents & Signatory
  const [documents, setDocuments] = useState<
    Array<{ docType: string; fileName: string; fileSize: number; fileUrl: string }>
  >([]);
  const [signatoryName, setSignatoryName] = useState("");
  const [signatoryPosition, setSignatoryPosition] = useState("");
  const [signatoryEmail, setSignatoryEmail] = useState("");
  const [signatoryStatus, setSignatoryStatus] = useState("กรรมการผู้มีอำนาจลงนาม");
  const [mouAccepted, setMouAccepted] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then(async (d) => {
        if (d.user) {
          setLoggedIn(true);
          setFullName(d.user.fullName || "");
          setEmail(d.user.email || "");
          setPhone(d.user.phone || "");
          setCoordName(d.user.fullName || "");
          setCoordEmail(d.user.email || "");
          setCoordPhone(d.user.phone || "");

          // Check if user already has an MOU application
          const mouRes = await fetch("/api/mou");
          if (mouRes.ok) {
            const mouData = await mouRes.json();
            const latest = mouData.applications?.[0];
            if (latest) {
              if (["PENDING_REVIEW", "APPROVED_FOR_SIGNING", "ACTIVE"].includes(latest.status)) {
                setLockedApp({
                  requestCode: latest.requestCode,
                  orgName: latest.orgName,
                  status: latest.status,
                });
                return;
              }
              if (["DRAFT", "REVISION_REQUIRED"].includes(latest.status)) {
                setExistingId(latest.id);
                setOrgName(latest.orgName || "");
                setBrandName(latest.brandName || "");
                setAddress(latest.address || "");
                setSector(latest.sector || "PRIVATE");
                setOrgType(latest.orgType || "ORGANIZER");
              }
            }
          }
          setStep(1);
        } else {
          setLoggedIn(false);
          setStep(0);
        }
      })
      .catch(() => setLoggedIn(false));
  }, []);

  const handleRegisterAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, email, phone, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "สมัครบัญชีไม่สำเร็จ");
      return;
    }
    setDemoOtp(data.demoOtp);
    setOtpInput(data.demoOtp);
    setOtpSent(true);
    setCoordName(fullName);
    setCoordEmail(email);
    setCoordPhone(phone);
  };

  const handleVerifyOtp = async () => {
    setError("");
    const res = await fetch("/api/auth/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ otp: otpInput }),
    });
    if (!res.ok) {
      const d = await res.json();
      setError(d.error || "OTP ไม่ถูกต้อง");
      return;
    }
    setLoggedIn(true);
    setStep(1);
  };

  const handleFileUpload = async (docType: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "อัปโหลดไฟล์ไม่สำเร็จ");
      return;
    }
    setDocuments((prev) => [
      ...prev.filter((d) => d.docType !== docType),
      { docType, fileName: data.fileName, fileSize: data.fileSize, fileUrl: data.fileUrl },
    ]);
  };

  const handleSaveOrSubmit = async (action: "draft" | "submit") => {
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/mou", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: existingId,
          action,
          sector,
          orgType,
          orgName,
          brandName,
          registrationType,
          taxId,
          address,
          province: "ขอนแก่น",
          district,
          subdistrict,
          postalCode,
          coordName: sameAsRegistrant ? fullName : coordName,
          coordPosition,
          coordPhone: sameAsRegistrant ? phone : coordPhone,
          coordEmail: sameAsRegistrant ? email : coordEmail,
          dynamicDetails,
          documents,
          signatoryName,
          signatoryPosition,
          signatoryEmail,
          signatoryStatus,
          mouAccepted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ส่งคำขอไม่สำเร็จ");
        setSubmitting(false);
        return;
      }
      router.push("/partner/status");
    } catch {
      setError("เกิดข้อผิดพลาด");
      setSubmitting(false);
    }
  };

  const DOC_SLOTS = [
    "หนังสือรับรององค์กร",
    "หนังสือมอบอำนาจ (ถ้ามี)",
    "เอกสารรับรองการประกอบกิจการที่เกี่ยวข้อง",
    "Company Profile / Portfolio (ถ้ามี)",
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F0]">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
        {/* Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-7 h-7 text-amber-500" />
              ลงทะเบียนและขอเข้าร่วม MOU
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              สำหรับผู้จัดงาน โรงแรม สถานที่จัดงาน และหน่วยงานภาครัฐในจังหวัดขอนแก่น
            </p>
          </div>
          {loggedIn && (
            <Link
              href="/partner/status"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              ติดตามสถานะคำขอที่มีอยู่ →
            </Link>
          )}
        </div>

        {/* If already submitted, prevent duplicate MOU submission */}
        {lockedApp ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h2 className="text-xl font-bold text-slate-900">
              บัญชีนี้ได้ยื่นคำขอเข้าร่วม MOU แล้ว ({lockedApp.requestCode})
            </h2>
            <p className="text-sm text-slate-600">
              องค์กร: <strong>{lockedApp.orgName}</strong> · 1 บัญชีสามารถยื่นขอ MOU ได้เพียง 1 ครั้ง
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link
                href="/partner/status"
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-2.5 rounded-xl text-sm"
              >
                ดูสถานะคำขอ MOU
              </Link>
              {lockedApp.status === "ACTIVE" && (
                <Link
                  href="/business"
                  className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold px-6 py-2.5 rounded-xl text-sm"
                >
                  เข้าสู่ Business Dashboard
                </Link>
              )}
            </div>
          </div>
        ) : (
        <>
        {/* 3-Step Progress Bar (when logged in) */}
        {step >= 1 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-3 gap-2">
            {[
              { num: 1, label: "01 ข้อมูลองค์กร" },
              { num: 2, label: "02 เอกสารและ MOU" },
              { num: 3, label: "03 ตรวจสอบและส่ง" },
            ].map((s) => {
              const done = step > s.num;
              const active = step === s.num;
              return (
                <div
                  key={s.num}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold ${
                    done
                      ? "bg-emerald-50 text-emerald-700"
                      : active
                      ? "bg-slate-900 text-white"
                      : "bg-slate-50 text-slate-400"
                  }`}
                >
                  {done && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                  <span className="truncate">{s.label}</span>
                </div>
              );
            })}
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        {/* STEP 0: Account Registration + OTP */}
        {step === 0 && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            {!otpSent ? (
              <form onSubmit={handleRegisterAccount} className="space-y-4">
                <h2 className="text-lg font-bold text-slate-900">สร้างบัญชีพาร์ทเนอร์</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">ชื่อ-นามสกุล *</label>
                    <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">อีเมล *</label>
                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">เบอร์โทรศัพท์ *</label>
                    <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">รหัสผ่าน *</label>
                    <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input type="checkbox" checked={privacyAccepted} onChange={(e) => setPrivacyAccepted(e.target.checked)} required />
                  รับทราบนโยบายความเป็นส่วนตัว (PDPA)
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <Link href="/login" className="text-sm text-slate-600 hover:underline">
                    มีบัญชีอยู่แล้ว? เข้าสู่ระบบ
                  </Link>
                  <button type="submit" className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold px-6 py-2.5 rounded-xl text-sm">
                    สร้างบัญชีและรับ OTP
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-slate-900">ยืนยันอีเมลผ่าน OTP</h2>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  รหัส OTP สำหรับทดสอบระบบ: <strong className="text-base">{demoOtp}</strong>
                </div>
                <input
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="กรอกรหัส OTP 6 หลัก"
                  className="w-full sm:w-64 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-mono"
                />
                <button
                  type="button"
                  onClick={handleVerifyOtp}
                  className="bg-slate-900 text-white font-bold px-6 py-2.5 rounded-xl text-sm"
                >
                  ยืนยัน OTP และกรอกข้อมูลองค์กร
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 1: Org Info + Dynamic Form */}
        {step === 1 && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-3">
                ภาคส่วนและประเภทองค์กร (แยกสิทธิ์ Open API เอกชน / ภาครัฐ)
              </h2>
              <div className="grid sm:grid-cols-2 gap-3 mb-4">
                <button
                  type="button"
                  onClick={() => setSector("PRIVATE")}
                  className={`p-3.5 rounded-2xl border text-left transition ${
                    sector === "PRIVATE"
                      ? "border-amber-400 bg-amber-50/70"
                      : "border-slate-200"
                  }`}
                >
                  <p className="font-bold text-sm text-slate-900">ภาคเอกชน (Private Sector)</p>
                  <p className="text-xs text-slate-500">ผู้จัดงาน โรงแรม สถานที่ ธุรกิจท้องถิ่น</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSector("GOVERNMENT");
                    setOrgType("GOVERNMENT_AGENCY");
                    setRegistrationType("หน่วยงานภาครัฐ");
                  }}
                  className={`p-3.5 rounded-2xl border text-left transition ${
                    sector === "GOVERNMENT"
                      ? "border-teal-500 bg-teal-50/70"
                      : "border-slate-200"
                  }`}
                >
                  <p className="font-bold text-sm text-slate-900">ภาครัฐ (Government Sector)</p>
                  <p className="text-xs text-slate-500">หน่วยงานราชการ อบจ. ททท. สถาบันการศึกษา</p>
                </button>
              </div>

              <label className="block text-xs font-semibold text-slate-600 mb-1">ประเภทองค์กร *</label>
              <select
                value={orgType}
                onChange={(e) => setOrgType(e.target.value as OrgType)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              >
                {ORG_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Section B */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <h3 className="font-bold text-sm text-slate-900">Section B — ข้อมูลองค์กร</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">ชื่อองค์กร *</label>
                  <input value={orgName} onChange={(e) => setOrgName(e.target.value)} required className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">ชื่อแบรนด์ (ถ้ามี)</label>
                  <input value={brandName} onChange={(e) => setBrandName(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">ประเภทการจดทะเบียน</label>
                  <select value={registrationType} onChange={(e) => setRegistrationType(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm">
                    <option>บริษัทจำกัด</option>
                    <option>ห้างหุ้นส่วนจำกัด</option>
                    <option>บุคคลธรรมดา / วิสาหกิจ</option>
                    <option>หน่วยงานภาครัฐ</option>
                    <option>สมาคม / มูลนิธิ</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">เลขทะเบียนนิติบุคคล</label>
                  <input value={taxId} onChange={(e) => setTaxId(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ที่อยู่สำนักงาน *</label>
                <textarea rows={2} value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="อำเภอ" className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                <input value={subdistrict} onChange={(e) => setSubdistrict(e.target.value)} placeholder="ตำบล" className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                <input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="รหัสไปรษณีย์" className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-slate-50" />
              </div>
            </div>

            {/* Section C */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-900">Section C — ผู้ประสานงาน</h3>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input type="checkbox" checked={sameAsRegistrant} onChange={(e) => setSameAsRegistrant(e.target.checked)} />
                  ใช้ข้อมูลเดียวกับผู้ลงทะเบียน
                </label>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input value={sameAsRegistrant ? fullName : coordName} disabled={sameAsRegistrant} onChange={(e) => setCoordName(e.target.value)} placeholder="ชื่อ-นามสกุล" className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm disabled:bg-slate-50" />
                <input value={coordPosition} onChange={(e) => setCoordPosition(e.target.value)} placeholder="ตำแหน่ง" className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                <input value={sameAsRegistrant ? phone : coordPhone} disabled={sameAsRegistrant} onChange={(e) => setCoordPhone(e.target.value)} placeholder="เบอร์โทรศัพท์" className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm disabled:bg-slate-50" />
                <input value={sameAsRegistrant ? email : coordEmail} disabled={sameAsRegistrant} onChange={(e) => setCoordEmail(e.target.value)} placeholder="อีเมล" className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm disabled:bg-slate-50" />
              </div>
            </div>

            {/* Section D Dynamic Form */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <h3 className="font-bold text-sm text-slate-900">
                Section D — ข้อมูลเพิ่มเติมเฉพาะประเภทองค์กร ({ORG_TYPE_OPTIONS.find((o) => o.value === orgType)?.label})
              </h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {orgType === "ORGANIZER" && (
                  <>
                    <input placeholder="ประเภทงานที่เชี่ยวชาญ (เช่น คอนเสิร์ต, งานวิ่ง)" onChange={(e) => setDynamicDetails({ ...dynamicDetails, specialty: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                    <input placeholder="ประสบการณ์ (ปี)" onChange={(e) => setDynamicDetails({ ...dynamicDetails, experienceYears: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                    <input placeholder="ลิงก์ผลงาน (Portfolio URL)" onChange={(e) => setDynamicDetails({ ...dynamicDetails, portfolioUrl: e.target.value })} className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                  </>
                )}
                {orgType === "HOTEL" && (
                  <>
                    <input placeholder="ชื่อโรงแรมที่ต้องการแสดงบนระบบ *" onChange={(e) => setDynamicDetails({ ...dynamicDetails, hotelName: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                    <input placeholder="พิกัด (เช่น 16.4322, 102.8236)" onChange={(e) => setDynamicDetails({ ...dynamicDetails, coordinates: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                    <input placeholder="จำนวนห้องพักทั้งหมด" onChange={(e) => setDynamicDetails({ ...dynamicDetails, roomCount: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                    <input placeholder="ลิงก์ Google Maps / ช่องทางจองตรง" onChange={(e) => setDynamicDetails({ ...dynamicDetails, bookingChannel: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                  </>
                )}
                {orgType === "VENUE" && (
                  <>
                    <input placeholder="ชื่อสถานที่จัดงาน" onChange={(e) => setDynamicDetails({ ...dynamicDetails, venueName: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                    <input placeholder="พิกัด (Lat, Lng)" onChange={(e) => setDynamicDetails({ ...dynamicDetails, coordinates: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                    <input placeholder="ความจุสูงสุด (คน)" onChange={(e) => setDynamicDetails({ ...dynamicDetails, capacity: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                    <input placeholder="จำนวนที่จอดรถ (คัน)" onChange={(e) => setDynamicDetails({ ...dynamicDetails, parking: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                  </>
                )}
                {orgType === "GOVERNMENT_AGENCY" && (
                  <>
                    <input placeholder="หน่วยงานต้นสังกัด / กระทรวง" onChange={(e) => setDynamicDetails({ ...dynamicDetails, parentMinistry: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                    <input placeholder="ภารกิจที่เกี่ยวข้องกับข้อมูลกิจกรรม" onChange={(e) => setDynamicDetails({ ...dynamicDetails, mission: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                  </>
                )}
                {(orgType === "LOCAL_BUSINESS" || orgType === "ASSOCIATION") && (
                  <>
                    <input placeholder="ประเภทธุรกิจ / เครือข่าย" onChange={(e) => setDynamicDetails({ ...dynamicDetails, networkType: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                    <input placeholder="พื้นที่รับผิดชอบ / ช่องทางติดต่อ" onChange={(e) => setDynamicDetails({ ...dynamicDetails, area: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleSaveOrSubmit("draft")}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" /> บันทึกร่าง
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!orgName.trim()) {
                    setError("กรุณากรอกชื่อองค์กร");
                    return;
                  }
                  setError("");
                  setStep(2);
                }}
                className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold px-6 py-2.5 rounded-xl text-sm flex items-center gap-1.5"
              >
                ถัดไป: เอกสารและ MOU <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Documents & Signatory */}
        {step === 2 && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <h2 className="text-lg font-bold text-slate-900">Section A — อัปโหลดเอกสารประกอบ (PDF, JPG, PNG ≤ 10MB)</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {DOC_SLOTS.map((docType) => {
                const uploaded = documents.find((d) => d.docType === docType);
                return (
                  <div key={docType} className="border-2 border-dashed border-slate-200 rounded-2xl p-4 space-y-2">
                    <p className="text-xs font-bold text-slate-700">{docType}</p>
                    {uploaded ? (
                      <div className="flex items-center justify-between bg-emerald-50 p-2.5 rounded-xl text-xs">
                        <span className="flex items-center gap-1.5 text-emerald-800 truncate">
                          <FileText className="w-4 h-4 shrink-0" />
                          {uploaded.fileName}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDocuments((prev) => prev.filter((d) => d.docType !== docType))}
                          className="text-rose-600 ml-2"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center gap-2 py-4 cursor-pointer text-xs text-slate-500 hover:text-amber-600">
                        <Upload className="w-4 h-4" />
                        คลิกเพื่อเลือกไฟล์อัปโหลด
                        <input
                          type="file"
                          className="hidden"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleFileUpload(docType, f);
                          }}
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-100">
              <h3 className="font-bold text-sm text-slate-900">Section B — ผู้มีอำนาจลงนาม MOU</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                <input value={signatoryName} onChange={(e) => setSignatoryName(e.target.value)} placeholder="ชื่อ-นามสกุล ผู้ลงนาม" className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                <input value={signatoryPosition} onChange={(e) => setSignatoryPosition(e.target.value)} placeholder="ตำแหน่ง" className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                <input value={signatoryEmail} onChange={(e) => setSignatoryEmail(e.target.value)} placeholder="อีเมลสำหรับรับเอกสาร MOU" className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                <select value={signatoryStatus} onChange={(e) => setSignatoryStatus(e.target.value)} className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm">
                  <option>กรรมการผู้มีอำนาจลงนาม</option>
                  <option>ผู้รับมอบอำนาจ</option>
                  <option>หัวหน้าส่วนราชการ</option>
                </select>
              </div>
              <label className="flex items-start gap-2.5 text-xs text-slate-700 pt-2">
                <input type="checkbox" checked={mouAccepted} onChange={(e) => setMouAccepted(e.target.checked)} className="mt-0.5" />
                <span>
                  ข้าพเจ้ายอมรับเงื่อนไขบันทึกความร่วมมือ (MOU) ในการแลกเปลี่ยนข้อมูลกิจกรรม/โรงแรมอย่างโปร่งใส
                  และรับทราบนโยบายการใช้ Open API ของแพลตฟอร์ม KKisNow
                </span>
              </label>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button type="button" onClick={() => setStep(1)} className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold flex items-center gap-1.5">
                <ArrowLeft className="w-4 h-4" /> ย้อนกลับ
              </button>
              <button type="button" onClick={() => setStep(3)} className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold px-6 py-2.5 rounded-xl text-sm flex items-center gap-1.5">
                ถัดไป: ตรวจสอบและส่ง <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: 4 Summary Cards + Confirmation Modal */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-600">01 ข้อมูลองค์กร</span>
                  <button type="button" onClick={() => setStep(1)} className="text-xs text-blue-600 hover:underline">แก้ไข</button>
                </div>
                <p className="font-bold text-slate-900">{orgName}</p>
                <p className="text-xs text-slate-600">ภาคส่วน: {sector === "GOVERNMENT" ? "ภาครัฐ" : "ภาคเอกชน"} · {orgType}</p>
                <p className="text-xs text-slate-500">{address} อ.{district} จ.ขอนแก่น {postalCode}</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-600">02 ข้อมูลผู้รับผิดชอบ</span>
                  <button type="button" onClick={() => setStep(2)} className="text-xs text-blue-600 hover:underline">แก้ไข</button>
                </div>
                <p className="text-sm font-semibold text-slate-900">ผู้ประสานงาน: {sameAsRegistrant ? fullName : coordName}</p>
                <p className="text-xs text-slate-600">ผู้ลงนาม: {signatoryName || "-"} ({signatoryPosition || "-"})</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-600">03 เอกสารประกอบ</span>
                  <button type="button" onClick={() => setStep(2)} className="text-xs text-blue-600 hover:underline">แก้ไข</button>
                </div>
                <p className="text-xs text-slate-600">อัปโหลดแล้ว {documents.length} ไฟล์</p>
                <ul className="text-xs text-slate-500 space-y-1">
                  {documents.map((d) => <li key={d.docType}>• {d.docType}: {d.fileName}</li>)}
                </ul>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                <span className="text-xs font-bold text-amber-600">04 ข้อตกลง MOU</span>
                <p className="text-sm font-semibold text-emerald-700 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  {mouAccepted ? "รับทราบข้อตกลง MOU แล้ว" : "ยังไม่ได้ติ๊กรับทราบข้อตกลง"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => setStep(2)} className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold">
                ย้อนกลับ
              </button>
              <div className="flex gap-3">
                <button type="button" onClick={() => handleSaveOrSubmit("draft")} className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold">
                  บันทึกร่าง
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold px-6 py-2.5 rounded-xl text-sm"
                >
                  ส่งคำขอเข้าร่วม MOU
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Confirmation Modal */}
        {confirmOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <h3 className="text-lg font-bold text-slate-900">ยืนยันการส่งคำขอเข้าร่วม MOU?</h3>
              <p className="text-sm text-slate-600">
                ข้อมูลของคุณจะถูกส่งให้เจ้าหน้าที่ตรวจสอบและพิจารณาการเข้าร่วมเครือข่าย KKisNow
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setConfirmOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">
                  ยกเลิก
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSaveOrSubmit("submit")}
                  className="bg-slate-900 text-white px-5 py-2 rounded-xl text-sm font-bold"
                >
                  {submitting ? "กำลังส่ง..." : "ยืนยันการส่ง"}
                </button>
              </div>
            </div>
          </div>
        )}
        </>
        )}
      </div>
    </div>
  );
}
