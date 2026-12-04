import { Charger } from '../types/charger';
import { RouteSideWarning, BackupStopInfo } from '../types/enriched';
import { calculateCharging } from './charging';
import { getChargerPricing } from './pricing';
import { getHonestAvailability } from './honestAvailability';
import { assessRouteSide } from './routeSide';

export interface TripWaypoint {
  lat: number;
  lng: number;
  name: string;
}

export interface NearbyPlace {
  name: string;
  type: 'restaurant' | 'cafe' | 'mall' | 'dhaba' | 'food';
  distanceM: number;
  lat: number;
  lng: number;
}

export interface TripChargingStop {
  charger: Charger;
  arrivalSoc: number;
  departureSoc: number;
  chargeTimeMinutes: number;
  chargeCost: number;
  distanceFromStartKm: number;
  driveKmFromPrevious: number;
  driveMinutesFromPrevious: number;
  availablePorts: number;
  minutesUntilFree: number | null;
  connectorSummary?: string;
  nearbyPlaces?: NearbyPlace[];
  isEstimated?: boolean;
  locationName?: string;
  kmMarker?: number;
  breakSuggestion?: string;
  routeSide?: RouteSideWarning;
  routeSideMessage?: string;
  backupStop?: BackupStopInfo | null;
}

export interface TripTimelineStep {
  type: 'start' | 'drive' | 'charge' | 'arrive';
  title: string;
  subtitle?: string;
  details?: string;
  durationMinutes?: number;
  distanceKm?: number;
  socFrom?: number;
  socTo?: number;
  cost?: number;
  lat?: number;
  lng?: number;
  nearbyPlaces?: NearbyPlace[];
  stopIndex?: number;
  breakSuggestion?: string;
  isEstimated?: boolean;
  locationName?: string;
  kmMarker?: number;
}

export type TripPlanStatus = 'direct' | 'with_stops' | 'infeasible' | 'needs_more_chargers';

export interface TripPlan {
  origin: TripWaypoint;
  destination: TripWaypoint;
  totalDistanceKm: number;
  totalDriveTimeMinutes: number;
  totalChargeTimeMinutes: number;
  totalCost: number;
  stops: TripChargingStop[];
  routeCoordinates: Array<[number, number]>;
  batteryCapacityKwh: number;
  startSoc: number;
  arrivalSoc: number;
  timeline?: TripTimelineStep[];
  status: TripPlanStatus;
  feasible: boolean;
  maxRangeAtStartKm: number;
  estimatedArrivalIfDirect: number;
  targetArrivalSoc: number;
  message: string;
}

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function distanceToSegmentKm(
  pointLat: number,
  pointLng: number,
  segStart: [number, number],
  segEnd: [number, number]
): number {
  const [lat1, lng1] = segStart;
  const [lat2, lng2] = segEnd;
  const segLen = haversineKm(lat1, lng1, lat2, lng2);
  if (segLen === 0) return haversineKm(pointLat, pointLng, lat1, lng1);

  const t = Math.max(
    0,
    Math.min(
      1,
      ((pointLat - lat1) * (lat2 - lat1) + (pointLng - lng1) * (lng2 - lng1)) /
        (segLen * segLen)
    )
  );
  const projLat = lat1 + t * (lat2 - lat1);
  const projLng = lng1 + t * (lng2 - lng1);
  return haversineKm(pointLat, pointLng, projLat, projLng);
}

function segmentProjectionT(
  pointLat: number,
  pointLng: number,
  segStart: [number, number],
  segEnd: [number, number]
): number {
  const [lat1, lng1] = segStart;
  const [lat2, lng2] = segEnd;
  const latScale = 111;
  const lngScale = 111 * Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180));
  const dx = (lat2 - lat1) * latScale;
  const dy = (lng2 - lng1) * lngScale;
  const px = (pointLat - lat1) * latScale;
  const py = (pointLng - lng1) * lngScale;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return 0;
  return Math.max(0, Math.min(1, (px * dx + py * dy) / lenSq));
}

