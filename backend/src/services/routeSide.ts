import { RouteSideWarning } from '../types/enriched';

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function bearing(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLng = toRad(lng2 - lng1);
  const y = Math.sin(dLng) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getRouteBearingAtDistance(
  route: Array<[number, number]>,
  targetDistKm: number
): number | null {
  if (route.length < 2) return null;

  let accumulated = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const [lat1, lng1] = route[i];
    const [lat2, lng2] = route[i + 1];
    const segLen = haversineKm(lat1, lng1, lat2, lng2);

    if (accumulated + segLen >= targetDistKm || i === route.length - 2) {
      return bearing(lat1, lng1, lat2, lng2);
    }
    accumulated += segLen;
  }

  const [aLat, aLng] = route[route.length - 2];
  const [bLat, bLng] = route[route.length - 1];
  return bearing(aLat, aLng, bLat, bLng);
}

export function assessRouteSide(
  route: Array<[number, number]>,
  distAlongKm: number,
  chargerLat: number,
  chargerLng: number
): { side: RouteSideWarning; message?: string; detourKmEstimate?: number } {
  const routeBearing = getRouteBearingAtDistance(route, distAlongKm);
  if (routeBearing === null) return { side: 'unknown' };

  let nearestIdx = 0;
  let minDist = Infinity;
  for (let i = 0; i < route.length; i++) {
    const d = haversineKm(route[i][0], route[i][1], chargerLat, chargerLng);
    if (d < minDist) {
      minDist = d;
      nearestIdx = i;
    }
  }

  const refIdx = Math.min(nearestIdx + 1, route.length - 1);
  const [refLat, refLng] = route[nearestIdx];
  const toCharger = bearing(refLat, refLng, chargerLat, chargerLng);
  let diff = Math.abs(toCharger - routeBearing);
  if (diff > 180) diff = 360 - diff;

  if (minDist > 5) return { side: 'unknown' };

  if (diff > 90 && diff < 270) {
    return {
      side: 'opposite_side',
      message: 'Stop may be on opposite carriageway — U-turn or extra distance likely',
      detourKmEstimate: Math.round(minDist * 2 * 10) / 10,
    };
  }

  return { side: 'same_side' };
}
