export interface PermissionDef {
  key: string;
  label: string;
  group: string;
  description: string;
}

export const ALL_PERMISSIONS: PermissionDef[] = [
  { key: "events:read", label: "ดูกิจกรรมทั้งหมด", group: "กิจกรรม", description: "เข้าถึงข้อมูลกิจกรรมรวมถึง Draft" },
  { key: "events:create", label: "สร้าง/เสนอจัดกิจกรรม", group: "กิจกรรม", description: "เพิ่มกิจกรรมใหม่เข้าสู่ระบบ" },
  { key: "events:edit", label: "แก้ไขกิจกรรม", group: "กิจกรรม", description: "แก้ไขรายละเอียดและรูปภาพกิจกรรม" },
  { key: "events:delete", label: "ลบกิจกรรม", group: "กิจกรรม", description: "ลบหรือซ่อนกิจกรรมออกจากระบบ" },
  { key: "events:import", label: "ดึงข้อมูลจากเว็บอื่น", group: "ดึงข้อมูล & ตรวจซ้ำ", description: "ใช้ URL Scraper และนำเข้า CSV/JSON" },
  { key: "duplicates:resolve", label: "ตรวจและรวมข้อมูลซ้ำ", group: "ดึงข้อมูล & ตรวจซ้ำ", description: "ตรวจสอบและ Merge/แยก ข้อมูลซ้ำซ้อน" },
  { key: "mou:review", label: "พิจารณาคำขอ MOU", group: "MOU & พาร์ทเนอร์", description: "ตรวจสอบ อนุมัติ ขอแก้ไข หรือปฏิเสธ MOU" },
  { key: "hotels:manage", label: "จัดการข้อมูลโรงแรม", group: "โรงแรม", description: "แก้ไขข้อมูลห้องพัก ราคา และโปรโมชัน" },
  { key: "hotels:verify", label: "อนุมัติ Verified Partner", group: "โรงแรม", description: "เปิด-ปิดสถานะ Verified Partner Hotel" },
  { key: "apikeys:manage", label: "สร้าง/จัดการ API Key", group: "Open API", description: "ออกและเพิกถอน API Key ของตนเอง" },
  { key: "api:tier_private", label: "Open API ระดับเอกชน", group: "Open API", description: "เข้าถึงข้อมูลวิเคราะห์ความหนาแน่น & ที่พัก" },
  { key: "api:tier_government", label: "Open API ระดับภาครัฐ", group: "Open API", description: "เข้าถึงข้อมูลระดับจังหวัด & Export รายงาน" },
  { key: "users:manage", label: "จัดการสมาชิก & เปลี่ยนยศ", group: "ระบบหลังบ้าน & ยศ", description: "แก้ไขบัญชีผู้ใช้และเปลี่ยนยศสมาชิก" },
  { key: "roles:manage", label: "เพิ่มยศ & แก้สิทธิ์ (RBAC)", group: "ระบบหลังบ้าน & ยศ", description: "สร้างยศใหม่และปรับสิทธิ์รายโมดูล" },
  { key: "admin:access", label: "เข้าสู่ระบบหลังบ้าน", group: "ระบบหลังบ้าน & ยศ", description: "เข้าใช้งานหน้า /admin" },
];

export function parsePermissions(jsonStr: string | null | undefined): string[] {
  if (!jsonStr) return [];
  try {
    const parsed = JSON.parse(jsonStr);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function hasPermission(userPermissions: string[], required: string): boolean {
  if (userPermissions.includes("*")) return true;
  return userPermissions.includes(required);
}