function distanceAlongRouteKm(
  chargerLat: number,
  chargerLng: number,
  route: Array<[number, number]>
): number {
  let minDist = Infinity;
  let bestDistAlong = 0;
  let accumulated = 0;

  for (let i = 0; i < route.length - 1; i++) {
    const segStart = route[i];
    const segEnd = route[i + 1];
    const segLen = haversineKm(segStart[0], segStart[1], segEnd[0], segEnd[1]);
    const dist = distanceToSegmentKm(chargerLat, chargerLng, segStart, segEnd);

    if (dist < minDist) {
      minDist = dist;
      const t = segmentProjectionT(chargerLat, chargerLng, segStart, segEnd);
      bestDistAlong = accumulated + segLen * t;
    }
    accumulated += segLen;
  }

  return bestDistAlong;
}

function getPointAtDistanceKm(
  route: Array<[number, number]>,
  targetKm: number
): { lat: number; lng: number } {
  let accumulated = 0;

  for (let i = 0; i < route.length - 1; i++) {
    const segStart = route[i];
    const segEnd = route[i + 1];
    const segLen = haversineKm(segStart[0], segStart[1], segEnd[0], segEnd[1]);

    if (accumulated + segLen >= targetKm || i === route.length - 2) {
      const t = segLen > 0 ? Math.max(0, Math.min(1, (targetKm - accumulated) / segLen)) : 0;
      return {
        lat: segStart[0] + t * (segEnd[0] - segStart[0]),
        lng: segStart[1] + t * (segEnd[1] - segStart[1]),
      };
    }
    accumulated += segLen;
  }

  const last = route[route.length - 1];
  return { lat: last[0], lng: last[1] };
}

let syntheticChargerId = -1000;

function createPlannedCharger(
  lat: number,
  lng: number,
  stopIndex: number,
  distAlongKm: number,
  totalDistanceKm: number,
  carMaxChargeKw: number
): Charger {
  syntheticChargerId -= 1;
  const remaining = Math.max(0, Math.round(totalDistanceKm - distAlongKm));
  return {
    id: syntheticChargerId,
    name: `Highway charging stop ${stopIndex}`,
    address: `Route km ${Math.round(distAlongKm)} · ${remaining} km to destination`,
    city: 'On route',
    latitude: lat,
    longitude: lng,
    operator: 'Search chargers nearby on map',
    connectors: [
      {
        type: 'CCS2',
        powerKw: Math.min(carMaxChargeKw, 50),
        quantity: 2,
        currentType: 'DC',
      },
    ],
    isFastCharge: carMaxChargeKw >= 25,
    powerKw: Math.min(carMaxChargeKw, 50),
    usageType: 'Public',
    status: 'Planned stop',
    distanceKm: null,
  };
}

interface RouteChargerCandidate {
  charger: Charger;
  distAlong: number;
  detour: number;
  isEstimated: boolean;
}

export function computeRangeKm(
  soc: number,
  batteryCapacityKwh: number,
  efficiencyKwhPer100km: number,
  safetyFactor = 0.85
): number {
  if (soc <= 0 || batteryCapacityKwh <= 0 || efficiencyKwhPer100km <= 0) return 0;
  return (soc / 100) * batteryCapacityKwh / (efficiencyKwhPer100km / 100) * safetyFactor;
}

export function computeSocAfterDriveKm(
  fromSoc: number,
  km: number,
  batteryCapacityKwh: number,
  efficiencyKwhPer100km: number
): number {
  const energyUsed = (km / 100) * efficiencyKwhPer100km;
  return fromSoc - (energyUsed / batteryCapacityKwh) * 100;
}

export async function fetchRoute(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): Promise<{ coordinates: Array<[number, number]>; distanceKm: number; durationMinutes: number }> {
  const url = `https://router.project-osrm.org/route/v1/driving/${originLng},${originLat};${destLng},${destLat}?overview=full&geometries=geojson`;

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Routing failed');

    const data = (await response.json()) as {
      routes?: Array<{
        distance: number;
        duration: number;
        geometry: { coordinates: Array<[number, number]> };
      }>;
    };

    const route = data.routes?.[0];
    if (!route) throw new Error('No route found');

    const coordinates = route.geometry.coordinates.map(
      ([lng, lat]) => [lat, lng] as [number, number]
    );

    return {
      coordinates,
      distanceKm: route.distance / 1000,
      durationMinutes: Math.ceil(route.duration / 60),
    };
  } catch {
    const coordinates: Array<[number, number]> = [
      [originLat, originLng],
      [destLat, destLng],
    ];
    const distanceKm = haversineKm(originLat, originLng, destLat, destLng);
    return {
      coordinates,
      distanceKm,
      durationMinutes: Math.ceil((distanceKm / 80) * 60),
    };
  }
}

