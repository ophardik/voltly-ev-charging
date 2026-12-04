import { EnrichedCharger, PanicStationResult } from '../types/enriched';
import { computeSocAfterDriveKm } from './tripPlanning';

export interface PanicSearchParams {
  lat: number;
  lng: number;
  currentSoc: number;
  batteryCapacityKwh: number;
  efficiencyKwhPer100km: number;
  carConnector: string;
  carMaxDcKw: number;
  carMaxAcKw: number;
  safetyBufferSoc?: number;
}

export function rankPanicStations(
  stations: EnrichedCharger[],
  params: PanicSearchParams
): PanicStationResult[] {
  const buffer = params.safetyBufferSoc ?? 8;

  return stations
    .map((station) => {
      const distKm = station.distanceKm ?? haversineKm(params.lat, params.lng, station.latitude, station.longitude);
      const arrivalSoc = computeSocAfterDriveKm(
        params.currentSoc,
        distKm,
        params.batteryCapacityKwh,
        params.efficiencyKwhPer100km
      );
      const reachable = arrivalSoc >= buffer;
      const compatible = station.compatibility?.compatible ?? false;

      let priorityScore = 0;
      if (compatible) priorityScore += 100;
      if (reachable) priorityScore += 50;
      if (station.availability.availablePorts !== null && station.availability.availablePorts > 0) {
        priorityScore += 30;
      }
      if (station.availability.community.latestType === 'available') priorityScore += 20;
      if (station.availability.community.latestType === 'closed') priorityScore -= 40;
      if (station.isFastCharge) priorityScore += 10;
      priorityScore -= distKm * 2;
      if (station.compatibility?.maxCompatiblePowerKw) {
        priorityScore += Math.min(station.compatibility.maxCompatiblePowerKw / 10, 15);
      }

      return {
        ...station,
        reachable,
        arrivalSocEstimate: Math.round(arrivalSoc),
        priorityScore: Math.round(priorityScore * 10) / 10,
      };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore);
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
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
