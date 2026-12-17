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
  _category?: string
): Promise<string> {
  if (!imageUrl || !imageUrl.startsWith("http")) {
    return "";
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

    if (!res.ok) return "";
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) return "";

    const ext = contentType.includes("png")
      ? "png"
      : contentType.includes("webp")
      ? "webp"
      : contentType.includes("svg")
      ? "svg"
      : "jpg";

    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length > 8 * 1024 * 1024) {
      return "";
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
  // Strip venue boilerplate like "ศูนย์การประชุมและแสดงสินค้านานาชาติ" so venue names don't hijack category
  const lower = text
    .toLowerCase()
    .replace(/ศูนย์(การ)?ประชุม(และแสดงสินค้านานาชาติ)?ฯ?/g, " ")
    .trim();
  if (lower.includes("ดาราศาสตร์") || lower.includes("ดูดาว") || lower.includes("narit")) return "ดาราศาสตร์";
  if (lower.includes("วิ่ง") || lower.includes("มาราธอน") || lower.includes("marathon")) return "งานวิ่ง";
  if (lower.includes("คอนเสิร์ต") || lower.includes("ดนตรี") || lower.includes("concert") || lower.includes("fancon")) return "คอนเสิร์ต";
  if (
    lower.includes("ขอแสดงความยินดี") ||
    lower.includes("เปิดรับสมัคร") ||
    lower.includes("รับสมัครงาน") ||
    lower.includes("ประกาศ") ||
    lower.includes("ข่าวสาร") ||
    lower.includes("award") ||
    lower.includes("ประกวด") ||
    lower.includes("miss grand") ||
    lower.includes("มิสแกรนด์") ||
    lower.includes("สอบสัมภาษณ์")
  ) {
    return "ข่าวสาร";
  }
  if (lower.includes("สัมมนา") || lower.includes("ประชุม") || lower.includes("workshop") || lower.includes("conference") || lower.includes("วิชาการ")) return "งานสัมมนา";
  if (lower.includes("แสดงสินค้า") || lower.includes("expo") || lower.includes("แฟร์") || lower.includes("fair") || lower.includes("ตลาดนัด")) return "งานแสดงสินค้า";
  if (lower.includes("ตักบาตร") || lower.includes("ประเพณี") || lower.includes("กฐิน") || lower.includes("พุทธมณฑล")) return "วัฒนธรรม";
  if (lower.includes("กีฬา") || lower.includes("ฟุตบอล") || lower.includes("ปีนผา") || lower.includes("bouldering") || lower.includes("แข่งขัน")) return "กีฬา";
  if (
    lower.includes("เทศกาล") ||
    lower.includes("festival") ||
    lower.includes("fest") ||
    lower.includes("countdown") ||
    lower.includes("คริสต์มาส") ||
    lower.includes("สงกรานต์")
  ) {
    return "เทศกาล";
  }
  return "";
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

export interface ScrapeOptions {
  maxPages?: number;
  loadMoreApiUrl?: string;
}

function resolveAbsoluteUrl(href: string | undefined, baseUrl: string): string | null {
  if (!href) return null;
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("javascript:")) return null;
  try {
    return new URL(trimmed, baseUrl).toString();
  } catch {
    return null;
  }
}

