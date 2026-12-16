import * as cheerio from "cheerio";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export interface ExtractedEventMetadata {
  title: string;
  description: string;
  category: string;
  startDate: string;
  endDate: string;
  timeLabel: string;
  venueName: string;
  districtSlug: string;
  posterUrl: string;
  sourceName: string;
  sourceUrl: string;
  isFree: boolean;
}

const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  "ดาราศาสตร์": "/images/events/observatory.jpg",
  "วัฒนธรรม": "/images/events/monks.jpg",
  "เทศกาล": "/images/events/silk-fest.webp",
  "กีฬา": "/images/events/marathon.jpg",
  "งานวิ่ง": "/images/events/marathon.jpg",
  "คอนเสิร์ต": "/images/events/concert.jpg",
  "งานแสดงสินค้า": "/images/events/expo.jpg",
  "งานสัมมนา": "/images/events/seminar.jpg",
};

export function getFallbackPoster(category: string): string {
  return CATEGORY_FALLBACK_IMAGES[category] || "/images/events/observatory.jpg";
}

export async function cacheRemoteImageLocally(
  imageUrl: string | null | undefined,
  category: string
): Promise<string> {
  if (!imageUrl || !imageUrl.startsWith("http")) {
    return getFallbackPoster(category);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(imageUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "KKisNow-EventAggregator/1.0 (+https://kkisnow.th)",
      },
    });
    clearTimeout(timeout);

    if (!res.ok) return getFallbackPoster(category);
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) return getFallbackPoster(category);

    const ext = contentType.includes("png")
      ? "png"
      : contentType.includes("webp")
      ? "webp"
      : contentType.includes("svg")
      ? "svg"
      : "jpg";

    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length > 8 * 1024 * 1024) {
      return getFallbackPoster(category);
    }

    const dir = path.join(process.cwd(), "public", "uploads", "imported");
    await fs.mkdir(dir, { recursive: true });
    const filename = `${crypto.randomBytes(10).toString("hex")}.${ext}`;
    await fs.writeFile(path.join(dir, filename), buffer);

    return `/uploads/imported/${filename}`;
  } catch {
    // On read-only serverless filesystems (e.g. Vercel), keep the verified remote poster URL
    return imageUrl;
  }
}

function guessSourceName(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host.includes("allthaievent")) return "AllThaiEvent";
    if (host.includes("khonkaenlink")) return "ขอนแก่นลิงก์";
    if (host.includes("tat") || host.includes("tourismthailand")) return "การท่องเที่ยวแห่งประเทศไทย";
    return host;
  } catch {
    return "External Web";
  }
}

function guessCategory(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("ดาราศาสตร์") || lower.includes("ดูดาว") || lower.includes("narit")) return "ดาราศาสตร์";
  if (lower.includes("วิ่ง") || lower.includes("มาราธอน") || lower.includes("marathon")) return "งานวิ่ง";
  if (lower.includes("คอนเสิร์ต") || lower.includes("ดนตรี") || lower.includes("concert")) return "คอนเสิร์ต";
  if (lower.includes("สัมมนา") || lower.includes("ประชุม") || lower.includes("workshop")) return "งานสัมมนา";
  if (lower.includes("แสดงสินค้า") || lower.includes("expo") || lower.includes("แฟร์")) return "งานแสดงสินค้า";
  if (lower.includes("ตักบาตร") || lower.includes("ประเพณี") || lower.includes("กฐิน")) return "วัฒนธรรม";
  if (lower.includes("กีฬา") || lower.includes("ฟุตบอล")) return "กีฬา";
  return "เทศกาล";
}

function truncateSummary(text: string, maxLen = 220): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen).trim() + "... (อ่านต่อที่เว็บต้นทาง)";
}

function guessDistrictSlug(text: string): string {
  if (text.includes("อุบลรัตน์") || text.includes("หอดูดาว")) return "ubonratana";
  if (text.includes("ชุมแพ")) return "chum-phae";
  if (text.includes("ภูเวียง")) return "phu-wiang";
  if (text.includes("บ้านไผ่")) return "ban-phai";
  if (text.includes("น้ำพอง")) return "nam-phong";
  if (text.includes("กระนวน")) return "kranuan";
  if (text.includes("หนองเรือ")) return "nong-ruea";
  if (text.includes("มัญจาคีรี")) return "mancha-khiri";
  if (text.includes("พล")) return "phon";
  return "mueang-khon-kaen";
}

function formatTimeRange(startIso: string, endIso: string): string {
  const s = new Date(startIso);
  const e = new Date(endIso);
  if (isNaN(s.getTime())) return "09.00–18.00 น.";
  const pad = (n: number) => String(n).padStart(2, "0");
  const sTime = `${pad(s.getHours())}.${pad(s.getMinutes())}`;
  const eTime = !isNaN(e.getTime()) ? `${pad(e.getHours())}.${pad(e.getMinutes())}` : "18.00";
  if (sTime === "00.00" && (eTime === "00.00" || eTime === "23.59")) return "ตลอดวัน";
  return `${sTime}–${eTime} น.`;
}

/**
 * Metadata-only URL scraper (supports both single event pages AND multi-event listing pages like /events/):
 * Extracts ONLY public metadata (title, short summary, date, venue, poster image)
 * while always preserving source attribution.
 */
