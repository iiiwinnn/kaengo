"use client";

import React, { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { FileText, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";

interface ApplicationDetail {
  id: string;
  requestCode: string;
  status: string;
  sector: string;
  orgType: string;
  orgName: string;
  brandName: string | null;
  registrationType: string | null;
  taxId: string | null;
  address: string | null;
  district: string | null;
  coordName: string | null;
  coordPosition: string | null;
  coordPhone: string | null;
  coordEmail: string | null;
  signatoryName: string | null;
  signatoryPosition: string | null;
  signatoryEmail: string | null;
  dynamicDetailsJson: string;
  checklistJson: string;
  adminNote: string | null;
  documents: Array<{ id: string; docType: string; fileName: string; fileUrl: string }>;
  reviewLogs: Array<{ id: string; actorName: string; action: string; note: string | null; createdAt: string }>;
}

const CHECKLIST_ITEMS = [
  { key: "orgIdentity", label: "ตรวจสอบตัวตนองค์กรแล้ว" },
  { key: "noDuplicate", label: "ตรวจสอบว่าไม่มีข้อมูลซ้ำ" },
  { key: "docsComplete", label: "ตรวจสอบเอกสารครบถ้วน" },
  { key: "signatoryVerified", label: "ตรวจสอบผู้มีอำนาจลงนาม" },
  { key: "contactVerified", label: "ตรวจสอบช่องทางติดต่อ" },
  { key: "rightsVerified", label: "ตรวจสอบสิทธิการใช้งานที่ขอ" },
];

export default function AdminMouReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [app, setApp] = useState<ApplicationDetail | null>(null);
  const [checklist, setChecklist] = useState<Record<string, boolean>>({});
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/mou/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.application) {
          setApp(d.application);
          try {
            setChecklist(JSON.parse(d.application.checklistJson));
          } catch {}
          setAdminNote(d.application.adminNote || "");
        }
      });
  }, [id]);

  const submitDecision = async (decision: "APPROVE" | "REVISION" | "REJECT") => {
    setSaving(true);
    const res = await fetch(`/api/admin/mou/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision,
        checklist,
        adminNote,
        revisionReason: decision !== "APPROVE" ? adminNote || "กรุณาตรวจสอบข้อมูลเพิ่มเติม" : undefined,
      }),
    });
    setSaving(false);
    if (res.ok) {
      router.push("/admin/mou");
    }
  };

  if (!app) {
    return (
      <AdminShell>
        <div className="bg-white rounded-3xl p-10 text-center text-sm text-slate-500">กำลังโหลดรายละเอียดคำขอ...</div>
      </AdminShell>
    );
  }

  let dynamicObj: Record<string, string> = {};
  try {
    dynamicObj = JSON.parse(app.dynamicDetailsJson);
  } catch {}

  return (
    <AdminShell>
      {/* 65% Left / 35% Right Layout matching mou tab */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left 65% (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <span className="text-xs font-mono font-bold text-amber-600">{app.requestCode}</span>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">{app.orgName}</h1>
            <p className="text-xs text-slate-500 mt-1">
              ภาคส่วน: {app.sector} · ประเภท: {app.orgType} · {app.registrationType}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs font-bold text-slate-400">เลขทะเบียน / ที่อยู่</p>
              <p className="text-slate-700 mt-1">{app.taxId || "-"}</p>
              <p className="text-slate-600 text-xs mt-0.5">{app.address} อ.{app.district}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400">ผู้ประสานงาน</p>
              <p className="text-slate-800 font-semibold mt-1">{app.coordName}</p>
              <p className="text-slate-500 text-xs">{app.coordPhone} · {app.coordEmail}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400">ผู้มีอำนาจลงนาม</p>
              <p className="text-slate-800 font-semibold mt-1">{app.signatoryName || "-"}</p>
              <p className="text-slate-500 text-xs">{app.signatoryPosition} · {app.signatoryEmail}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400">ข้อมูลเพิ่มเติมตามประเภทธุรกิจ</p>
              <div className="text-xs text-slate-600 mt-1 space-y-0.5">
                {Object.entries(dynamicObj).map(([k, v]) => (
                  <p key={k}><strong>{k}:</strong> {v}</p>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-2">
            <h2 className="font-bold text-sm text-slate-900">เอกสารแนบ ({app.documents.length})</h2>
            {app.documents.map((doc) => (
              <a
                key={doc.id}
                href={doc.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs"
              >
                <span className="flex items-center gap-2 font-medium text-slate-800">
                  <FileText className="w-4 h-4 text-blue-600" />
                  {doc.docType}: {doc.fileName}
                </span>
                <span className="text-blue-600 font-semibold">Preview →</span>
              </a>
            ))}
          </div>
        </div>

        {/* Right 35% (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase">Checklist ของเจ้าหน้าที่ (6 ข้อ)</p>
            <div className="mt-3 space-y-2.5">
              {CHECKLIST_ITEMS.map((item) => (
                <label key={item.key} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(checklist[item.key])}
                    onChange={(e) => setChecklist({ ...checklist, [item.key]: e.target.checked })}
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">หมายเหตุ / เหตุผล</label>
            <textarea
              rows={3}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="ระบุข้อความแจ้งผู้สมัคร (ถ้าขอแก้ไขหรือไม่อนุมัติ)"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <div className="space-y-2 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => submitDecision("APPROVE")}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              ผ่านการพิจารณา (ส่งลงนาม MOU)
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => submitDecision("REVISION")}
              className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-2.5 rounded-xl text-sm flex items-center justify-center gap-1.5"
            >
              <AlertTriangle className="w-4 h-4" />
              ขอข้อมูลเพิ่มเติม
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => submitDecision("REJECT")}
              className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-xl text-sm flex items-center justify-center gap-1.5"
            >
              <XCircle className="w-4 h-4" />
              ไม่อนุมัติ
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-2">
            <p className="text-xs font-bold text-slate-400">ประวัติการดำเนินการ</p>
            {app.reviewLogs.map((log) => (
              <div key={log.id} className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl">
                <p className="font-semibold text-slate-800">{log.action} · {log.actorName}</p>
                {log.note && <p className="text-slate-500 mt-0.5">{log.note}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
