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

export interface CityLocation {
  lat: number;
  lng: number;
  name: string;
}

export interface CitiesData {
  default: CityLocation;
  popular: Array<{ name: string; lat: number; lng: number }>;
  aliases: Record<string, CityLocation>;
}

export interface PricingData {
  currency: string;
  defaultAcRateInr: number;
  defaultDcRateInr: number;
  sessionFeeInr: number;
  operators: Record<string, number>;
}

export interface PricingInfo {
  perKwh: number;
  sessionFee: number;
  currency: string;
}
