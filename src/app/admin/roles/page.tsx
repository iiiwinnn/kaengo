"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { ShieldPlus, Save, Trash2 } from "lucide-react";

interface PermissionDef {
  key: string;
  label: string;
  group: string;
  description: string;
}

interface RoleRow {
  id: string;
  name: string;
  slug: string;
  color: string;
  description: string;
  isSystem: boolean;
  permissions: string;
  _count: { users: number };
}

export default function AdminRolesPage() {
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [catalog, setCatalog] = useState<PermissionDef[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [editPerms, setEditPerms] = useState<string[]>([]);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("#0F172A");

  // Create new role form
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleColor, setNewRoleColor] = useState("#7C3AED");
  const [newRoleDesc, setNewRoleDesc] = useState("");

  const load = () => {
    fetch("/api/admin/roles")
      .then((r) => (r.ok ? r.json() : { roles: [], permissionCatalog: [] }))
      .then((d) => {
        setRoles(d.roles || []);
        setCatalog(d.permissionCatalog || []);
        if (d.roles?.length && !selectedRoleId) {
          selectRole(d.roles[0]);
        }
      });
  };

  useEffect(() => {
    load();
  }, []);

  const selectRole = (r: RoleRow) => {
    setSelectedRoleId(r.id);
    setEditName(r.name);
    setEditColor(r.color);
    try {
      setEditPerms(JSON.parse(r.permissions));
    } catch {
      setEditPerms([]);
    }
  };

  const togglePerm = (key: string) => {
    setEditPerms((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const saveRole = async () => {
    const res = await fetch("/api/admin/roles", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: selectedRoleId,
        name: editName,
        color: editColor,
        permissions: editPerms,
      }),
    });
    if (res.ok) {
      alert("บันทึกยศและสิทธิ์เรียบร้อย!");
      load();
    }
  };

  const createRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newRoleName,
        color: newRoleColor,
        description: newRoleDesc,
        permissions: ["events:read", "admin:access"],
      }),
    });
    if (res.ok) {
      setNewRoleName("");
      setNewRoleDesc("");
      load();
    }
  };

  const deleteRole = async (id: string) => {
    if (!confirm("ต้องการลบยศนี้หรือไม่?")) return;
    await fetch(`/api/admin/roles?id=${id}`, { method: "DELETE" });
    setSelectedRoleId("");
    load();
  };

  const selectedRole = roles.find((r) => r.id === selectedRoleId);
  const groups = Array.from(new Set(catalog.map((p) => p.group)));

  return (
    <AdminShell>
      {/* Create Custom Role */}
      <form onSubmit={createRole} className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <ShieldPlus className="w-5 h-5 text-amber-500" />
          เพิ่มยศใหม่ & จัดการสิทธิ์ (Dynamic RBAC)
        </h1>
        <div className="grid sm:grid-cols-12 gap-3 items-center">
          <input
            required
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value)}
            placeholder="ชื่อยศใหม่ (เช่น ผู้ตรวจข้อมูลอำเภอ)"
            className="sm:col-span-5 px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <input
            value={newRoleDesc}
            onChange={(e) => setNewRoleDesc(e.target.value)}
            placeholder="คำอธิบายยศ"
            className="sm:col-span-4 px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <input
            type="color"
            value={newRoleColor}
            onChange={(e) => setNewRoleColor(e.target.value)}
            className="sm:col-span-1 w-full h-10 rounded-xl border border-slate-200 cursor-pointer"
          />
          <button
            type="submit"
            className="sm:col-span-2 bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold py-2.5 rounded-xl text-sm"
          >
            + เพิ่มยศ
          </button>
        </div>
      </form>

      {/* Role List + Permission Matrix */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-4 space-y-2">
          <p className="text-xs font-bold text-slate-400 px-2">ยศทั้งหมดในระบบ ({roles.length})</p>
          {roles.map((r) => (
            <div
              key={r.id}
              onClick={() => selectRole(r)}
              className={`p-3 rounded-2xl border cursor-pointer transition flex items-center justify-between ${
                selectedRoleId === r.id
                  ? "border-slate-900 bg-slate-50"
                  : "border-slate-100 hover:border-slate-300"
              }`}
            >
              <div>
                <span
                  className="inline-block text-[11px] font-bold text-white px-2.5 py-0.5 rounded-full"
                  style={{ backgroundColor: r.color }}
                >
                  {r.name}
                </span>
                <p className="text-[11px] text-slate-500 mt-1">สมาชิก {r._count.users} คน</p>
              </div>
              {!r.isSystem && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteRole(r.id);
                  }}
                  className="text-rose-500 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
          {selectedRole ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="font-bold text-lg text-slate-900 border border-slate-200 rounded-xl px-3 py-1"
                  />
                  <input
                    type="color"
                    value={editColor}
                    onChange={(e) => setEditColor(e.target.value)}
                    className="w-9 h-9 rounded-lg border border-slate-200 cursor-pointer"
                  />
                </div>
                <button
                  type="button"
                  onClick={saveRole}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-5 py-2 rounded-xl text-sm flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4 text-amber-400" /> บันทึกสิทธิ์
                </button>
              </div>

              {editPerms.includes("*") ? (
                <div className="p-4 rounded-2xl bg-slate-900 text-white text-sm">
                  ยศนี้มีสิทธิ์สูงสุด (<code className="text-amber-400">*</code> All Permissions) ครบทุกโมดูล
                </div>
              ) : (
                <div className="space-y-5">
                  {groups.map((g) => (
                    <div key={g} className="space-y-2">
                      <h3 className="text-xs font-bold text-slate-400 uppercase">{g}</h3>
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {catalog
                          .filter((p) => p.group === g)
                          .map((p) => (
                            <label
                              key={p.key}
                              className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={editPerms.includes(p.key)}
                                onChange={() => togglePerm(p.key)}
                                className="mt-0.5 rounded border-slate-300 text-emerald-600"
                              />
                              <div>
                                <p className="text-xs font-bold text-slate-800">{p.label}</p>
                                <p className="text-[11px] text-slate-500">{p.description}</p>
                              </div>
                            </label>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-500">เลือกยศทางซ้ายเพื่อแก้ไขสิทธิ์</p>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
