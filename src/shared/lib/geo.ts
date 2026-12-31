export interface GeoCoords {
  lat: number;
  lng: number;
}

export const FAR_CINEMA_THRESHOLD_KM = 30;

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistanceKm(km: number): string {
  if (!Number.isFinite(km) || km < 0) return '';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function getCinemaDistanceKm(
  cinema: { lat?: number | null; lng?: number | null } | null | undefined,
  coords: GeoCoords | null,
): number | null {
  if (!coords || !cinema || cinema.lat == null || cinema.lng == null) return null;
  return calculateDistanceKm(coords.lat, coords.lng, cinema.lat, cinema.lng);
}

export function sortCinemasByDistance<T extends { lat?: number | null; lng?: number | null }>(
  cinemas: T[],
  coords: GeoCoords | null,
): T[] {
  if (!coords) return cinemas;
  return cinemas
    .map((cinema, index) => ({
      cinema,
      index,
      dist: cinema.lat != null && cinema.lng != null
        ? calculateDistanceKm(coords.lat, coords.lng, cinema.lat, cinema.lng)
        : Number.POSITIVE_INFINITY,
    }))
    .sort((a, b) => (a.dist !== b.dist ? a.dist - b.dist : a.index - b.index))
    .map((item) => item.cinema);
}
