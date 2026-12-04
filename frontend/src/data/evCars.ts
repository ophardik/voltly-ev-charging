export interface EvCar {
  id: string;
  brand: string;
  model: string;
  year: number;
  batteryKwh: number;
  usableKwh: number;
  maxDcKw: number;
  maxAcKw: number;
  efficiencyKwhPer100km: number;
  rangeKm: number;
  connector: string;
  segment: string;
}

/** Offline fallback only — app loads live default from /api/default-location */
export const FALLBACK_DEFAULT_LOCATION = { lat: 28.6139, lng: 77.209, name: 'New Delhi' };

export function getRangeKm(car: EvCar, soc: number): number {
  return Math.round((soc / 100) * car.rangeKm);
}

export function getKwhRemaining(car: EvCar, soc: number): number {
  return Math.round((soc / 100) * car.usableKwh * 10) / 10;
}

export function getKwhToCharge(car: EvCar, currentSoc: number, targetSoc: number): number {
  return Math.round(((targetSoc - currentSoc) / 100) * car.usableKwh * 10) / 10;
}