function buildTripMessage(
  status: TripPlanStatus,
  totalDistanceKm: number,
  maxRangeAtStartKm: number,
  startSoc: number,
  stopsCount: number,
  arrivalSoc: number,
  estimatedStops: number
): string {
  switch (status) {
    case 'direct':
      return `This ${Math.round(totalDistanceKm)} km trip is within your ${Math.round(maxRangeAtStartKm)} km range at ${startSoc}% charge. No charging needed.`;
    case 'with_stops':
      if (estimatedStops > 0) {
        return `Full ${Math.round(totalDistanceKm)} km plan to destination with ${stopsCount} stop${stopsCount === 1 ? '' : 's'} (${estimatedStops} planned on highway — find nearby chargers on map). Est. arrival: ${arrivalSoc}%.`;
      }
      return `Full ${Math.round(totalDistanceKm)} km plan with ${stopsCount} charging stop${stopsCount === 1 ? '' : 's'}. Est. arrival battery: ${arrivalSoc}%.`;
    default:
      return `Trip plan to destination with ${stopsCount} stop${stopsCount === 1 ? '' : 's'}. Est. arrival: ${arrivalSoc}%.`;
  }
}

function pickStopCandidate(
  candidates: RouteChargerCandidate[],
  distanceCovered: number,
  maxReach: number,
  idealDist: number,
  usedIds: Set<number>,
  minArrivalSoc: number,
  currentSoc: number,
  socAfterDrive: (fromSoc: number, km: number) => number
): RouteChargerCandidate | null {
  const ahead = candidates.filter(
    (c) => !usedIds.has(c.charger.id) && c.distAlong > distanceCovered + 2
  );
  if (ahead.length === 0) return null;

  const inRange = ahead.filter((c) => c.distAlong <= maxReach);
  const pool = inRange.length > 0 ? inRange : ahead.filter((c) => c.distAlong <= maxReach * 1.2);

  let best: RouteChargerCandidate | null = null;
  let bestScore = Infinity;

  for (const c of pool) {
    const driveKm = c.distAlong - distanceCovered;
    const arrival = socAfterDrive(currentSoc, driveKm);
    if (arrival < minArrivalSoc - 5) continue;

    const score =
      Math.abs(c.distAlong - idealDist) +
      c.detour * 2 +
      (c.isEstimated ? 15 : 0);

    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }

  if (best) return best;

  const furthest = pool
    .filter((c) => socAfterDrive(currentSoc, c.distAlong - distanceCovered) >= minArrivalSoc - 5)
    .sort((a, b) => b.distAlong - a.distAlong)[0];

  return furthest ?? null;
}

function findBackupStop(
  primary: RouteChargerCandidate,
  candidates: RouteChargerCandidate[],
  usedIds: Set<number>
): BackupStopInfo | null {
  const backup = candidates
    .filter(
      (c) =>
        !usedIds.has(c.charger.id) &&
        !c.isEstimated &&
        c.charger.id !== primary.charger.id &&
        c.distAlong < primary.distAlong &&
        primary.distAlong - c.distAlong <= 35
    )
    .sort((a, b) => b.distAlong - a.distAlong)[0];

  if (!backup) return null;

  return {
    chargerId: backup.charger.id,
    name: backup.charger.name,
    operator: backup.charger.operator,
    latitude: backup.charger.latitude,
    longitude: backup.charger.longitude,
    distanceKmFromPrimary: Math.round((primary.distAlong - backup.distAlong) * 10) / 10,
  };
}