function findNextPageUrl($: cheerio.CheerioAPI, currentUrl: string, currentPage = 1): string | null {
  // 1. Standard rel="next"
  const relNext =
    $('link[rel="next"]').attr("href") ||
    $('a[rel="next"]').attr("href");
  const absRel = resolveAbsoluteUrl(relNext, currentUrl);
  if (absRel && absRel !== currentUrl) return absRel;

  // 2. Common pagination / load-more / Tribe Events selectors
  const selectorNext = $(
    '.pagination a.next, .nav-links a.next, .page-numbers.next, a.next-page, a.load-more[href], a.tribe-events-c-nav__next, a[aria-label*="ถัดไป"], a[aria-label*="Next" i], a[data-next-url], button[data-next-url], [hx-get]'
  ).first();
  const attrHref =
    selectorNext.attr("href") ||
    selectorNext.attr("data-next-url") ||
    selectorNext.attr("hx-get");
  const absSel = resolveAbsoluteUrl(attrHref, currentUrl);
  if (absSel && absSel !== currentUrl) return absSel;

  // 3. Text-based Next / More link (e.g. "อีเวนต์ถัดไป", "กิจกรรมถัดไป", "ถัดไป", "ดูเพิ่มเติม", "Next")
  let textMatched: string | null = null;
  $("a[href]").each((_, el) => {
    if (textMatched) return;
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (!text) return;
    if (/ก่อนหน้า|previous|prev/i.test(text)) return;
    if (
      /^(ถัดไป|หน้าถัดไป|อีเวนต์ถัดไป|กิจกรรมถัดไป|ข่าวถัดไป|ดูเพิ่มเติม|โหลดเพิ่มเติม|โหลดเพิ่ม|next|next page|next events|more|load more|›|»|>)$/i.test(
        text
      ) ||
      /(ถัดไป|next\s*(page|events?)|load\s*more)/i.test(text)
    ) {
      const candidate = resolveAbsoluteUrl($(el).attr("href"), currentUrl);
      if (candidate && candidate !== currentUrl) {
        textMatched = candidate;
      }
    }
  });
  if (textMatched) return textMatched;

  // 4. URL pattern fallback: /page/2/, /page/3/, ... (WordPress / Tribe Events)
  const nextPageRegex = new RegExp(`/page/${currentPage + 1}(?:/|\\?|$)`);
  let pageMatched: string | null = null;
  $("a[href]").each((_, el) => {
    if (pageMatched) return;
    const candidate = resolveAbsoluteUrl($(el).attr("href"), currentUrl);
    if (candidate && nextPageRegex.test(candidate) && candidate !== currentUrl) {
      pageMatched = candidate;
    }
  });
  return pageMatched;
}

const THAI_MONTHS: Record<string, number> = {
  มกราคม: 1, "ม.ค.": 1, มค: 1,
  กุมภาพันธ์: 2, "ก.พ.": 2, กพ: 2,
  มีนาคม: 3, "มี.ค.": 3, มีค: 3,
  เมษายน: 4, "เม.ย.": 4, เมย: 4,
  พฤษภาคม: 5, "พ.ค.": 5, พค: 5,
  มิถุนายน: 6, "มิ.ย.": 6, มิย: 6,
  กรกฎาคม: 7, "ก.ค.": 7, กค: 7,
  สิงหาคม: 8, "ส.ค.": 8, สค: 8,
  กันยายน: 9, "ก.ย.": 9, กย: 9,
  ตุลาคม: 10, "ต.ค.": 10, ตค: 10,
  พฤศจิกายน: 11, "พ.ย.": 11, พย: 11,
  ธันวาคม: 12, "ธ.ค.": 12, ธค: 12,
};

