import { Charger } from '../types/charger';
import { estimateChargingCost, getChargerPricing } from './pricing';

const CHARGING_EFFICIENCY = 0.92;

export interface ChargingCalculation {
  currentSoc: number;
  targetSoc: number;
  batteryCapacityKwh: number;
  energyNeededKwh: number;
  estimatedTimeMinutes: number;
  estimatedCost: number;
  chargerPowerKw: number;
  carMaxChargeKw: number;
  effectiveChargeKw: number;
  costPerKwh: number;
}

function taperFactor(soc: number): number {
  if (soc >= 80) return 0.4;
  if (soc >= 60) return 0.7;
  if (soc >= 40) return 0.9;
  return 1.0;
}

export function calculateChargingTimeMinutes(
  currentSoc: number,
  targetSoc: number,
  batteryCapacityKwh: number,
  chargerPowerKw: number,
  carMaxChargeKw?: number
): number {
  const effectiveMax = carMaxChargeKw
    ? Math.min(chargerPowerKw, carMaxChargeKw)
    : chargerPowerKw;

  let totalMinutes = 0;
  let soc = currentSoc;
  const step = 2;

  while (soc < targetSoc) {
    const nextSoc = Math.min(soc + step, targetSoc);
    const energyKwh = ((nextSoc - soc) / 100) * batteryCapacityKwh;
    const midSoc = (soc + nextSoc) / 2;
    const power = effectiveMax * taperFactor(midSoc) * CHARGING_EFFICIENCY;
    totalMinutes += (energyKwh / power) * 60;
    soc = nextSoc;
  }

  return Math.ceil(totalMinutes);
}

export function calculateCharging(
  currentSoc: number,
  targetSoc: number,
  batteryCapacityKwh: number,
  chargerPowerKw: number,
  perKwh: number,
  sessionFee: number,
  carMaxChargeKw?: number
): ChargingCalculation {
  const energyNeededKwh =
    Math.round(
      ((targetSoc - currentSoc) / 100) * batteryCapacityKwh * 100
    ) / 100;

  const carMax = carMaxChargeKw ?? chargerPowerKw;
  const effectiveChargeKw = Math.min(chargerPowerKw, carMax);

  const estimatedTimeMinutes = calculateChargingTimeMinutes(
    currentSoc,
    targetSoc,
    batteryCapacityKwh,
    chargerPowerKw,
    carMaxChargeKw
  );

  const estimatedCost = estimateChargingCost(
    energyNeededKwh,
    perKwh,
    sessionFee
  );

  return {
    currentSoc,
    targetSoc,
    batteryCapacityKwh,
    energyNeededKwh,
    estimatedTimeMinutes,
    estimatedCost,
    chargerPowerKw,
    carMaxChargeKw: carMax,
    effectiveChargeKw: Math.round(effectiveChargeKw * 10) / 10,
    costPerKwh: perKwh,
  };
}

export interface CostComparisonItem {
  chargerId: number;
  chargerName: string;
  operator: string;
  distanceKm: number | null;
  powerKw: number | null;
  isFastCharge: boolean;
  energyNeededKwh: number;
  estimatedCost: number;
  costPerKwh: number;
  sessionFee: number;
  chargingTimeMinutes: number;
  effectiveChargeKw: number;
  availablePorts: number;
  totalPorts: number;
}

export function compareChargingCosts(
  chargers: Charger[],
  currentSoc: number,
  targetSoc: number,
  batteryCapacityKwh: number,
  carMaxChargeKw: number,
  getAvailability: (id: number) => { availablePorts: number; totalPorts: number }
): CostComparisonItem[] {
  const energyNeededKwh =
    ((targetSoc - currentSoc) / 100) * batteryCapacityKwh;

  return chargers
    .map((charger) => {
      const pricing = getChargerPricing(charger.operator, charger.isFastCharge);
      const powerKw = charger.powerKw ?? 22;
      const calc = calculateCharging(
        currentSoc,
        targetSoc,
        batteryCapacityKwh,
        powerKw,
        pricing.perKwh,
        pricing.sessionFee,
        carMaxChargeKw
      );
      const avail = getAvailability(charger.id);

      return {
        chargerId: charger.id,
        chargerName: charger.name,
        operator: charger.operator,
        distanceKm: charger.distanceKm,
        powerKw: charger.powerKw,
        isFastCharge: charger.isFastCharge,
        energyNeededKwh: Math.round(energyNeededKwh * 100) / 100,
        estimatedCost: calc.estimatedCost,
        costPerKwh: pricing.perKwh,
        sessionFee: pricing.sessionFee,
        chargingTimeMinutes: calc.estimatedTimeMinutes,
        effectiveChargeKw: calc.effectiveChargeKw,
        availablePorts: avail.availablePorts,
        totalPorts: avail.totalPorts,
      };
    })
    .sort((a, b) => a.estimatedCost - b.estimatedCost);
}
