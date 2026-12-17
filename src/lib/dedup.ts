import { haversineDistanceKm } from "./geo";

const BOILERPLATE_TOKENS = new Set([
  "ขอนแกน",
  "จงหวดขอนแกน",
  "khon",
  "kaen",
  "thailand",
  "2568",
  "2569",
  "2570",
  "2025",
  "2026",
  "2027",
  "งาน",
  "กจกรรม",
  "ครงท",
  "ประจาป",
]);

export function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .replace(/[\u0E47-\u0E4E]/g, "") // strip Thai tone/diacritic marks for fuzzy compare
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripBoilerplate(str: string): string {
  const words = normalizeText(str)
    .split(" ")
    .filter((w) => w.length > 1 && !BOILERPLATE_TOKENS.has(w));
  return words.join(" ") || normalizeText(str);
}

function getBigrams(str: string): Map<string, number> {
  const clean = str.replace(/\s+/g, "");
  const map = new Map<string, number>();
  for (let i = 0; i < clean.length - 1; i++) {
    const bg = clean.slice(i, i + 2);
    map.set(bg, (map.get(bg) || 0) + 1);
  }
  return map;
}

export function diceSimilarity(a: string, b: string): number {
  const na = stripBoilerplate(a);
  const nb = stripBoilerplate(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  if (na.includes(nb) || nb.includes(na)) {
    const ratio = Math.min(na.length, nb.length) / Math.max(na.length, nb.length);
    return Math.min(0.96, ratio + 0.25);
  }

  const mapA = getBigrams(na);
  const mapB = getBigrams(nb);
  let intersection = 0;
  let totalA = 0;
  let totalB = 0;
  for (const count of mapA.values()) totalA += count;
  for (const count of mapB.values()) totalB += count;

  for (const [bg, countA] of mapA.entries()) {
    const countB = mapB.get(bg) || 0;
    intersection += Math.min(countA, countB);
  }
  if (totalA + totalB === 0) return 0;
  return (2 * intersection) / (totalA + totalB);
}

function toCalendarDayMs(d: Date): number {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

export function dateOverlapScore(
  startA: Date,
  endA: Date,
  startB: Date,
  endB: Date
): number {
  const sA = toCalendarDayMs(startA);
  const eA = toCalendarDayMs(endA);
  const sB = toCalendarDayMs(startB);
  const eB = toCalendarDayMs(endB);

  // Exact Day-Month-Year overlap
  if (sA <= eB && sB <= eA) return 1;

  // Within 1-2 calendar days
  const diffDays = Math.min(Math.abs(sA - eB), Math.abs(sB - eA)) / (1000 * 60 * 60 * 24);
  if (diffDays <= 1) return 0.7;
  if (diffDays <= 2) return 0.35;
  return 0;
}

export function geoVenueScore(
  venueA: string,
  latA: number,
  lngA: number,
  venueB: string,
  latB: number,
  lngB: number
): number {
  const textSim = diceSimilarity(venueA, venueB);
  const genericA = !venueA || venueA.trim() === "จังหวัดขอนแก่น";
  const genericB = !venueB || venueB.trim() === "จังหวัดขอนแก่น";
  const distKm = haversineDistanceKm(latA, lngA, latB, lngB);
  let distSim = distKm <= 0.5 ? 1 : distKm <= 2 ? 0.8 : distKm <= 5 ? 0.4 : 0;
  // Avoid inflating score when both events only use the generic district center
  if (genericA && genericB) {
    distSim = Math.min(distSim, 0.45);
  }
  return Math.max(textSim, distSim);
}

export type DedupDecision = "AUTO_MERGE" | "UNCERTAIN";

export interface DuplicateMatchResult {
  matchedEventId: string;
  similarityScore: number;
  decision: DedupDecision;
  reason: string;
  breakdown: {
    titleScore: number;
    dateScore: number;
    geoScore: number;
  };
}

function extractEditionNumber(title: string): number | null {
  const m = title.match(/(?:ครั้งที่|ฉบับที่|no\.?|edition|#)\s*(\d+)/i);
  return m ? Number(m[1]) : null;
}

function extractExplicitYearCE(title: string): number | null {
  const m = title.match(/\b(25\d{2}|20\d{2})\b/);
  if (!m) return null;
  const y = Number(m[1]);
  return y > 2400 ? y - 543 : y;
}

export function evaluateDuplicate(
  incoming: {
    title: string;
    startDate: Date;
    endDate: Date;
    venueName: string;
    lat: number;
    lng: number;
  },
  existingEvents: Array<{
    id: string;
    title: string;
    startDate: Date;
    endDate: Date;
    venueName: string;
    lat: number;
    lng: number;
  }>
): DuplicateMatchResult | null {
  let best: DuplicateMatchResult | null = null;
  const incomingEdition = extractEditionNumber(incoming.title);
  const incomingYear = extractExplicitYearCE(incoming.title);

  for (const ev of existingEvents) {
    // Edition conflict check: e.g. "ครั้งที่ 15" vs "ครั้งที่ 16" are different editions/events
    const existingEdition = extractEditionNumber(ev.title);
    if (incomingEdition !== null && existingEdition !== null && incomingEdition !== existingEdition) {
      continue;
    }

    // Explicit year conflict check in title or event start year (e.g. 2025 vs 2026)
    const existingYear = extractExplicitYearCE(ev.title);
    if (incomingYear !== null && existingYear !== null && incomingYear !== existingYear) {
      continue;
    }
    if (incoming.startDate.getFullYear() !== ev.startDate.getFullYear()) {
      continue;
    }

    const titleScore = diceSimilarity(incoming.title, ev.title);
    // Gate: A single venue (e.g. KICE / convention center) can host multiple different events in different rooms on the same day.
    // Never flag as duplicate unless the event titles themselves share meaningful similarity (>= 45%).
    if (titleScore < 0.45) continue;

    const dateScore = dateOverlapScore(incoming.startDate, incoming.endDate, ev.startDate, ev.endDate);
    // Day-Month-Year check: if dates don't overlap and are > 2 days apart (different month/day), treat as separate event/round
    if (dateScore === 0) continue;

    const geoScore = geoVenueScore(incoming.venueName, incoming.lat, incoming.lng, ev.venueName, ev.lat, ev.lng);

    const total = Math.round((titleScore * 0.7 + dateScore * 0.15 + geoScore * 0.15) * 100);
    // High confidence AUTO_MERGE requires Title + Date + Venue/Location all matching strongly
    const isHighConfidence =
      (titleScore >= 0.85 && dateScore >= 0.7 && geoScore >= 0.5) ||
      (total >= 88 && titleScore >= 0.8);
    const decision: DedupDecision = isHighConfidence ? "AUTO_MERGE" : "UNCERTAIN";
    const reason = isHighConfidence
      ? "ระบบมั่นใจว่าซ้ำกัน (ชื่อ + วันเวลา + สถานที่ตรงกัน) — รวมแหล่งที่มาอัตโนมัติ"
      : "ชื่อกิจกรรมคล้ายกันและจัดช่วงเดียวกัน — ส่งให้แอดมินตรวจสอบ (อาจเป็นคนละห้องในสถานที่เดียวกัน)";

    if (!best || total > best.similarityScore) {
      best = {
        matchedEventId: ev.id,
        similarityScore: total,
        decision,
        reason,
        breakdown: {
          titleScore: Math.round(titleScore * 100),
          dateScore: Math.round(dateScore * 100),
          geoScore: Math.round(geoScore * 100),
        },
      };
    }
  }

  return best && best.similarityScore >= 65 ? best : null;
}