function parseThaiDateToIso(text: string, fallbackYear?: number): string | null {
  const m = text.match(/(\d{1,2})\s+([\u0E00-\u0E7F\.]+)(?:\s+(\d{4}))?/);
  if (!m) return null;
  const day = Number(m[1]);
  const month = THAI_MONTHS[m[2].trim()];
  if (!month || day < 1 || day > 31) return null;
  let year = m[3] ? Number(m[3]) : fallbackYear || new Date().getFullYear();
  if (year > 2400) year -= 543;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function extractYearFromTitle(title: string): number | undefined {
  const m = title.match(/\b(25\d{2}|20\d{2})\b/);
  if (!m) return undefined;
  const y = Number(m[1]);
  return y > 2400 ? y - 543 : y;
}

function isPureDateOrGenericLabel(text: string): boolean {
  const t = text.trim();
  if (!t || t.length < 3) return true;
  if (/^(upcoming events?|past events?|events?|read more|more|อ่านต่อ|ดูเพิ่มเติม)$/i.test(t)) return true;
  if (/^\d{1,2}\s+[\u0E00-\u0E7F\.]+(?:\s+\d{4})?$/.test(t)) return true;
  return false;
}

function extractHtmlArticleEvents(
  $: cheerio.CheerioAPI,
  currentUrl: string
): Array<{
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  url?: string;
  venue?: string;
  image?: string;
}> {
  const isKice = currentUrl.includes("kice-center.com");
  const defaultVenue = isKice ? "ศูนย์ประชุมและแสดงสินค้านานาชาติขอนแก่น (KICE)" : "";
  const cards = $("article.elementor-post, article.type-post, article.post, .event-card, .event-item");
  if (cards.length < 2) return [];

  const seenUrls = new Set<string>();
  const items: Array<{
    name?: string;
    description?: string;
    startDate?: string;
    endDate?: string;
    url?: string;
    venue?: string;
    image?: string;
  }> = [];

  cards.each((_, el) => {
    const card = $(el);

    // Pick event detail link (skip /category/ or /tag/ links)
    let eventHref = "";
    card.find("a[href]").each((__, aEl) => {
      if (eventHref) return;
      const href = $(aEl).attr("href") || "";
      if (href && !href.includes("/category/") && !href.includes("/tag/") && !href.startsWith("#")) {
        eventHref = resolveAbsoluteUrl(href, currentUrl) || "";
      }
    });
    if (!eventHref || seenUrls.has(eventHref)) return;

    // Pick best title from headings or non-category link text
    const candidates: string[] = [];
    card.find("h1, h2, h3, h4, h5, .elementor-post__title, .entry-title").each((__, hEl) => {
      const txt = $(hEl).text().replace(/\s+/g, " ").trim();
      if (!isPureDateOrGenericLabel(txt)) candidates.push(txt);
    });
    if (candidates.length === 0) {
      card.find("a[href]").each((__, aEl) => {
        const href = $(aEl).attr("href") || "";
        if (href.includes("/category/")) return;
        const txt = $(aEl).text().replace(/\s+/g, " ").trim();
        if (!isPureDateOrGenericLabel(txt)) candidates.push(txt);
      });
    }
    const title = candidates.sort((a, b) => b.length - a.length)[0];
    if (!title) return;

    seenUrls.add(eventHref);

    // Extract date from datetime attr or Thai date heading (using year in title if card omits year)
    const titleYear = extractYearFromTitle(title);
    let startDate = card.find("time[datetime]").attr("datetime") || "";
    if (!startDate) {
      card.find("h1, h2, h3, h4, .elementor-post-date, time, span").each((__, dEl) => {
        if (startDate) return;
        const parsed = parseThaiDateToIso($(dEl).text().replace(/\s+/g, " ").trim(), titleYear);
        if (parsed) startDate = parsed;
      });
    }

    // Extract real image (handle lazy-loading data-lazy-src / data-src)
    const imgEl = card.find("img").first();
    const rawSrc =
      imgEl.attr("data-lazy-src") ||
      imgEl.attr("data-src") ||
      imgEl.attr("data-original") ||
      imgEl.attr("src") ||
      "";
    const image = rawSrc.startsWith("data:image/svg") ? "" : rawSrc;

    const excerpt = card
      .find(".elementor-post__excerpt, .entry-summary, p")
      .first()
      .text()
      .replace(/\s+/g, " ")
      .trim();

    items.push({
      name: title,
      description: excerpt || title,
      startDate,
      endDate: startDate,
      url: eventHref,
      venue: defaultVenue,
      image,
    });
  });

  return items;
}

async function enrichHtmlCardsWithDetails(
  items: Array<{
    name?: string;
    description?: string;
    startDate?: string;
    endDate?: string;
    url?: string;
    venue?: string;
    image?: string;
  }>
) {
  const batchSize = 4;
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (item) => {
        if (!item.url || !item.url.startsWith("http")) return;
        if (item.description && item.description !== item.name && item.description.length > 40) return;
        try {
          const r = await fetch(item.url, {
            headers: { "User-Agent": "Mozilla/5.0 (compatible; KKisNowBot/1.0)" },
            signal: AbortSignal.timeout(4500),
          });
          if (!r.ok) return;
          const html = await r.text();
          const $d = cheerio.load(html);
          const contentText = $d(".elementor-widget-theme-post-content, .entry-content, article p")
            .text()
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          const ogDesc = ($d('meta[property="og:description"]').attr("content") || "").replace(/\s+/g, " ").trim();
          const bestDesc = contentText.length > ogDesc.length ? contentText : ogDesc;
          if (bestDesc) {
            item.description = bestDesc;
          }
        } catch {
          // Keep card metadata on timeout
        }
      })
    );
  }
  return items;
}

