export type OrgType =
  | "ORGANIZER"
  | "HOTEL"
  | "VENUE"
  | "LOCAL_BUSINESS"
  | "ASSOCIATION"
  | "GOVERNMENT_AGENCY";

export interface DynamicFieldDef {
  key: string;
  label: string;
  placeholder: string;
  required?: boolean;
  fullWidth?: boolean;
  type?: "text" | "url" | "textarea" | "number";
}

export interface OrgTypeConfig {
  value: OrgType;
  label: string;
  defaultSector: "PRIVATE" | "GOVERNMENT";
  benefitTitle: string;
  benefitDesc: string;
  showStandardOrgSection: boolean;
  showTaxId: boolean;
  fields: DynamicFieldDef[];
  documents: string[];
  mouTermsTitle: string;
  mouTermsText: string;
}

export const ORG_TYPE_CONFIGS: Record<OrgType, OrgTypeConfig> = {
  ORGANIZER: {
    value: "ORGANIZER",
    label: "ผู้จัดงาน (Event Organizer)",
    defaultSector: "PRIVATE",
    benefitTitle: "สิทธิประโยชน์: Open API (Private Tier) + วิเคราะห์ช่วงจัดงาน",
    benefitDesc: "รับ API Key สำหรับดึงข้อมูลกิจกรรมในขอนแก่นและเครื่องมือเช็กวันจัดงานชนกัน",
    showStandardOrgSection: true,
    showTaxId: true,
    fields: [
      { key: "specialty", label: "ประเภทงานที่จัดประจำ *", placeholder: "เช่น คอนเสิร์ต, งานวิ่ง, เทศกาลอาหาร", required: true },
      { key: "experienceYears", label: "ประสบการณ์จัดงาน (ปี)", placeholder: "เช่น 5 ปี" },
      { key: "portfolioUrl", label: "ลิงก์ผลงาน / เพจผู้จัดงาน", placeholder: "https://facebook.com/...", fullWidth: true, type: "url" },
      { key: "apiPurpose", label: "วัตถุประสงค์การขอใช้ Open API *", placeholder: "ระบุแนวทางการนำข้อมูลไปวิเคราะห์ช่วงจัดงาน", fullWidth: true, type: "textarea", required: true },
    ],
    documents: [
      "หนังสือรับรองนิติบุคคล / ทะเบียนพาณิชย์",
      "สำเนาบัตรประจำตัวผู้ประสานงาน",
      "Company Profile / ผลงานที่ผ่านมา (ถ้ามี)",
    ],
    mouTermsTitle: "ข้อตกลงความร่วมมือสำหรับผู้จัดงาน (Private Organizer MOU)",
    mouTermsText:
      "ผู้จัดงานตกลงส่งข้อมูลกิจกรรมที่จัดในจังหวัดขอนแก่นเข้าสู่ศูนย์กลาง KAEN GO อย่างถูกต้อง เพื่อแลกกับสิทธิ์การใช้ Open API (Private Tier) สำหรับวิเคราะห์ช่วงเวลาจัดงานและพื้นที่เป้าหมาย",
  },
  HOTEL: {
    value: "HOTEL",
    label: "โรงแรม / ที่พัก (Partner Hotel)",
    defaultSector: "PRIVATE",
    benefitTitle: "สิทธิประโยชน์: ป้าย ✓ Verified Partner Hotel + ลิงก์ Google Maps ใกล้งาน",
    benefitDesc: "แสดงการ์ดโรงแรมพร้อมช่วงราคาห้องพักบนหน้ารายละเอียดกิจกรรมที่อยู่ใกล้เคียงและกดเปิด Google Maps ได้ทันที",
    showStandardOrgSection: false,
    showTaxId: false,
    fields: [
      { key: "hotelName", label: "ชื่อโรงแรม / ที่พัก *", placeholder: "เช่น โรงแรมขอนแก่น ริเวอร์วิว", fullWidth: true, required: true },
      { key: "hotelAddress", label: "ที่อยู่โรงแรม *", placeholder: "เลขที่ ถนน ตำบล อำเภอ จังหวัดขอนแก่น", fullWidth: true, type: "textarea", required: true },
      { key: "googleMapsUrl", label: "ลิงก์ Google Maps ของโรงแรม *", placeholder: "https://maps.google.com/...", fullWidth: true, type: "url", required: true },
      { key: "priceMin", label: "ราคาห้องพักต่ำสุด (บาท/คืน) *", placeholder: "เช่น 890", type: "number", required: true },
      { key: "priceMax", label: "ราคาห้องพักสูงสุด (บาท/คืน) *", placeholder: "เช่น 1800", type: "number", required: true },
      { key: "imageUrl", label: "ลิงก์รูปภาพจริงของโรงแรม (ถ้ามี)", placeholder: "https://... (หรืออัปโหลดเพิ่มได้ใน Business Dashboard)", fullWidth: true, type: "url" },
    ],
    documents: [
      "ใบอนุญาตประกอบธุรกิจโรงแรม / หนังสือรับรองกิจการ",
    ],
    mouTermsTitle: "ข้อตกลงความร่วมมือสำหรับโรงแรม (Partner Hotel MOU)",
    mouTermsText:
      "โรงแรมตกลงเปิดเผยข้อมูลชื่อ ที่อยู่ ลิงก์ Google Maps ช่วงราคาห้องพัก และส่งรายงานจำนวนผู้เข้าพักในแต่ละเดือนของปีในระบบหลังผ่าน MOU เพื่อรับสิทธิ์แสดงป้าย ✓ Verified Partner Hotel ในหน้ารายละเอียดกิจกรรมใกล้เคียง",
  },
  VENUE: {
    value: "VENUE",
    label: "สถานที่จัดงาน (Venue)",
    defaultSector: "PRIVATE",
    benefitTitle: "สิทธิประโยชน์: แนะนำเป็นสถานที่จัดงานพันธมิตรในระบบวางแผน",
    benefitDesc: "ผู้จัดงานสามารถค้นหาความจุและที่จอดรถของสถานที่ของคุณได้โดยตรง",
    showStandardOrgSection: true,
    showTaxId: true,
    fields: [
      { key: "venueName", label: "ชื่อสถานที่จัดงาน *", placeholder: "เช่น ศูนย์ประชุมขอนแก่น", required: true },
      { key: "googleMapsUrl", label: "ลิงก์ Google Maps *", placeholder: "https://maps.google.com/...", type: "url", required: true },
      { key: "capacity", label: "ความจุสูงสุด (คน) *", placeholder: "เช่น 2000", type: "number", required: true },
      { key: "parking", label: "จำนวนที่จอดรถ (คัน)", placeholder: "เช่น 350", type: "number" },
    ],
    documents: [
      "หนังสือรับรององค์กร / เอกสารสิทธิ์สถานที่",
    ],
    mouTermsTitle: "ข้อตกลงความร่วมมือสำหรับสถานที่จัดงาน (Venue Partner MOU)",
    mouTermsText:
      "ผู้ดูแลสถานที่ตกลงเปิดเผยข้อมูลความจุ พิกัด และสิ่งอำนวยความสะดวกเพื่อสนับสนุนการวางแผนจัดงานในจังหวัดขอนแก่น",
  },
  LOCAL_BUSINESS: {
    value: "LOCAL_BUSINESS",
    label: "ธุรกิจท้องถิ่น",
    defaultSector: "PRIVATE",
    benefitTitle: "สิทธิประโยชน์: เชื่อมโยงธุรกิจท้องถิ่นร่วมกับปฏิทินกิจกรรมจังหวัด",
    benefitDesc: "เพิ่มการมองเห็นร้านค้า/บริการท้องถิ่นในพื้นที่จัดงาน",
    showStandardOrgSection: true,
    showTaxId: false,
    fields: [
      { key: "brandName", label: "ชื่อร้าน / แบรนด์ *", placeholder: "เช่น คาเฟ่ดอกคูน ขอนแก่น", required: true },
      { key: "businessCategory", label: "ประเภทสินค้า / บริการ *", placeholder: "เช่น อาหาร, ของฝาก, เช่ารถ", required: true },
      { key: "googleMapsUrl", label: "ลิงก์ Google Maps", placeholder: "https://maps.google.com/...", type: "url" },
      { key: "contactChannel", label: "ช่องทางติดต่อ (Line / Facebook / โทร)", placeholder: "Line @... หรือ 08x-xxx-xxxx" },
    ],
    documents: [
      "ทะเบียนพาณิชย์ / หนังสือรับรองธุรกิจ",
    ],
    mouTermsTitle: "ข้อตกลงความร่วมมือเครือข่ายธุรกิจท้องถิ่น",
    mouTermsText:
      "ผู้ประกอบการตกลงให้ข้อมูลร้านค้าและบริการที่ถูกต้องเพื่อร่วมเป็นเครือข่ายสนับสนุนการท่องเที่ยวและอีเวนต์ในจังหวัดขอนแก่น",
  },
  ASSOCIATION: {
    value: "ASSOCIATION",
    label: "สมาคม / หอการค้า / เครือข่าย",
    defaultSector: "PRIVATE",
    benefitTitle: "สิทธิประโยชน์: เชื่อมโยงข้อมูลกิจกรรมของสมาชิกในเครือข่าย",
    benefitDesc: "รับสิทธิ์ประสานงานปฏิทินกิจกรรมร่วมกับภาคธุรกิจจังหวัดขอนแก่น",
    showStandardOrgSection: true,
    showTaxId: false,
    fields: [
      { key: "networkScope", label: "ขอบเขตพื้นที่ / กลุ่มสมาชิก *", placeholder: "เช่น ผู้ประกอบการ 26 อำเภอ จ.ขอนแก่น", required: true },
      { key: "memberCount", label: "จำนวนสมาชิกโดยประมาณ", placeholder: "เช่น 150 ราย" },
      { key: "websiteUrl", label: "เว็บไซต์ / เพจทางการ", placeholder: "https://...", fullWidth: true, type: "url" },
    ],
    documents: [
      "หนังสือรับรองการจดทะเบียนสมาคม",
      "หนังสือมอบอำนาจ (ถ้ามี)",
    ],
    mouTermsTitle: "ข้อตกลงความร่วมมือระดับสมาคมและเครือข่าย",
    mouTermsText:
      "สมาคม/เครือข่ายตกลงร่วมแลกเปลี่ยนข้อมูลกิจกรรมสำคัญของสมาชิกเพื่อลดการจัดงานซ้ำซ้อนและส่งเสริมเศรษฐกิจจังหวัดขอนแก่น",
  },
  GOVERNMENT_AGENCY: {
    value: "GOVERNMENT_AGENCY",
    label: "หน่วยงานภาครัฐ",
    defaultSector: "GOVERNMENT",
    benefitTitle: "สิทธิประโยชน์: Open API (Government Tier) + รายงานภาพรวมจังหวัด & Export CSV",
    benefitDesc: "เข้าถึงข้อมูลเชิงนโยบายรายอำเภอ อำเภอที่ยังไม่มีกิจกรรม และดาวน์โหลดรายงาน CSV",
    showStandardOrgSection: true,
    showTaxId: false,
    fields: [
      { key: "parentMinistry", label: "กระทรวง / หน่วยงานต้นสังกัด *", placeholder: "เช่น กระทรวงการท่องเที่ยวและกีฬา / อบจ.ขอนแก่น", required: true },
      { key: "agencyCode", label: "รหัสหน่วยงาน", placeholder: "เช่น KK-GOV-01" },
      { key: "govPurpose", label: "วัตถุประสงค์การใช้ข้อมูลระดับจังหวัด (Gov Tier) *", placeholder: "ระบุภารกิจหรือการนำไปใช้ประกอบแผนพัฒนาจังหวัด", fullWidth: true, type: "textarea", required: true },
    ],
    documents: [
      "หนังสือราชการขอเข้าร่วมเชื่อมโยงข้อมูล",
      "คำสั่งมอบหมายผู้ประสานงาน",
    ],
    mouTermsTitle: "ข้อตกลงความร่วมมือภาครัฐ (Government Open Data MOU)",
    mouTermsText:
      "หน่วยงานภาครัฐตกลงใช้ข้อมูล Open API ระดับ Government Tier เพื่อการวางแผนและส่งเสริมกิจกรรมในจังหวัดขอนแก่นตามระเบียบข้อมูลเปิดภาครัฐ",
  },
};