export function planTrip(
  routeCoordinates: Array<[number, number]>,
  totalDistanceKm: number,
  totalDriveTimeMinutes: number,
  chargers: Charger[],
  batteryCapacityKwh: number,
  startSoc: number,
  targetArrivalSoc: number,
  originName: string,
  destName: string,
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  carMaxChargeKw: number = 150,
  efficiencyKwhPer100km: number = 17
): TripPlan {
  syntheticChargerId = -1000;
  const MIN_ARRIVAL_AT_CHARGER = 10;
  const TARGET_CHARGE_SOC = 80;
  const MIN_WORTHWHILE_CHARGE = 12;
  const MAX_DETOUR_KM = 45;
  const RANGE_SAFETY = 0.85;

  const socAfterDrive = (fromSoc: number, km: number) =>
    computeSocAfterDriveKm(fromSoc, km, batteryCapacityKwh, efficiencyKwhPer100km);

  const safeRangeKm = (soc: number) =>
    computeRangeKm(soc, batteryCapacityKwh, efficiencyKwhPer100km, RANGE_SAFETY);

  const maxRangeAtStartKm = Math.round(safeRangeKm(startSoc) * 10) / 10;
  const estimatedArrivalIfDirect = Math.round(socAfterDrive(startSoc, totalDistanceKm));

  const computeDepartureSoc = (arrivalSoc: number, remainingKmAfterStop: number) => {
    const energyToDest = (remainingKmAfterStop / 100) * efficiencyKwhPer100km;
    const socNeeded = (energyToDest / batteryCapacityKwh) * 100 + targetArrivalSoc + 8;
    return Math.min(
      TARGET_CHARGE_SOC,
      Math.max(arrivalSoc + MIN_WORTHWHILE_CHARGE, Math.ceil(socNeeded))
    );
  };

  const realChargersOnRoute: RouteChargerCandidate[] = chargers
    .map((charger) => ({
      charger,
      distAlong: distanceAlongRouteKm(
        charger.latitude,
        charger.longitude,
        routeCoordinates
      ),
      detour: Math.min(
        ...routeCoordinates.slice(0, -1).map((seg, i) =>
          distanceToSegmentKm(
            charger.latitude,
            charger.longitude,
            seg,
            routeCoordinates[i + 1]
          )
        )
      ),
      isEstimated: false,
    }))
    .filter((c) => c.detour <= MAX_DETOUR_KM && c.distAlong >= 0)
    .sort((a, b) => a.distAlong - b.distAlong);

  const usedChargerIds = new Set<number>();
  const stops: TripChargingStop[] = [];
  let currentSoc = startSoc;
  let distanceCovered = 0;
  let totalChargeTime = 0;
  let totalCost = 0;
  let stopCounter = 0;
  let estimatedStopCount = 0;
  const maxIterations = Math.ceil(totalDistanceKm / 40) + 10;

  for (let iter = 0; iter < maxIterations && distanceCovered < totalDistanceKm - 1; iter++) {
    const remainingKm = totalDistanceKm - distanceCovered;
    const arrivalIfDirect = socAfterDrive(currentSoc, remainingKm);

    if (arrivalIfDirect >= targetArrivalSoc) break;

    const rangeNow = safeRangeKm(currentSoc);
    const maxReach = distanceCovered + rangeNow;
    const idealDist = Math.min(
      totalDistanceKm - 3,
      distanceCovered + rangeNow * 0.82
    );

    let selected = pickStopCandidate(
      realChargersOnRoute,
      distanceCovered,
      maxReach,
      idealDist,
      usedChargerIds,
      MIN_ARRIVAL_AT_CHARGER,
      currentSoc,
      socAfterDrive
    );

    if (!selected) {
      stopCounter += 1;
      const point = getPointAtDistanceKm(routeCoordinates, idealDist);
      selected = {
        charger: createPlannedCharger(
          point.lat,
          point.lng,
          stopCounter,
          idealDist,
          totalDistanceKm,
          carMaxChargeKw
        ),
        distAlong: idealDist,
        detour: 0,
        isEstimated: true,
      };
      estimatedStopCount += 1;
    }

    const driveKm = Math.round((selected.distAlong - distanceCovered) * 10) / 10;
    const arrivalSoc = Math.max(
      MIN_ARRIVAL_AT_CHARGER,
      socAfterDrive(currentSoc, Math.max(driveKm, 1))
    );
    const remainingAfterStop = totalDistanceKm - selected.distAlong;
    const arrivalIfSkipCharge = socAfterDrive(arrivalSoc, remainingAfterStop);

    if (arrivalIfSkipCharge >= targetArrivalSoc && !selected.isEstimated) {
      usedChargerIds.add(selected.charger.id);
      distanceCovered = selected.distAlong;
      currentSoc = arrivalSoc;
      continue;
    }

    const departureSoc = computeDepartureSoc(arrivalSoc, remainingAfterStop);
    const chargeGain = departureSoc - arrivalSoc;

    if (
      chargeGain < MIN_WORTHWHILE_CHARGE &&
      arrivalIfSkipCharge >= targetArrivalSoc
    ) {
      break;
    }

    const pricing = getChargerPricing(
      selected.isEstimated ? 'Generic' : selected.charger.operator,
      selected.charger.isFastCharge
    );
    const powerKw = selected.charger.powerKw ?? Math.min(carMaxChargeKw, 50);
    const calc = calculateCharging(
      arrivalSoc,
      Math.max(departureSoc, arrivalSoc + MIN_WORTHWHILE_CHARGE),
      batteryCapacityKwh,
      powerKw,
      pricing.perKwh,
      pricing.sessionFee,
      carMaxChargeKw
    );

    const honestAvail = getHonestAvailability(selected.charger);
    const sideInfo = assessRouteSide(
      routeCoordinates,
      selected.distAlong,
      selected.charger.latitude,
      selected.charger.longitude
    );
    const backupStop = selected.isEstimated
      ? null
      : findBackupStop(selected, realChargersOnRoute, usedChargerIds);

    const driveMinutes = Math.max(
      1,
      Math.ceil((driveKm / totalDistanceKm) * totalDriveTimeMinutes)
    );

    const finalDeparture = Math.round(Math.max(departureSoc, arrivalSoc + MIN_WORTHWHILE_CHARGE));

    stops.push({
      charger: selected.charger,
      arrivalSoc: Math.round(arrivalSoc),
      departureSoc: finalDeparture,
      chargeTimeMinutes: calc.estimatedTimeMinutes,
      chargeCost: calc.estimatedCost,
      distanceFromStartKm: Math.round(selected.distAlong * 10) / 10,
      driveKmFromPrevious: driveKm,
      driveMinutesFromPrevious: driveMinutes,
      availablePorts: honestAvail.availablePorts ?? 0,
      minutesUntilFree: null,
      isEstimated: selected.isEstimated,
      routeSide: sideInfo.side,
      routeSideMessage: sideInfo.message,
      backupStop,
    });

    totalChargeTime += calc.estimatedTimeMinutes;
    totalCost += calc.estimatedCost;
    currentSoc = finalDeparture;
    distanceCovered = selected.distAlong;
    usedChargerIds.add(selected.charger.id);
  }

  const finalDriveKm = totalDistanceKm - distanceCovered;
  const arrivalSoc = Math.max(5, Math.round(socAfterDrive(currentSoc, finalDriveKm)));

  const canDriveDirect =
    totalDistanceKm <= maxRangeAtStartKm && estimatedArrivalIfDirect >= targetArrivalSoc;

  const status: TripPlanStatus =
    canDriveDirect && stops.length === 0 ? 'direct' : 'with_stops';
  const feasible = true;
  const message = buildTripMessage(
    status,
    totalDistanceKm,
    maxRangeAtStartKm,
    startSoc,
    stops.length,
    arrivalSoc,
    estimatedStopCount
  );

  return {
    origin: { lat: originLat, lng: originLng, name: originName },
    destination: { lat: destLat, lng: destLng, name: destName },
    totalDistanceKm: Math.round(totalDistanceKm * 10) / 10,
    totalDriveTimeMinutes,
    totalChargeTimeMinutes: totalChargeTime,
    totalCost: Math.round(totalCost * 100) / 100,
    stops,
    routeCoordinates,
    batteryCapacityKwh,
    startSoc,
    arrivalSoc,
    status,
    feasible,
    maxRangeAtStartKm,
    estimatedArrivalIfDirect,
    targetArrivalSoc,
    message,
  };
}