function detectType2ApiCandidates($: cheerio.CheerioAPI, baseUrl: string, html: string): string[] {
  const candidates = new Set<string>();
  const add = (raw?: string | null) => {
    const abs = resolveAbsoluteUrl(raw || undefined, baseUrl);
    if (abs && abs.startsWith("http")) candidates.add(abs);
  };

  // 1. Explicit data attributes on Load-More buttons / containers
  $("[data-api-url], [data-endpoint], [data-load-more-url], [data-next-api]").each((_, el) => {
    add($(el).attr("data-api-url") || $(el).attr("data-endpoint") || $(el).attr("data-load-more-url") || $(el).attr("data-next-api"));
  });

  // 2. WordPress REST API (<link rel="https://api.w.org/" href="...">)
  const wpApiRoot = $('link[rel="https://api.w.org/"]').attr("href");
  if (wpApiRoot) {
    add(wpApiRoot.replace(/\/$/, "") + "/tribe/events/v1/events?page=1");
    add(wpApiRoot.replace(/\/$/, "") + "/wp/v2/events?page=1");
  }

  // 3. Inline JS fetch/API paths referencing events/posts JSON
  const apiMatches = html.match(/["'](\/api\/[^"'\s]*(?:event|news|activity)[^"'\s]*|\/wp-json\/[^"'\s]*(?:event|post)[^"'\s]*)["']/gi) || [];
  for (const m of apiMatches.slice(0, 4)) {
    add(m.slice(1, -1));
  }

  return [...candidates];
}

function buildApiPageUrl(templateOrUrl: string, pageNum: number): string {
  if (templateOrUrl.includes("{page}")) {
    return templateOrUrl.replace(/\{page\}/g, String(pageNum));
  }
  try {
    const u = new URL(templateOrUrl);
    if (u.searchParams.has("page")) {
      u.searchParams.set("page", String(pageNum));
    } else if (u.searchParams.has("paged")) {
      u.searchParams.set("paged", String(pageNum));
    } else {
      u.searchParams.set("page", String(pageNum));
    }
    return u.toString();
  } catch {
    return templateOrUrl;
  }
}

function isPureNewsOrPR(title: string, description: string): boolean {
  const combined = `${title} ${description}`
    .toLowerCase()
    .replace(/ศูนย์(การ)?ประชุม(และแสดงสินค้านานาชาติ)?ฯ?/g, " ");
  if (
    combined.includes("ขอแสดงความยินดี") ||
    combined.includes("เปิดรับสมัครงาน") ||
    combined.includes("รับสมัครงาน") ||
    combined.includes("รับรางวัล") ||
    combined.includes("สอบสัมภาษณ์") ||
    combined.includes("ผู้ได้รับตำแหน่ง") ||
    combined.includes("ข่าวประชาสัมพันธ์") ||
    combined.includes("แถลงข่าว") ||
    combined.includes("ประกาศผล") ||
    combined.includes("ประกาศรายชื่อ")
  ) {
    return true;
  }
  return guessCategory(`${title} ${description}`) === "ข่าวสาร";
}

async function mapRawEventsToMetadata(
  rawEvents: Array<{
    name?: string;
    description?: string;
    startDate?: string;
    endDate?: string;
    url?: string;
    venue?: string;
    image?: string;
  }>,
  fallbackUrl: string,
  sourceName: string
): Promise<ExtractedEventMetadata[]> {
  const results: ExtractedEventMetadata[] = [];
  const now = new Date();
  const defaultStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);

  for (const ev of rawEvents) {
    const title = (ev.name || "กิจกรรมในจังหวัดขอนแก่น").replace(/<[^>]+>/g, "").trim().slice(0, 160);
    if (!title) continue;
    const rawDesc = (ev.description || `รายละเอียดกิจกรรมจาก ${sourceName}`).replace(/<[^>]+>/g, "");
    if (isPureNewsOrPR(title, rawDesc)) continue;
    const description = truncateSummary(rawDesc, 220);
    const category = guessCategory(`${title} ${description}`);
    const venueName = (ev.venue || "จังหวัดขอนแก่น").trim();
    const districtSlug = guessDistrictSlug(`${title} ${venueName}`);

    let resolvedImage = ev.image || "";
    if (resolvedImage && !resolvedImage.startsWith("http")) {
      resolvedImage = resolveAbsoluteUrl(resolvedImage, fallbackUrl) || "";
    }
    const posterUrl = await cacheRemoteImageLocally(resolvedImage, category);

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
      sourceUrl: ev.url || fallbackUrl,
      isFree: !title.includes("บัตร") && !description.includes("ราคาบัตร"),
    });
  }
  return results;
}

