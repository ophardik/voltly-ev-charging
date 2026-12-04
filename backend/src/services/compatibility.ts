import { readJsonFile } from './dataStore';
import { Charger, Connector } from '../types/charger';
import { CompatibilityInfo } from '../types/enriched';

interface ConnectorAliases {
  connectorAliases: Record<string, string[]>;
}

function loadAliases(): Record<string, string[]> {
  return readJsonFile<ConnectorAliases>('operators.json').connectorAliases;
}

function normalizeConnector(type: string): string {
  return type.trim().toLowerCase();
}

function connectorMatches(carConnector: string, stationType: string, aliases: Record<string, string[]>): boolean {
  const carNorm = normalizeConnector(carConnector);
  const stationNorm = normalizeConnector(stationType);

  if (carNorm === stationNorm) return true;
  if (stationNorm.includes(carNorm) || carNorm.includes(stationNorm)) return true;

  for (const [canonical, variants] of Object.entries(aliases)) {
    const all = [canonical, ...variants].map(normalizeConnector);
    if (all.includes(carNorm) && all.includes(stationNorm)) return true;
    if (all.includes(carNorm) && variants.some((v) => stationNorm.includes(normalizeConnector(v)))) {
      return true;
    }
  }

  if (carConnector === 'CCS2' && (stationNorm.includes('ccs') || stationNorm.includes('combo'))) {
    return true;
  }

  return false;
}

export function assessCompatibility(
  charger: Charger,
  carConnector: string,
  carMaxDcKw: number,
  carMaxAcKw: number
): CompatibilityInfo {
  const aliases = loadAliases();
  const matchingConnectors = charger.connectors.filter((c) =>
    connectorMatches(carConnector, c.type, aliases)
  );

  if (matchingConnectors.length === 0) {
    return {
      compatible: false,
      carConnector,
      matchingConnectors: [],
      maxCompatiblePowerKw: null,
      chargeEstimateLabel: 'Not compatible',
      warning: `Your ${carConnector} car cannot use connectors at this station`,
    };
  }

  const dcMatches = matchingConnectors.filter((c) => c.currentType === 'DC');
  const acMatches = matchingConnectors.filter((c) => c.currentType === 'AC');
  const bestMatch = [...dcMatches, ...acMatches].sort(
    (a, b) => (b.powerKw ?? 0) - (a.powerKw ?? 0)
  )[0];

  const stationKw = bestMatch?.powerKw ?? charger.powerKw ?? 0;
  const isDc = bestMatch?.currentType === 'DC';
  const carCap = isDc ? carMaxDcKw : carMaxAcKw;
  const effectiveKw = stationKw > 0 ? Math.min(stationKw, carCap) : carCap;

  let chargeEstimateLabel = `Up to ${effectiveKw} kW`;
  let warning: string | undefined;

  if (isDc && effectiveKw < 25) {
    warning = 'Slow DC — expect longer charge times';
  } else if (!isDc && carMaxDcKw >= 25) {
    chargeEstimateLabel = `AC only · ~${effectiveKw} kW`;
    warning = 'AC charge — much slower than DC fast charge';
  }

  return {
    compatible: true,
    carConnector,
    matchingConnectors,
    maxCompatiblePowerKw: effectiveKw > 0 ? effectiveKw : null,
    chargeEstimateLabel,
    warning,
  };
}

export function filterCompatibleChargers(
  chargers: Charger[],
  carConnector: string,
  carMaxDcKw: number,
  carMaxAcKw: number,
  compatibleOnly: boolean
): Charger[] {
  if (!compatibleOnly) return chargers;
  return chargers.filter(
    (c) => assessCompatibility(c, carConnector, carMaxDcKw, carMaxAcKw).compatible
  );
}

export function sortByCompatibilityAndDistance(
  chargers: Charger[],
  carConnector: string,
  carMaxDcKw: number,
  carMaxAcKw: number
): Charger[] {
  return [...chargers].sort((a, b) => {
    const ca = assessCompatibility(a, carConnector, carMaxDcKw, carMaxAcKw);
    const cb = assessCompatibility(b, carConnector, carMaxDcKw, carMaxAcKw);
    if (ca.compatible !== cb.compatible) return ca.compatible ? -1 : 1;
    return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
  });
}
