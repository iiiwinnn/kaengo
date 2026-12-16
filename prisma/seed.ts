import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

function hashKey(raw: string) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

async function main() {
  console.log("Seeding KKisNow (ขอนแก่น อีเวนต์) database...");

  // 1. Seed Roles (Dynamic RBAC)
  const rolesData = [
    {
      name: "Super Admin",
      slug: "super-admin",
      color: "#0F172A",
      description: "ผู้ดูแลระบบสูงสุด สามารถจัดการทุกโมดูล ยศ และสิทธิ์ทั้งหมด",
      isSystem: true,
      permissions: JSON.stringify(["*"]),
    },
    {
      name: "เจ้าหน้าที่ตรวจสอบ MOU",
      slug: "mou-officer",
      color: "#2563EB",
      description: "ตรวจสอบคำขอ MOU อนุมัติ Verified Partner และจัดการข้อมูลซ้ำซ้อน",
      isSystem: true,
      permissions: JSON.stringify([
        "admin:access",
        "events:read",
        "events:edit",
        "events:import",
        "duplicates:resolve",
        "mou:review",
        "hotels:manage",
        "hotels:verify",
      ]),
    },
    {
      name: "พาร์ทเนอร์ภาครัฐ (Government MOU)",
      slug: "partner-government",
      color: "#0D9488",
      description: "หน่วยงานภาครัฐที่ผ่าน MOU ได้รับสิทธิ์ Open API ระดับภาครัฐและรายงานจังหวัด",
      isSystem: true,
      permissions: JSON.stringify([
        "events:read",
        "events:create",
        "apikeys:manage",
        "api:tier_private",
        "api:tier_government",
      ]),
    },
    {
      name: "พาร์ทเนอร์ภาคเอกชน (Private MOU)",
      slug: "partner-private",
      color: "#D97706",
      description: "ผู้จัดงานภาคเอกชนที่ผ่าน MOU ได้รับสิทธิ์ Open API วิเคราะห์ช่วงจัดงาน",
      isSystem: true,
      permissions: JSON.stringify([
        "events:read",
        "events:create",
        "apikeys:manage",
        "api:tier_private",
      ]),
    },
    {
      name: "โรงแรมพาร์ทเนอร์ (Partner Hotel)",
      slug: "partner-hotel",
      color: "#10B981",
      description: "โรงแรมที่เปิดเผยข้อมูลและผ่าน MOU ได้แสดงป้าย Verified Partner",
      isSystem: true,
      permissions: JSON.stringify(["events:read", "hotels:manage"]),
    },
    {
      name: "สมาชิกทั่วไป",
      slug: "member",
      color: "#64748B",
      description: "ผู้ใช้งานทั่วไปที่เข้าสู่ระบบเพื่อติดตามคำขอหรือบันทึกกิจกรรม",
      isSystem: true,
      permissions: JSON.stringify(["events:read"]),
    },
  ];

  const rolesMap: Record<string, string> = {};
  for (const r of rolesData) {
    const role = await prisma.role.upsert({
      where: { slug: r.slug },
      update: { name: r.name, color: r.color, description: r.description, permissions: r.permissions },
      create: r,
    });
    rolesMap[r.slug] = role.id;
  }

  // 2. Seed Demo Users
  const defaultPass = await bcrypt.hash("kkisnow123", 10);
  const usersData = [
    {
      fullName: "ดร.สมชาย ผู้ดูแลระบบ (Super Admin)",
      email: "admin@kkisnow.th",
      phone: "043-000-001",
      roleId: rolesMap["super-admin"],
    },
    {
      fullName: "คุณวิภา เจ้าหน้าที่หอการค้า (MOU Officer)",
      email: "mou-officer@kkisnow.th",
      phone: "043-000-002",
      roleId: rolesMap["mou-officer"],
    },
    {
      fullName: "คุณธนา อีเวนต์ขอนแก่น (เอกชน MOU)",
      email: "organizer@kkisnow.th",
      phone: "089-123-4567",
      roleId: rolesMap["partner-private"],
    },
    {
      fullName: "สำนักงานจังหวัดขอนแก่น (ภาครัฐ MOU)",
      email: "gov@khonkaen.go.th",
      phone: "043-236-000",
      roleId: rolesMap["partner-government"],
    },
    {
      fullName: "โรงแรมขอนแก่นพูลแมน พาร์ทเนอร์",
      email: "hotel@kkisnow.th",
      phone: "043-209-888",
      roleId: rolesMap["partner-hotel"],
    },
  ];

  const usersMap: Record<string, string> = {};
  for (const u of usersData) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { fullName: u.fullName, roleId: u.roleId },
      create: { ...u, passwordHash: defaultPass, emailVerified: true },
    });
    usersMap[u.email] = user.id;
  }

  // 3. Seed Khon Kaen Districts
  const districtsData = [
    { slug: "mueang-khon-kaen", nameTh: "เมืองขอนแก่น", nameEn: "Mueang Khon Kaen", lat: 16.4322, lng: 102.8236, svgPathId: "dist-mueang" },
    { slug: "chum-phae", nameTh: "ชุมแพ", nameEn: "Chum Phae", lat: 16.5442, lng: 102.0994, svgPathId: "dist-chumphae" },
    { slug: "phu-wiang", nameTh: "ภูเวียง", nameEn: "Phu Wiang", lat: 16.6578, lng: 102.3858, svgPathId: "dist-phuwiang" },
    { slug: "ban-phai", nameTh: "บ้านไผ่", nameEn: "Ban Phai", lat: 16.0598, lng: 102.7308, svgPathId: "dist-banphai" },
    { slug: "nam-phong", nameTh: "น้ำพอง", nameEn: "Nam Phong", lat: 16.7047, lng: 102.8528, svgPathId: "dist-namphong" },
    { slug: "ubonratana", nameTh: "อุบลรัตน์", nameEn: "Ubolratana", lat: 16.7589, lng: 102.6344, svgPathId: "dist-ubonratana" },
    { slug: "phon", nameTh: "พล", nameEn: "Phon", lat: 15.8161, lng: 102.5989, svgPathId: "dist-phon" },
    { slug: "kranuan", nameTh: "กระนวน", nameEn: "Kranuan", lat: 16.7069, lng: 103.0792, svgPathId: "dist-kranuan" },
    { slug: "nong-ruea", nameTh: "หนองเรือ", nameEn: "Nong Ruea", lat: 16.4944, lng: 102.4339, svgPathId: "dist-nongruea" },
    { slug: "mancha-khiri", nameTh: "มัญจาคีรี", nameEn: "Mancha Khiri", lat: 16.1394, lng: 102.5364, svgPathId: "dist-mancha" },
  ];

  const distMap: Record<string, string> = {};
  for (const d of districtsData) {
    const dist = await prisma.district.upsert({
      where: { slug: d.slug },
      update: d,
      create: d,
    });
    distMap[d.slug] = dist.id;
  }

  // 4. Seed Khon Kaen Events (matching Doc Image 1 & 2 + rich discovery)
  const eventsData = [
    {
      slug: "super-full-moon-merry-christmas-2026",
      title: "Super Full Moon & Merry Christmas 2026",
      description: "ชวนชมดวงจันทร์และส่องวัตถุท้องฟ้าผ่านกล้องโทรทรรศน์ พร้อมนิทรรศการดาราศาสตร์และท้องฟ้าจำลองรอบพิเศษ",
      category: "ดาราศาสตร์",
      startDate: new Date("2026-12-24T18:00:00+07:00"),
      endDate: new Date("2026-12-26T22:00:00+07:00"),
      timeLabel: "18.00–22.00 น. ทุกคืน",
      isFree: true,
      priceText: "เข้าฟรี",
      isFeatured: true,
      isAnnualMajor: false,
      venueName: "หอดูดาวเฉลิมพระเกียรติฯ ขอนแก่น",
      districtId: distMap["ubonratana"],
      lat: 16.7425,
      lng: 102.6258,
      posterUrl: "/images/events/observatory.svg",
      primarySourceName: "ขอนแก่นลิงก์",
      primarySourceUrl: "https://www.khonkaenlink.info",
    },
    {
      slug: "narit-public-night-2026",
      title: "NARIT Public Night",
      description: "กิจกรรมดูดาวสาธารณะยามค่ำคืน สังเกตการณ์ดาวเสาร์และเนบิวลาผ่านกล้องโทรทรรศน์ขนาดใหญ่ฟรี",
      category: "ดาราศาสตร์",
      startDate: new Date("2026-12-19T18:00:00+07:00"),
      endDate: new Date("2026-12-19T21:30:00+07:00"),
      timeLabel: "18.00–21.30 น.",
      isFree: true,
      priceText: "เข้าฟรี",
      isFeatured: true,
      isAnnualMajor: false,
      venueName: "หอดูดาวเฉลิมพระเกียรติ 7 รอบ พระชนมพรรษา ขอนแก่น",
      districtId: distMap["ubonratana"],
      lat: 16.7425,
      lng: 102.6258,
      posterUrl: "/images/events/narit-night.svg",
      primarySourceName: "NARIT Thailand",
      primarySourceUrl: "https://www.narit.or.th",
    },
    {
      slug: "kku-commencement-2026",
      title: "พิธีรับปริญญา มข.",
      description: "พิธีพระราชทานปริญญาบัตร มหาวิทยาลัยขอนแก่น ประจำปี 2569 พร้อมซุ้มดอกคูนและจุดถ่ายภาพทั่วศูนย์ประชุมอเนกประสงค์กาญจนาภิเษก",
      category: "เทศกาล",
      startDate: new Date("2026-12-23T07:00:00+07:00"),
      endDate: new Date("2026-12-24T17:00:00+07:00"),
      timeLabel: "07.00–17.00 น.",
      isFree: true,
      priceText: "เข้าฟรี",
      isFeatured: true,
      isAnnualMajor: true,
      venueName: "ศูนย์ประชุมอเนกประสงค์กาญจนาภิเษก มหาวิทยาลัยขอนแก่น",
      districtId: distMap["mueang-khon-kaen"],
      lat: 16.4648,
      lng: 102.8235,
      posterUrl: "/images/events/kku-grad.svg",
      primarySourceName: "มหาวิทยาลัยขอนแก่น",
      primarySourceUrl: "https://www.kku.ac.th",
    },
    {
      slug: "khon-kaen-10000-monks-alms-2026",
      title: "ตักบาตรพระสงฆ์ 10,000 รูป",
      description: "มหากุศลตักบาตรพระสงฆ์ 10,000 รูป ใจกลางเมืองขอนแก่น ส่งท้ายปีเก่าต้อนรับปีใหม่เพื่อความเป็นสิริมงคล",
      category: "วัฒนธรรม",
      startDate: new Date("2026-12-26T06:00:00+07:00"),
      endDate: new Date("2026-12-26T09:00:00+07:00"),
      timeLabel: "06.00–09.00 น.",
      isFree: true,
      priceText: "เข้าฟรี",
      isFeatured: true,
      isAnnualMajor: true,
      venueName: "ถนนศรีจันทร์ หน้าศาลหลักเมืองขอนแก่น",
      districtId: distMap["mueang-khon-kaen"],
      lat: 16.4322,
      lng: 102.8331,
      posterUrl: "/images/events/monks.svg",
      primarySourceName: "ขอนแก่นลิงก์",
      primarySourceUrl: "https://www.khonkaenlink.info",
    },
    {
      slug: "khon-kaen-international-silk-festival-2026",
      title: "งานเทศกาลไหมนานาชาติ ประเพณีผูกเสี่ยว และงานกาชาดขอนแก่น",
      description: "ชมขบวนแห่ผ้าไหมมัดหมี่ การแสดงศิลปวัฒนธรรมอีสาน นิทรรศการ OTOP และคอนเสิร์ตตลอด 12 วัน 12 คืน",
      category: "เทศกาล",
      startDate: new Date("2026-12-15T10:00:00+07:00"),
      endDate: new Date("2026-12-26T22:00:00+07:00"),
      timeLabel: "10.00–22.00 น.",
      isFree: true,
      priceText: "เข้าฟรี",
      isFeatured: false,
      isAnnualMajor: true,
      venueName: "สนามหน้าศาลากลางจังหวัดขอนแก่น",
      districtId: distMap["mueang-khon-kaen"],
      lat: 16.4419,
      lng: 102.8359,
      posterUrl: "/images/events/silk-fest.svg",
      primarySourceName: "AllThaiEvent",
      primarySourceUrl: "https://allthaievent.com/event/50100/",
    },
    {
      slug: "khon-kaen-marathon-2026",
      title: "ขอนแก่นมาราธอนนานาชาติ (KKIM 2026)",
      description: "การแข่งขันวิ่งมาราธอนระดับนานาชาติมาตรฐานโลก เส้นทางผ่านแลนด์มาร์กสำคัญของเมืองขอนแก่น",
      category: "งานวิ่ง",
      startDate: new Date("2026-12-20T04:00:00+07:00"),
      endDate: new Date("2026-12-20T11:00:00+07:00"),
      timeLabel: "04.00–11.00 น.",
      isFree: false,
      priceText: "ค่าสมัคร 600–1,500 บาท",
      isFeatured: false,
      isAnnualMajor: true,
      venueName: "ศูนย์ประชุมอเนกประสงค์กาญจนาภิเษก มข.",
      districtId: distMap["mueang-khon-kaen"],
      lat: 16.4648,
      lng: 102.8235,
      posterUrl: "/images/events/marathon.svg",
      primarySourceName: "AllThaiEvent",
      primarySourceUrl: "https://allthaievent.com",
    },
    {
      slug: "isan-food-music-fest-chum-phae",
      title: "เทศกาลอาหารอีสานและดนตรีโฟล์คซอง ชุมแพ",
      description: "รวมร้านเด็ดเมืองชุมแพ ดนตรีอะคูสติกยามเย็น และตลาดงานคราฟต์ชุมชน",
      category: "คอนเสิร์ต",
      startDate: new Date("2026-12-18T16:00:00+07:00"),
      endDate: new Date("2026-12-20T22:00:00+07:00"),
      timeLabel: "16.00–22.00 น.",
      isFree: true,
      priceText: "เข้าฟรี",
      isFeatured: false,
      isAnnualMajor: false,
      venueName: "สวนสาธารณะหนองอีเลิง ชุมแพ",
      districtId: distMap["chum-phae"],
      lat: 16.5442,
      lng: 102.0994,
      posterUrl: "/images/events/concert.svg",
      primarySourceName: "หอการค้าจังหวัดขอนแก่น",
      primarySourceUrl: "https://kkisnow.th",
    },
    {
      slug: "phu-wiang-dino-trail-run",
      title: "ภูเวียง ไดโนเสาร์ เทรล รัน 2026",
      description: "วิ่งเทรลผจญภัยชมธรรมชาติและแหล่งขุดค้นฟอสซิลไดโนเสาร์อุทยานแห่งชาติภูเวียง",
      category: "งานวิ่ง",
      startDate: new Date("2026-12-27T05:30:00+07:00"),
      endDate: new Date("2026-12-27T11:00:00+07:00"),
      timeLabel: "05.30–11.00 น.",
      isFree: false,
      priceText: "ค่าสมัคร 550 บาท",
      isFeatured: false,
      isAnnualMajor: false,
      venueName: "พิพิธภัณฑ์ไดโนเสาร์ภูเวียง",
      districtId: distMap["phu-wiang"],
      lat: 16.6578,
      lng: 102.3858,
      posterUrl: "/images/events/marathon.svg",
      primarySourceName: "ขอนแก่นลิงก์",
      primarySourceUrl: "https://www.khonkaenlink.info",
    },
    {
      slug: "ban-phai-artisan-expo",
      title: "มหกรรมผ้าทอและสินค้าเกษตรบ้านไผ่",
      description: "แสดงและจำหน่ายสินค้าเกษตรอินทรีย์ ผ้าฝ้ายทอมือ และจับคู่ธุรกิจท้องถิ่น",
      category: "งานแสดงสินค้า",
      startDate: new Date("2026-12-16T09:00:00+07:00"),
      endDate: new Date("2026-12-19T20:00:00+07:00"),
      timeLabel: "09.00–20.00 น.",
      isFree: true,
      priceText: "เข้าฟรี",
      isFeatured: false,
      isAnnualMajor: false,
      venueName: "ลานกิจกรรมเทศบาลเมืองบ้านไผ่",
      districtId: distMap["ban-phai"],
      lat: 16.0598,
      lng: 102.7308,
      posterUrl: "/images/events/expo.svg",
      primarySourceName: "สำนักงานพาณิชย์ขอนแก่น",
      primarySourceUrl: "https://kkisnow.th",
    },
    {
      slug: "khon-kaen-smart-city-forum-2026",
      title: "Khon Kaen Smart City & MICE Summit 2026",
      description: "สัมมนาใหญ่ขับเคลื่อนเศรษฐกิจดิจิทัล เมืองอัจฉริยะ และอุตสาหกรรม MICE ภาคอีสาน",
      category: "งานสัมมนา",
      startDate: new Date("2026-12-21T08:30:00+07:00"),
      endDate: new Date("2026-12-22T16:30:00+07:00"),
      timeLabel: "08.30–16.30 น.",
      isFree: true,
      priceText: "ลงทะเบียนฟรี",
      isFeatured: false,
      isAnnualMajor: false,
      venueName: "ศูนย์ประชุมและแสดงสินค้านานาชาติขอนแก่น (KICE)",
      districtId: distMap["mueang-khon-kaen"],
      lat: 16.4024,
      lng: 102.8168,
      posterUrl: "/images/events/seminar.svg",
      primarySourceName: "หอการค้าจังหวัดขอนแก่น",
      primarySourceUrl: "https://kkisnow.th",
    },
    {
      slug: "nam-phong-music-in-the-park",
      title: "น้ำพอง Music & Craft Market",
      description: "ฟังดนตรีริมน้ำพอง ชิมกาแฟพิเศษ และเวิร์กชอปงานฝีมือช่วงสุดสัปดาห์",
      category: "คอนเสิร์ต",
      startDate: new Date("2026-12-19T16:00:00+07:00"),
      endDate: new Date("2026-12-20T21:00:00+07:00"),
      timeLabel: "16.00–21.00 น.",
      isFree: true,
      priceText: "เข้าฟรี",
      isFeatured: false,
      isAnnualMajor: false,
      venueName: "สวนสาธารณะอำเภอน้ำพอง",
      districtId: distMap["nam-phong"],
      lat: 16.7047,
      lng: 102.8528,
      posterUrl: "/images/events/concert.svg",
      primarySourceName: "KKisNow",
      primarySourceUrl: "https://kkisnow.th",
    },
  ];

  const eventsMap: Record<string, string> = {};
  for (const ev of eventsData) {
    const created = await prisma.event.upsert({
      where: { slug: ev.slug },
      update: ev,
      create: {
        ...ev,
        createdById: usersMap["organizer@kkisnow.th"],
        sources: {
          create: {
            sourceName: ev.primarySourceName,
            sourceUrl: ev.primarySourceUrl,
            rawPayloadJson: JSON.stringify({ title: ev.title, venueName: ev.venueName }),
          },
        },
      },
    });
    eventsMap[ev.slug] = created.id;
  }

  // 5. Seed MOU Applications (1 ACTIVE Partner Hotel, 1 ACTIVE Organizer, 1 PENDING_REVIEW, 1 REVISION_REQUIRED)
  const appHotel = await prisma.partnerApplication.upsert({
    where: { requestCode: "MOU-001" },
    update: {},
    create: {
      requestCode: "MOU-001",
      userId: usersMap["hotel@kkisnow.th"],
      status: "ACTIVE",
      sector: "PRIVATE",
      orgType: "HOTEL",
      orgName: "โรงแรมพูลแมน ขอนแก่น ราชา ออคิด (ตัวอย่างพาร์ทเนอร์)",
      brandName: "Pullman & Partner Hotels",
      registrationType: "บริษัทจำกัด",
      taxId: "0405560001234",
      address: "9/9 ถนนประชาสำราญ ตำบลในเมือง อำเภอเมืองขอนแก่น",
      province: "ขอนแก่น",
      district: "เมืองขอนแก่น",
      subdistrict: "ในเมือง",
      postalCode: "40000",
      coordName: "คุณณัฐพล ฝ่ายขาย",
      coordPosition: "ผู้จัดการฝ่ายการตลาด",
      coordPhone: "043-209-888",
      coordEmail: "hotel@kkisnow.th",
      dynamicDetailsJson: JSON.stringify({
        hotelName: "โรงแรมพูลแมน ขอนแก่น ราชา ออคิด",
        coordinates: "16.4340, 102.8330",
        roomCount: "293",
        bookingChannel: "https://www.google.com/maps/search/?api=1&query=Pullman+Khon+Kaen",
      }),
      signatoryName: "นายสมศักดิ์ บริหาร",
      signatoryPosition: "กรรมการผู้จัดการ",
      signatoryEmail: "director@pullmankk.th",
      signatoryStatus: "กรรมการผู้มีอำนาจลงนาม",
      mouAccepted: true,
      signedAt: new Date("2026-12-10T10:00:00+07:00"),
      checklistJson: JSON.stringify({
        orgIdentity: true,
        noDuplicate: true,
        docsComplete: true,
        signatoryVerified: true,
        contactVerified: true,
        rightsVerified: true,
      }),
      submittedAt: new Date("2026-12-08T10:00:00+07:00"),
      documents: {
        create: [
          { docType: "หนังสือรับรององค์กร", fileName: "company-cert-hotel.pdf", fileSize: 1240000, fileUrl: "/uploads/demo-cert.pdf" },
        ],
      },
      reviewLogs: {
        create: [
          { actorName: "คุณวิภา เจ้าหน้าที่หอการค้า", action: "APPROVED_FOR_SIGNING", note: "เอกสารครบถ้วน อนุมัติลงนาม MOU" },
          { actorName: "โรงแรมขอนแก่นพูลแมน พาร์ทเนอร์", action: "SIGNED_MOU", note: "ลงนามข้อตกลง MOU เรียบร้อย" },
        ],
      },
    },
  });

  await prisma.partnerApplication.upsert({
    where: { requestCode: "MOU-002" },
    update: {},
    create: {
      requestCode: "MOU-002",
      userId: usersMap["organizer@kkisnow.th"],
      status: "PENDING_REVIEW",
      sector: "PRIVATE",
      orgType: "ORGANIZER",
      orgName: "บริษัท อีสานครีเอทีฟ อีเวนต์ จำกัด",
      brandName: "Isan Creative",
      registrationType: "บริษัทจำกัด",
      taxId: "0405564009988",
      address: "123 ถนนมิตรภาพ ตำบลในเมือง อำเภอเมืองขอนแก่น",
      province: "ขอนแก่น",
      district: "เมืองขอนแก่น",
      subdistrict: "ในเมือง",
      postalCode: "40000",
      coordName: "คุณธนา อีเวนต์ขอนแก่น",
      coordPosition: "Project Director",
      coordPhone: "089-123-4567",
      coordEmail: "organizer@kkisnow.th",
      dynamicDetailsJson: JSON.stringify({
        specialty: "คอนเสิร์ต, งานวิ่ง, เทศกาลอาหาร",
        experienceYears: "6 ปี",
        portfolioUrl: "https://kkisnow.th/portfolio-demo",
      }),
      signatoryName: "คุณธนา อีเวนต์ขอนแก่น",
      signatoryPosition: "กรรมการผู้จัดการ",
      signatoryEmail: "organizer@kkisnow.th",
      signatoryStatus: "กรรมการผู้มีอำนาจลงนาม",
      mouAccepted: true,
      submittedAt: new Date("2026-12-15T09:30:00+07:00"),
      documents: {
        create: [
          { docType: "หนังสือรับรององค์กร", fileName: "isan-creative-dbd.pdf", fileSize: 980000, fileUrl: "/uploads/demo-cert.pdf" },
          { docType: "Company Profile / Portfolio", fileName: "portfolio-2026.pdf", fileSize: 2450000, fileUrl: "/uploads/demo-portfolio.pdf" },
        ],
      },
      reviewLogs: {
        create: [
          { actorName: "คุณธนา อีเวนต์ขอนแก่น", action: "SUBMITTED", note: "ส่งคำขอเข้าร่วม MOU ภาคเอกชน" },
        ],
      },
    },
  });

  await prisma.partnerApplication.upsert({
    where: { requestCode: "MOU-003" },
    update: {},
    create: {
      requestCode: "MOU-003",
      userId: usersMap["gov@khonkaen.go.th"],
      status: "REVISION_REQUIRED",
      sector: "GOVERNMENT",
      orgType: "GOVERNMENT_AGENCY",
      orgName: "สำนักงานส่งเสริมการท่องเที่ยวและกีฬา จังหวัดขอนแก่น",
      brandName: "ขอนแก่น ท่องเที่ยวภาครัฐ",
      registrationType: "หน่วยงานภาครัฐ",
      address: "ศูนย์ราชการจังหวัดขอนแก่น ถนนศูนย์ราชการ",
      province: "ขอนแก่น",
      district: "เมืองขอนแก่น",
      subdistrict: "ในเมือง",
      postalCode: "40000",
      coordName: "นายกิตติ ฝ่ายแผนงาน",
      coordPosition: "นักวิเคราะห์นโยบายและแผน",
      coordPhone: "043-236-000",
      coordEmail: "gov@khonkaen.go.th",
      dynamicDetailsJson: JSON.stringify({
        parentMinistry: "กระทรวงการท่องเที่ยวและกีฬา",
        mission: "ส่งเสริมปฏิทินท่องเที่ยวและวิเคราะห์ข้อมูลอีเวนต์ระดับจังหวัด",
      }),
      signatoryName: "ผู้อำนวยการสำนักงาน",
      signatoryPosition: "ผู้อำนวยการ",
      signatoryEmail: "gov@khonkaen.go.th",
      signatoryStatus: "ผู้รับมอบอำนาจ",
      mouAccepted: true,
      revisionReason: "กรุณาแนบหนังสือมอบอำนาจลงนามฉบับมีตราประทับหน่วยงานเพิ่มเติม",
      submittedAt: new Date("2026-12-14T14:00:00+07:00"),
      reviewLogs: {
        create: [
          { actorName: "คุณวิภา เจ้าหน้าที่หอการค้า", action: "REVISION_REQUIRED", note: "ขอเอกสารหนังสือมอบอำนาจเพิ่มเติม" },
        ],
      },
    },
  });

  // 6. Seed Hotels (placed near Observatory Ubolratana & Mueang Khon Kaen so Haversine shows 0.8-2.8 km!)
  const existingHotels = await prisma.hotel.count();
  if (existingHotels === 0) {
    await prisma.hotel.createMany({
      data: [
        // Near Observatory (16.7425, 102.6258) — matching Image 2 in Doc!
        {
          name: "อุบลรัตน์ เลควิว รีสอร์ท (Partner Hotel)",
          partnerApplicationId: appHotel.id,
          isVerifiedPartner: true,
          accommodationType: "รีสอร์ต",
          lat: 16.7482,
          lng: 102.6301,
          districtId: distMap["ubonratana"],
          address: "ต.เขื่อนอุบลรัตน์ อ.อุบลรัตน์ จ.ขอนแก่น (ห่างหอดูดาว 0.8 กม.)",
          googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=16.7482,102.6301",
          imageUrl: "/images/hotels/hotel-a.svg",
          pricePerNight: 990,
          totalRooms: 36,
          availableRooms: 12,
          availabilityUpdatedAt: new Date(),
          amenitiesJson: JSON.stringify(["Wi-Fi", "ที่จอดรถ", "อาหารเช้า"]),
          promoText: "ลด 10%",
          phone: "043-446-111",
          bookingUrl: "https://www.google.com/maps/search/?api=1&query=16.7482,102.6301",
        },
        {
          name: "ภูพานคำ วิว โฮเทล (Partner Hotel)",
          partnerApplicationId: appHotel.id,
          isVerifiedPartner: true,
          accommodationType: "โรงแรม",
          lat: 16.7520,
          lng: 102.6210,
          districtId: distMap["ubonratana"],
          address: "ถนนรอบเขื่อนอุบลรัตน์ อ.อุบลรัตน์ จ.ขอนแก่น (ห่างหอดูดาว 1.2 กม.)",
          googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=16.7520,102.6210",
          imageUrl: "/images/hotels/hotel-b.svg",
          pricePerNight: 1250,
          totalRooms: 48,
          availableRooms: 18,
          availabilityUpdatedAt: new Date(),
          amenitiesJson: JSON.stringify(["Wi-Fi", "ที่จอดรถ", "วิวเขื่อน"]),
          promoText: null,
          phone: "043-446-222",
          bookingUrl: "https://www.google.com/maps/search/?api=1&query=16.7520,102.6210",
        },
        {
          name: "เขื่อนอุบลรัตน์ อินน์ (โรงแรมทั่วไป)",
          isVerifiedPartner: false,
          accommodationType: "โรงแรม",
          lat: 16.7600,
          lng: 102.6320,
          districtId: distMap["ubonratana"],
          address: "ต.เขื่อนอุบลรัตน์ อ.อุบลรัตน์ จ.ขอนแก่น",
          googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=16.7600,102.6320",
          imageUrl: "/images/hotels/hotel-c.svg",
          pricePerNight: null,
          amenitiesJson: JSON.stringify(["Wi-Fi", "ที่จอดรถ"]),
          phone: "043-446-333",
        },
        {
          name: "บ้านพักริมเขื่อน เฮาส์ (โรงแรมทั่วไป)",
          isVerifiedPartner: false,
          accommodationType: "บูทีคโฮเทล",
          lat: 16.7660,
          lng: 102.6350,
          districtId: distMap["ubonratana"],
          address: "อ.อุบลรัตน์ จ.ขอนแก่น",
          googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=16.7660,102.6350",
          imageUrl: "/images/hotels/hotel-d.svg",
          pricePerNight: null,
          amenitiesJson: JSON.stringify(["Wi-Fi", "ที่จอดรถ"]),
          phone: "043-446-444",
        },
        // Near Mueang Khon Kaen / KKU / City Center
        {
          name: "โรงแรมพูลแมน ขอนแก่น ราชา ออคิด",
          partnerApplicationId: appHotel.id,
          isVerifiedPartner: true,
          accommodationType: "โรงแรม",
          lat: 16.4340,
          lng: 102.8330,
          districtId: distMap["mueang-khon-kaen"],
          address: "9/9 ถนนประชาสำราญ ต.ในเมือง อ.เมืองขอนแก่น",
          googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Pullman+Khon+Kaen+Raja+Orchid",
          imageUrl: "/images/hotels/hotel-a.svg",
          pricePerNight: 2400,
          totalRooms: 293,
          availableRooms: 42,
          availabilityUpdatedAt: new Date(),
          amenitiesJson: JSON.stringify(["Wi-Fi", "ที่จอดรถ", "สระว่ายน้ำ", "ฟิตเนส"]),
          promoText: "ลด 15% ผู้ร่วมงาน",
          phone: "043-209-888",
        },
        {
          name: "โฆษะ โฮเทล ขอนแก่น (Partner Hotel)",
          partnerApplicationId: appHotel.id,
          isVerifiedPartner: true,
          accommodationType: "โรงแรม",
          lat: 16.4310,
          lng: 102.8300,
          districtId: distMap["mueang-khon-kaen"],
          address: "250-252 ถนนศรีจันทร์ ต.ในเมือง อ.เมืองขอนแก่น",
          googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Kosa+Hotel+Khon+Kaen",
          imageUrl: "/images/hotels/hotel-b.svg",
          pricePerNight: 1450,
          totalRooms: 180,
          availableRooms: 25,
          availabilityUpdatedAt: new Date(),
          amenitiesJson: JSON.stringify(["Wi-Fi", "ที่จอดรถ", "ห้องประชุม"]),
          promoText: "ฟรีอาหารเช้า",
          phone: "043-320-320",
        },
        {
          name: "บายาสิตา แอท เคเคยู (ใกล้ มข.)",
          partnerApplicationId: appHotel.id,
          isVerifiedPartner: true,
          accommodationType: "บูทีคโฮเทล",
          lat: 16.4620,
          lng: 102.8210,
          districtId: distMap["mueang-khon-kaen"],
          address: "มหาวิทยาลัยขอนแก่น ถนนมิตรภาพ อ.เมืองขอนแก่น",
          googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Bayasita+@+KKU",
          imageUrl: "/images/hotels/hotel-d.svg",
          pricePerNight: 1190,
          totalRooms: 85,
          availableRooms: 14,
          availabilityUpdatedAt: new Date(),
          amenitiesJson: JSON.stringify(["Wi-Fi", "ที่จอดรถ", "ใกล้หอประชุม"]),
          promoText: "ลด 10%",
          phone: "043-202-999",
        },
        {
          name: "ขอนแก่น รีแลกซ์ เพลส (โรงแรมทั่วไป)",
          isVerifiedPartner: false,
          accommodationType: "โรงแรม",
          lat: 16.4450,
          lng: 102.8320,
          districtId: distMap["mueang-khon-kaen"],
          address: "ถนนหน้าเมือง อ.เมืองขอนแก่น",
          googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=16.4450,102.8320",
          imageUrl: "/images/hotels/hotel-c.svg",
          pricePerNight: null,
          amenitiesJson: JSON.stringify(["Wi-Fi", "ที่จอดรถ"]),
          phone: "043-222-111",
        },
      ],
    });
  }

  // 7. Seed Duplicate Candidate (so Admin Duplicate Queue works out-of-the-box)
  const existingDups = await prisma.duplicateCandidate.count();
  if (existingDups === 0 && eventsMap["khon-kaen-international-silk-festival-2026"]) {
    await prisma.duplicateCandidate.create({
      data: {
        incomingTitle: "เทศกาลไหมนานาชาติ ประเพณีผูกเสี่ยว จ.ขอนแก่น 2569",
        incomingDataJson: JSON.stringify({
          title: "เทศกาลไหมนานาชาติ ประเพณีผูกเสี่ยว จ.ขอนแก่น 2569",
          description: "งานประเพณีประจำปีจังหวัดขอนแก่น ณ ศาลากลางจังหวัดขอนแก่น ชมขบวนแห่ผ้าไหมและร้านค้าชุมชน",
          category: "เทศกาล",
          startDate: "2026-12-15",
          endDate: "2026-12-26",
          timeLabel: "10.00–22.00 น.",
          venueName: "ศาลากลางจังหวัดขอนแก่น",
          districtSlug: "mueang-khon-kaen",
          posterUrl: "/images/events/silk-fest.svg",
          sourceName: "ขอนแก่นลิงก์",
          sourceUrl: "https://www.khonkaenlink.info/silk-2569",
        }),
        matchedEventId: eventsMap["khon-kaen-international-silk-festival-2026"],
        similarityScore: 84,
        scoreBreakdownJson: JSON.stringify({ titleScore: 78, dateScore: 100, geoScore: 80 }),
        status: "PENDING",
      },
    });
  }

  // 8. Seed Demo Open API Keys (Private & Government)
  const demoPrivateRaw = "kk_prv_demo_private_organizer_key_2026";
  const demoGovRaw = "kk_gov_demo_government_khonkaen_key_2026";

  await prisma.apiKey.upsert({
    where: { keyHash: hashKey(demoPrivateRaw) },
    update: {},
    create: {
      name: "Isan Creative Analytics Key (Demo)",
      keyPrefix: "kk_prv_demo_pr...",
      keyHash: hashKey(demoPrivateRaw),
      tier: "PRIVATE",
      scopesJson: JSON.stringify(["events:read", "hotels:nearby", "analytics:density"]),
      rateLimitPerHour: 1000,
      userId: usersMap["organizer@kkisnow.th"],
    },
  });

  await prisma.apiKey.upsert({
    where: { keyHash: hashKey(demoGovRaw) },
    update: {},
    create: {
      name: "Khon Kaen Gov Provincial Data Key (Demo)",
      keyPrefix: "kk_gov_demo_go...",
      keyHash: hashKey(demoGovRaw),
      tier: "GOVERNMENT",
      scopesJson: JSON.stringify(["events:read", "hotels:nearby", "analytics:density", "analytics:government", "export:csv"]),
      rateLimitPerHour: 5000,
      userId: usersMap["gov@khonkaen.go.th"],
    },
  });

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