function extractRawEventsFromJsonPayload(
  payload: unknown,
  baseUrl: string
): {
  items: Array<{
    name?: string;
    description?: string;
    startDate?: string;
    endDate?: string;
    url?: string;
    venue?: string;
    image?: string;
  }>;
  nextUrl: string | null;
} {
  let list: unknown[] = [];
  let nextUrl: string | null = null;

  if (Array.isArray(payload)) {
    list = payload;
  } else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    const candidate = obj.events || obj.items || obj.data || obj.results || obj.posts;
    if (Array.isArray(candidate)) list = candidate;

    const rawNext =
      (typeof obj.next === "string" ? obj.next : null) ||
      (typeof obj.next_page_url === "string" ? obj.next_page_url : null) ||
      (typeof (obj.links as Record<string, unknown> | undefined)?.next === "string"
        ? String((obj.links as Record<string, unknown>).next)
        : null);
    if (rawNext) nextUrl = resolveAbsoluteUrl(rawNext, baseUrl);
  }

  const items = list
    .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
    .map((x) => {
      const titleObj = x.title as Record<string, unknown> | string | undefined;
      const renderedTitle = typeof titleObj === "object" ? String(titleObj?.rendered || "") : String(titleObj || x.name || "");
      const excerptObj = x.excerpt as Record<string, unknown> | string | undefined;
      const renderedDesc =
        typeof excerptObj === "object"
          ? String(excerptObj?.rendered || "")
          : String(x.description || x.summary || excerptObj || "");
      const venueObj = x.venue as Record<string, unknown> | string | undefined;
      const venue =
        typeof venueObj === "object"
          ? String(venueObj?.venue || venueObj?.name || "")
          : String(x.venueName || venueObj || (x.location as Record<string, unknown> | undefined)?.name || "");
      const imgObj = x.image as Record<string, unknown> | string | undefined;
      const image =
        typeof imgObj === "object"
          ? String(imgObj?.url || "")
          : String(x.posterUrl || x.featured_image || x.jetpack_featured_media_url || imgObj || "");

      return {
        name: renderedTitle,
        description: renderedDesc,
        startDate: String(x.startDate || x.start_date || x.date || ""),
        endDate: String(x.endDate || x.end_date || ""),
        url: String(x.url || x.link || baseUrl),
        venue,
        image,
      };
    })
    .filter((ev) => ev.name.trim().length > 0);

  return { items, nextUrl };
}

/**
 * Metadata-only URL scraper supporting:
 * - Type 1: Multi-page HTML pagination (rel="next", "Next", "ถัดไป", "More" links)
 * - Type 2: JSON / Load-More API pagination (?page=N, {page}, WP REST / Tribe Events / JSON feeds)
 * - Single-event OpenGraph fallback
 */
