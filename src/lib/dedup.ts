import { haversineDistanceKm } from "./geo";

export function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .replace(/[\u0E47-\u0E4E]/g, "") // strip Thai tone/diacritic marks for fuzzy compare
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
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
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  if (na.includes(nb) || nb.includes(na)) {
    return Math.min(0.95, Math.max(na.length, nb.length) > 0 ? Math.min(na.length, nb.length) / Math.max(na.length, nb.length) + 0.25 : 0.8);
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

export function dateOverlapScore(
  startA: Date,
  endA: Date,
  startB: Date,
  endB: Date
): number {
  const sA = startA.getTime();
  const eA = endA.getTime();
  const sB = startB.getTime();
  const eB = endB.getTime();

  // Direct overlap
  if (sA <= eB && sB <= eA) return 1;

  // Within 2 days
  const diffDays = Math.min(Math.abs(sA - eB), Math.abs(sB - eA)) / (1000 * 60 * 60 * 24);
  if (diffDays <= 1) return 0.7;
  if (diffDays <= 3) return 0.35;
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
  const distKm = haversineDistanceKm(latA, lngA, latB, lngB);
  const distSim = distKm <= 0.5 ? 1 : distKm <= 2 ? 0.8 : distKm <= 5 ? 0.4 : 0;
  return Math.max(textSim, distSim);
}

export interface DuplicateMatchResult {
  matchedEventId: string;
  similarityScore: number;
  breakdown: {
    titleScore: number;
    dateScore: number;
    geoScore: number;
  };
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

  for (const ev of existingEvents) {
    const titleScore = diceSimilarity(incoming.title, ev.title);
    const dateScore = dateOverlapScore(incoming.startDate, incoming.endDate, ev.startDate, ev.endDate);
    const geoScore = geoVenueScore(incoming.venueName, incoming.lat, incoming.lng, ev.venueName, ev.lat, ev.lng);

    const total = Math.round((titleScore * 0.5 + dateScore * 0.25 + geoScore * 0.25) * 100);
    if (!best || total > best.similarityScore) {
      best = {
        matchedEventId: ev.id,
        similarityScore: total,
        breakdown: {
          titleScore: Math.round(titleScore * 100),
          dateScore: Math.round(dateScore * 100),
          geoScore: Math.round(geoScore * 100),
        },
      };
    }
  }

  return best && best.similarityScore >= 55 ? best : null;
}
