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