export async function scrapeEventsFromUrl(url: string): Promise<ExtractedEventMetadata[]> {
  const sourceName = guessSourceName(url);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  const res = await fetch(url, {
    signal: controller.signal,
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; KKisNowBot/1.0; +https://kaengo.vercel.app)",
      "Accept-Language": "th,en;q=0.9",
    },
  });
  clearTimeout(timeout);

  if (!res.ok) {
    throw new Error(`ไม่สามารถดึงข้อมูลจาก URL ได้ (HTTP ${res.status})`);
  }

  const html = await res.text();
  const $ = cheerio.load(html);

  // 1. Collect all JSON-LD Event items (supports multi-event listing pages!)
  const ldEvents: Array<{
    name?: string;
    description?: string;
    startDate?: string;
    endDate?: string;
    url?: string;
    venue?: string;
    image?: string;
  }> = [];

  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const raw = $(el).html();
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const stack = Array.isArray(parsed) ? [...parsed] : [parsed];
      while (stack.length > 0) {
        const item = stack.shift();
        if (!item || typeof item !== "object") continue;
        if (Array.isArray(item["@graph"])) {
          stack.push(...item["@graph"]);
        }
        if (item["@type"] === "Event" && item.name) {
          const img = Array.isArray(item.image) ? item.image[0] : item.image;
          const imgUrl = typeof img === "string" ? img : img?.url || "";
          ldEvents.push({
            name: String(item.name),
            description: item.description ? String(item.description) : "",
            startDate: item.startDate ? String(item.startDate) : "",
            endDate: item.endDate ? String(item.endDate) : "",
            url: item.url ? String(item.url) : url,
            venue:
              item.location?.name ||
              item.location?.address?.addressLocality ||
              "",
            image: imgUrl,
          });
        }
      }
    } catch {
      // ignore invalid JSON-LD
    }
  });

  if (ldEvents.length > 0) {
    const results: ExtractedEventMetadata[] = [];
    for (const ev of ldEvents.slice(0, 25)) {
      const title = (ev.name || "กิจกรรมในจังหวัดขอนแก่น").replace(/<[^>]+>/g, "").trim().slice(0, 160);
      const rawDesc = (ev.description || `รายละเอียดกิจกรรมจาก ${sourceName}`).replace(/<[^>]+>/g, "");
      const description = truncateSummary(rawDesc, 220);
      const category = guessCategory(`${title} ${description}`);
      const venueName = (ev.venue || "จังหวัดขอนแก่น").trim();
      const districtSlug = guessDistrictSlug(`${title} ${venueName}`);

      let resolvedImage = ev.image || "";
      if (resolvedImage && !resolvedImage.startsWith("http")) {
        try {
          resolvedImage = new URL(resolvedImage, url).toString();
        } catch {
          resolvedImage = "";
        }
      }
      const posterUrl = await cacheRemoteImageLocally(resolvedImage, category);

      const now = new Date();
      const defaultStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);
      const startDate =
        ev.startDate && !isNaN(Date.parse(ev.startDate))
          ? new Date(ev.startDate).toISOString().slice(0, 10)
          : defaultStart.toISOString().slice(0, 10);
      const endDate =
        ev.endDate && !isNaN(Date.parse(ev.endDate))
          ? new Date(ev.endDate).toISOString().slice(0, 10)
          : startDate;

      results.push({
        title,
        description,
        category,
        startDate,
        endDate,
        timeLabel: ev.startDate ? formatTimeRange(ev.startDate, ev.endDate || ev.startDate) : "09.00–18.00 น.",
        venueName,
        districtSlug,
        posterUrl,
        sourceName,
        sourceUrl: ev.url || url,
        isFree: !title.includes("บัตร") && !description.includes("ราคาบัตร"),
      });
    }
    return results;
  }

  // 2. Fallback: Single event OpenGraph & Meta tags
  const ogTitle = $('meta[property="og:title"]').attr("content") || $("title").text();
  const ogDesc =
    $('meta[property="og:description"]').attr("content") ||
    $('meta[name="description"]').attr("content") ||
    "";
  const ogImage =
    $('meta[property="og:image"]').attr("content") ||
    $('meta[name="twitter:image"]').attr("content") ||
    $("article img, main img, .event-poster img").first().attr("src") ||
    "";

  const title = (ogTitle || "กิจกรรมในจังหวัดขอนแก่น").trim().slice(0, 160);
  const description = truncateSummary(ogDesc || `รายละเอียดกิจกรรมจาก ${sourceName}`, 220);
  const category = guessCategory(`${title} ${description}`);

  let resolvedImage = ogImage;
  if (resolvedImage && !resolvedImage.startsWith("http")) {
    try {
      resolvedImage = new URL(resolvedImage, url).toString();
    } catch {
      resolvedImage = "";
    }
  }

  const cachedPosterUrl = await cacheRemoteImageLocally(resolvedImage, category);
  const now = new Date();
  const defaultStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7).toISOString().slice(0, 10);

  return [
    {
      title,
      description,
      category,
      startDate: defaultStart,
      endDate: defaultStart,
      timeLabel: "09.00–18.00 น.",
      venueName: "จังหวัดขอนแก่น",
      districtSlug: guessDistrictSlug(title),
      posterUrl: cachedPosterUrl,
      sourceName,
      sourceUrl: url,
      isFree: !title.includes("บัตร") && !description.includes("ราคาบัตร"),
    },
  ];
}
