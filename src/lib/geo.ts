export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function buildGoogleMapsPlaceUrl(
  lat: number,
  lng: number,
  label?: string
): string {
  const query = label ? `${label} ${lat},${lng}` : `${lat},${lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function buildGoogleMapsDirectionsUrl(
  destLat: number,
  destLng: number,
  destName?: string
): string {
  const dest = destName ? `${destName}` : `${destLat},${destLng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${destLat},${destLng}`
  )}&destination_place_id=${encodeURIComponent(dest)}`;
}

/**
 * Resolves a Google Maps URL (including short links like maps.app.goo.gl/...)
 * to extract exact coordinates (!3dLAT!4dLNG or @LAT,LNG) and any og:image / place photo.
 */
export async function extractGoogleMapsInfo(mapsUrl: string): Promise<{
  lat?: number;
  lng?: number;
  photoUrl?: string;
}> {
  if (!mapsUrl || !mapsUrl.startsWith("http")) return {};
  try {
    const res = await fetch(mapsUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
    });

    const finalUrl = res.url || mapsUrl;
    const html = await res.text();

    let lat: number | undefined;
    let lng: number | undefined;

    // 1. Prefer exact pin coordinates (!3dLAT!4dLNG)
    const pinMatch = finalUrl.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    if (pinMatch) {
      lat = Number(pinMatch[1]);
      lng = Number(pinMatch[2]);
    } else {
      // 2. Fallback to viewport center (@LAT,LNG)
      const atMatch = finalUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
      if (atMatch) {
        lat = Number(atMatch[1]);
        lng = Number(atMatch[2]);
      }
    }

    // Check for Google Maps place photo (lh3/lh5.googleusercontent.com/p/...) or og:image
    const placePhoto = html.match(/https:\/\/lh[35]\.googleusercontent\.com\/p\/[A-Za-z0-9_-]+/);
    const ogMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
    const photoUrl = placePhoto?.[0] || ogMatch?.[1]?.replace(/&amp;/g, "&") || undefined;

    return { lat, lng, photoUrl };
  } catch {
    return {};
  }
}