export async function scrapeEventsFromUrl(
  url: string,
  options: ScrapeOptions = {}
): Promise<ExtractedEventMetadata[]> {
  const maxPages = Math.min(Math.max(options.maxPages ?? 5, 1), 15);
  const sourceName = guessSourceName(url);
  const allResults: ExtractedEventMetadata[] = [];
  const seenKeys = new Set<string>();
  const visitedUrls = new Set<string>();

  const pushUnique = (items: ExtractedEventMetadata[]) => {
    for (const item of items) {
      const key = `${item.title.toLowerCase()}::${item.startDate}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        allResults.push(item);
      }
    }
  };

  // Type 2: If a dedicated Load-More / JSON API URL was provided, crawl it across pages
  const apiStartUrl = options.loadMoreApiUrl?.trim();
  if (apiStartUrl) {
    let currentApiUrl: string | null = buildApiPageUrl(apiStartUrl, 1);
    for (let page = 1; page <= maxPages && currentApiUrl; page++) {
      if (visitedUrls.has(currentApiUrl)) break;
      visitedUrls.add(currentApiUrl);

      const res = await fetch(currentApiUrl, {
        signal: AbortSignal.timeout(10000),
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; KKisNowBot/1.0; +https://kaengo.vercel.app)",
          Accept: "application/json, text/plain, */*",
        },
      });
      if (!res.ok) break;
      const ct = res.headers.get("content-type") || "";
      if (!ct.includes("json")) break;

      const json = await res.json();
      const { items, nextUrl } = extractRawEventsFromJsonPayload(json, currentApiUrl);
      if (items.length === 0) break;

      const mapped = await mapRawEventsToMetadata(items, currentApiUrl, sourceName);
      pushUnique(mapped);

      currentApiUrl = nextUrl || buildApiPageUrl(apiStartUrl, page + 1);
    }
    if (allResults.length > 0) return allResults;
  }

  // Crawl Type 1 (HTML pages following Next/More links) or direct JSON endpoint
  let currentUrl: string | null = url;
  for (let page = 1; page <= maxPages && currentUrl; page++) {
    if (visitedUrls.has(currentUrl)) break;
    visitedUrls.add(currentUrl);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(currentUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; KKisNowBot/1.0; +https://kaengo.vercel.app)",
        "Accept-Language": "th,en;q=0.9",
      },
    });
    clearTimeout(timeout);

    if (!res.ok) {
      if (page === 1) {
        throw new Error(`ไม่สามารถดึงข้อมูลจาก URL ได้ (HTTP ${res.status})`);
      }
      break;
    }

    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const json = await res.json();
      const { items, nextUrl } = extractRawEventsFromJsonPayload(json, currentUrl);
      if (items.length === 0) break;
      const mapped = await mapRawEventsToMetadata(items, currentUrl, sourceName);
      pushUnique(mapped);
      currentUrl = nextUrl || (currentUrl.includes("page=") ? buildApiPageUrl(currentUrl, page + 1) : null);
      continue;
    }

    const html = await res.text();
    const $ = cheerio.load(html);

    // 1. Collect all JSON-LD Event items on this page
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
              url: item.url ? String(item.url) : currentUrl || url,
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
      const mapped = await mapRawEventsToMetadata(ldEvents, currentUrl, sourceName);
      pushUnique(mapped);
      currentUrl = findNextPageUrl($, currentUrl, page);
      continue;
    }

    // 1b. HTML article/card list extractor (for WordPress / Elementor pages like KICE without Event JSON-LD)
    const cardEvents = extractHtmlArticleEvents($, currentUrl);
    if (cardEvents.length > 0) {
      await enrichHtmlCardsWithDetails(cardEvents);
      const mapped = await mapRawEventsToMetadata(cardEvents, currentUrl, sourceName);
      pushUnique(mapped);
      currentUrl = findNextPageUrl($, currentUrl, page);
      continue;
    }

    // 1c. Auto-detect Type 2 JSON/Load-More API endpoints embedded in HTML (when no static events/links)
    if (page === 1) {
      const apiCandidates = detectType2ApiCandidates($, currentUrl, html);
      for (const apiCandidate of apiCandidates) {
        let nextApi: string | null = buildApiPageUrl(apiCandidate, 1);
        for (let apiPage = 1; apiPage <= maxPages && nextApi; apiPage++) {
          if (visitedUrls.has(nextApi)) break;
          visitedUrls.add(nextApi);
          try {
            const apiRes = await fetch(nextApi, {
              signal: AbortSignal.timeout(8000),
              headers: {
                "User-Agent": "Mozilla/5.0 (compatible; KKisNowBot/1.0; +https://kaengo.vercel.app)",
                Accept: "application/json, text/plain, */*",
              },
            });
            if (!apiRes.ok) break;
            const ct = apiRes.headers.get("content-type") || "";
            if (!ct.includes("json")) break;
            const json = await apiRes.json();
            const { items, nextUrl } = extractRawEventsFromJsonPayload(json, nextApi);
            if (items.length === 0) break;
            const mapped = await mapRawEventsToMetadata(items, nextApi, sourceName);
            pushUnique(mapped);
            nextApi = nextUrl || buildApiPageUrl(apiCandidate, apiPage + 1);
          } catch {
            break;
          }
        }
        if (allResults.length > 0) return allResults;
      }
    }

    // 2. Fallback: Single event OpenGraph & Meta tags (only on page 1)
    if (page === 1) {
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
      if (!isPureNewsOrPR(title, ogDesc)) {
        const description = truncateSummary(ogDesc || `รายละเอียดกิจกรรมจาก ${sourceName}`, 220);
        const category = guessCategory(`${title} ${description}`);
        const resolvedImage = resolveAbsoluteUrl(ogImage, currentUrl) || "";
        const cachedPosterUrl = await cacheRemoteImageLocally(resolvedImage, category);
        const now = new Date();
        const defaultStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7).toISOString().slice(0, 10);

        pushUnique([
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
            sourceUrl: currentUrl,
            isFree: !title.includes("บัตร") && !description.includes("ราคาบัตร"),
          },
        ]);
      }
    }
    break;
  }

  return allResults;
}
