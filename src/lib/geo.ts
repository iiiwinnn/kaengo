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

function isValidHotelPhotoUrl(url?: string | null): url is string {
  if (!url) return false;
  const lower = url.toLowerCase();
  if (
    lower.includes("staticmap") ||
    lower.includes("default-user") ||
    lower.includes("maps.gstatic.com") ||
    lower.includes("favicon")
  ) {
    return false;
  }
  return (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("data:image/") ||
    url.startsWith("/images/") ||
    url.startsWith("/uploads/")
  );
}

/**
 * Resolves a Google Maps URL (including short links like maps.app.goo.gl/...)
 * to extract exact coordinates (!3dLAT!4dLNG or @LAT,LNG) and any real place photo (never staticmap).
 */
export async function extractGoogleMapsInfo(mapsUrl: string): Promise<{
  lat?: number;
  lng?: number;
  photoUrl?: string;
  websiteUrl?: string;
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

    // Only accept real Google place photos (lh3/lh5.googleusercontent.com/p/...), never staticmap
    const placePhoto = html.match(/https:\/\/lh[35]\.googleusercontent\.com\/p\/[A-Za-z0-9_-]+/);
    const photoUrl = isValidHotelPhotoUrl(placePhoto?.[0]) ? placePhoto![0] : undefined;

    return { lat, lng, photoUrl };
  } catch {
    return {};
  }
}

/**
 * Resolves a real hotel photo URL in priority order:
 * 1) Explicit uploaded/provided imageUrl
 * 2) Google Places API (New) when GOOGLE_MAPS_API_KEY is configured
 * 3) Real Google Maps place photo (never staticmap)
 * 4) Official hotel website og:image (if websiteUrl provided)
 * 5) Local hotel fallback image
 */
export async function resolveHotelPhotoUrl(params: {
  hotelName: string;
  mapsUrl?: string;
  lat?: number;
  lng?: number;
  explicitImageUrl?: string | null;
  mapsPhotoUrl?: string | null;
  websiteUrl?: string | null;
}): Promise<string> {
  if (isValidHotelPhotoUrl(params.explicitImageUrl)) {
    return params.explicitImageUrl;
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  let discoveredWebsite = params.websiteUrl || undefined;

  if (apiKey) {
    try {
      const body: Record<string, unknown> = {
        textQuery: `${params.hotelName} ขอนแก่น`,
        maxResultCount: 1,
      };
      if (typeof params.lat === "number" && typeof params.lng === "number") {
        body.locationBias = {
          circle: {
            center: { latitude: params.lat, longitude: params.lng },
            radius: 5000.0,
          },
        };
      }

      const searchRes = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "places.id,places.photos,places.websiteUri",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(7000),
      });

      if (searchRes.ok) {
        const data = await searchRes.json();
        const place = data?.places?.[0];
        if (!discoveredWebsite && place?.websiteUri) {
          discoveredWebsite = place.websiteUri;
        }
        const photoName = place?.photos?.[0]?.name;
        if (photoName) {
          const mediaRes = await fetch(
            `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=1000&key=${apiKey}&skipHttpRedirect=true`,
            { signal: AbortSignal.timeout(6000) }
          );
          if (mediaRes.ok) {
            const mediaData = await mediaRes.json();
            if (isValidHotelPhotoUrl(mediaData?.photoUri)) {
              return mediaData.photoUri;
            }
          }
        }
      }
    } catch {
      // Fall through to non-API fallbacks
    }
  }

  if (isValidHotelPhotoUrl(params.mapsPhotoUrl)) {
    return params.mapsPhotoUrl;
  }

  if (discoveredWebsite && discoveredWebsite.startsWith("http")) {
    try {
      const siteRes = await fetch(discoveredWebsite, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
        signal: AbortSignal.timeout(6000),
      });
      if (siteRes.ok) {
        const siteHtml = await siteRes.text();
        const ogMatch =
          siteHtml.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
          siteHtml.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1];
        if (isValidHotelPhotoUrl(ogMatch)) {
          return ogMatch.replace(/&amp;/g, "&");
        }
      }
    } catch {
      // Ignore website fetch errors
    }
  }

  return "/images/hotels/hotel-a.jpg";
}
