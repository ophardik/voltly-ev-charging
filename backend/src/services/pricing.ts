import { readJsonFile } from './dataStore';
import { PricingData, PricingInfo } from '../types/config';

export type { PricingInfo };

export function getPricingConfig(): PricingData {
  return readJsonFile<PricingData>('pricing.json');
}

export function getChargerPricing(operator: string, isFastCharge: boolean): PricingInfo {
  const config = getPricingConfig();
  const operatorRate = config.operators[operator];
  const perKwh =
    operatorRate ?? (isFastCharge ? config.defaultDcRateInr : config.defaultAcRateInr);

  return {
    perKwh: Math.round(perKwh * 100) / 100,
    sessionFee: config.sessionFeeInr,
    currency: config.currency,
  };
}

export function estimateChargingCost(
  energyKwh: number,
  perKwh: number,
  sessionFee: number
): number {
  return Math.round((energyKwh * perKwh + sessionFee) * 100) / 100;
}

export function getAllOperatorPricing(): PricingData {
  return getPricingConfig();
}
