import { Charger } from '../types/charger';
import { EnrichedCharger } from '../types/enriched';
import { resolveOperator } from './operators';
import { assessCompatibility } from './compatibility';
import { getHonestAvailability } from './honestAvailability';

export interface EnrichmentOptions {
  carConnector?: string;
  carMaxDcKw?: number;
  carMaxAcKw?: number;
}

export function enrichCharger(charger: Charger, options: EnrichmentOptions = {}): EnrichedCharger {
  const operatorGuide = resolveOperator(charger.operator);
  const availability = getHonestAvailability(charger);

  let compatibility;
  if (options.carConnector && options.carMaxDcKw !== undefined && options.carMaxAcKw !== undefined) {
    compatibility = assessCompatibility(
      charger,
      options.carConnector,
      options.carMaxDcKw,
      options.carMaxAcKw
    );
  }

  return {
    ...charger,
    operatorGuide,
    compatibility,
    availability,
    pricingSource: 'estimated',
    dataSource: 'ocm',
  };
}

export function enrichChargers(
  chargers: Charger[],
  options: EnrichmentOptions = {}
): EnrichedCharger[] {
  return chargers.map((c) => enrichCharger(c, options));
}
