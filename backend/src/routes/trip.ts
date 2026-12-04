import { Router, Request, Response } from 'express';
import { fetchNearbyChargers } from '../services/openChargeMap';
import { fetchRoute, planTrip } from '../services/tripPlanning';
import { enrichTripWithPlaces } from '../services/tripEnrichment';
import { assessTripRisk } from '../services/tripRisk';
import { compareEvVsPetrol } from '../services/evVsPetrol';
import { getChargerPricing } from '../services/pricing';
import { resolveOperator } from '../services/operators';
import { Charger } from '../types/charger';

const router = Router();

function dedupePoints(points: Array<[number, number]>): Array<[number, number]> {
  const seen = new Set<string>();
  return points.filter(([lat, lng]) => {
    const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function fetchChargersAlongRoute(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  routeCoordinates: Array<[number, number]>,
  distanceKm: number
): Promise<Charger[]> {
  const samplePoints: Array<[number, number]> = [
    [originLat, originLng],
    [destLat, destLng],
  ];

  if (routeCoordinates.length > 4) {
    const stepKm = distanceKm > 600 ? 50 : distanceKm > 300 ? 60 : 80;
    for (let d = stepKm; d < distanceKm; d += stepKm) {
      const frac = d / distanceKm;
      const idx = Math.min(
        routeCoordinates.length - 1,
        Math.floor(routeCoordinates.length * frac)
      );
      samplePoints.push(routeCoordinates[idx]);
    }

    for (const frac of [0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 0.9]) {
      const idx = Math.min(
        routeCoordinates.length - 1,
        Math.floor(routeCoordinates.length * frac)
      );
      samplePoints.push(routeCoordinates[idx]);
    }
  }

  const points = dedupePoints(samplePoints);
  const searchRadius = Math.min(Math.max(30, Math.ceil(distanceKm / 4)), 100);
  const seen = new Map<number, Charger>();

  for (const [lat, lng] of points) {
    try {
      const batch = await fetchNearbyChargers(lat, lng, searchRadius);
      for (const charger of batch) {
        if (!seen.has(charger.id)) seen.set(charger.id, charger);
      }
    } catch {
      /* continue other points */
    }
  }

  return Array.from(seen.values());
}

router.post('/', async (req: Request, res: Response) => {
  const {
    originLat,
    originLng,
    destLat,
    destLng,
    originName,
    destName,
    batteryCapacityKwh,
    startSoc,
    targetArrivalSoc,
    carMaxChargeKw,
    efficiencyKwhPer100km,
    conservativeMode,
  } = req.body as {
    originLat?: number;
    originLng?: number;
    destLat?: number;
    destLng?: number;
    originName?: string;
    destName?: string;
    batteryCapacityKwh?: number;
    startSoc?: number;
    targetArrivalSoc?: number;
    carMaxChargeKw?: number;
    efficiencyKwhPer100km?: number;
    conservativeMode?: boolean;
  };

  if (
    originLat === undefined ||
    originLng === undefined ||
    destLat === undefined ||
    destLng === undefined ||
    batteryCapacityKwh === undefined ||
    startSoc === undefined
  ) {
    res.status(400).json({
      error:
        'originLat, originLng, destLat, destLng, batteryCapacityKwh, and startSoc are required',
    });
    return;
  }

  try {
    const route = await fetchRoute(originLat, originLng, destLat, destLng);
    const chargers = await fetchChargersAlongRoute(
      originLat,
      originLng,
      destLat,
      destLng,
      route.coordinates,
      route.distanceKm
    );

    const efficiency =
      (efficiencyKwhPer100km ?? 17) * (conservativeMode ? 1.15 : 1);

    const trip = planTrip(
      route.coordinates,
      route.distanceKm,
      route.durationMinutes,
      chargers,
      batteryCapacityKwh,
      startSoc,
      targetArrivalSoc ?? 20,
      originName ?? 'Your location',
      destName ?? 'Destination',
      originLat,
      originLng,
      destLat,
      destLng,
      carMaxChargeKw ?? 150,
      efficiency
    );

    const enriched = await enrichTripWithPlaces(trip);
    const risk = assessTripRisk(trip, trip.stops);
    const pricing = getChargerPricing('', true);
    const evVsPetrol = compareEvVsPetrol({
      distanceKm: trip.totalDistanceKm,
      efficiencyKwhPer100km: efficiency,
      evCostPerKwh: pricing.perKwh,
    });

    const stopsWithOperators = enriched.stops.map((stop) => ({
      ...stop,
      operatorGuide: resolveOperator(stop.charger.operator),
    }));

    res.json({
      success: true,
      disclaimer: 'Trip plan uses estimates. Verify stops, pricing, and availability before travel.',
      data: {
        ...enriched,
        stops: stopsWithOperators,
        risk,
        evVsPetrol,
      },
      chargersFound: chargers.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Trip planning failed';
    res.status(502).json({ error: message });
  }
});

export default router;
