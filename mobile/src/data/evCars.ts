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

export interface ChargeMode {
  id: string;
  label: string;
  kw: number;
  isFastCharge: boolean;
}

export function getRangeKm(car: EvCar, soc: number) {
  return Math.round((soc / 100) * car.rangeKm);
}

export function getKwhRemaining(car: EvCar, soc: number) {
  return Math.round((soc / 100) * car.usableKwh * 10) / 10;
}

export function getKwhToCharge(car: EvCar, currentSoc: number, targetSoc: number) {
  return Math.round(((targetSoc - currentSoc) / 100) * car.usableKwh * 10) / 10;
}
