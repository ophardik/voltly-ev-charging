import { EvVsPetrolComparison } from '../types/enriched';

const DEFAULT_PETROL_PRICE_INR = 102;
const DEFAULT_PETROL_KM_PER_LITER = 15;

export function compareEvVsPetrol(params: {
  distanceKm: number;
  efficiencyKwhPer100km: number;
  evCostPerKwh: number;
  petrolPricePerLiter?: number;
  petrolKmPerLiter?: number;
}): EvVsPetrolComparison {
  const petrolPrice = params.petrolPricePerLiter ?? DEFAULT_PETROL_PRICE_INR;
  const petrolKmPerL = params.petrolKmPerLiter ?? DEFAULT_PETROL_KM_PER_LITER;

  const evEnergyKwh = Math.round((params.distanceKm / 100) * params.efficiencyKwhPer100km * 100) / 100;
  const evEstimatedCostInr = Math.round(evEnergyKwh * params.evCostPerKwh * 100) / 100;
  const petrolLiters = Math.round((params.distanceKm / petrolKmPerL) * 100) / 100;
  const petrolEstimatedCostInr = Math.round(petrolLiters * petrolPrice * 100) / 100;
  const savingsInr = Math.round((petrolEstimatedCostInr - evEstimatedCostInr) * 100) / 100;

  const message =
    savingsInr > 0
      ? `EV saves ~₹${savingsInr} vs petrol for this ${Math.round(params.distanceKm)} km trip (estimates)`
      : `Petrol may cost less for this trip — EV advantage varies by home charging rates`;

  return {
    distanceKm: Math.round(params.distanceKm * 10) / 10,
    evEstimatedCostInr,
    petrolEstimatedCostInr,
    savingsInr,
    evEnergyKwh,
    petrolLiters,
    petrolPricePerLiter: petrolPrice,
    efficiencyKwhPer100km: params.efficiencyKwhPer100km,
    message,
  };
}
