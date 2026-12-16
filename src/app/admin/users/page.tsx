"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";

interface UserRow {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  roleId: string;
  role: { id: string; name: string; color: string };
}

interface RoleOption {
  id: string;
  name: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);

  const load = () => {
    fetch("/api/admin/users")
      .then((r) => (r.ok ? r.json() : { users: [], roles: [] }))
      .then((d) => {
        setUsers(d.users || []);
        setRoles(d.roles || []);
      });
  };

  useEffect(() => {
    load();
  }, []);

  const changeRole = async (userId: string, roleId: string, fullName: string) => {
    const res = await fetch("/api/admin/users", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, roleId, fullName }),
    });
    if (res.ok) {
      load();
    }
  };

  return (
    <AdminShell>
      <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">จัดการสมาชิก & ปรับเปลี่ยนยศ</h1>
          <p className="text-xs text-slate-500">
            เปลี่ยนยศให้ผู้ใช้งานเพื่อปรับสิทธิ์การเข้าถึงระบบหลังบ้านและ Open API ทันที
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-3 px-2">ชื่อ-นามสกุล</th>
                <th className="py-3 px-2">อีเมล</th>
                <th className="py-3 px-2">ยศปัจจุบัน</th>
                <th className="py-3 px-2">เปลี่ยนยศ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-2 font-semibold text-slate-900">{u.fullName}</td>
                  <td className="py-3 px-2 text-xs text-slate-600">{u.email}</td>
                  <td className="py-3 px-2">
                    <span
                      className="inline-block text-[11px] font-bold text-white px-2.5 py-0.5 rounded-full"
                      style={{ backgroundColor: u.role.color }}
                    >
                      {u.role.name}
                    </span>
                  </td>
                  <td className="py-3 px-2">
                    <select
                      value={u.roleId}
                      onChange={(e) => changeRole(u.id, e.target.value, u.fullName)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
