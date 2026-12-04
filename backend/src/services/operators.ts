import { readJsonFile } from './dataStore';
import { OperatorGuide } from '../types/enriched';

interface OperatorEntry {
  id: string;
  names: string[];
  displayName: string;
  androidPackage?: string;
  iosScheme?: string;
  playStoreUrl: string;
  minWalletInr: number;
  paymentMethods: string[];
  signupSteps: string[];
}

interface OperatorsData {
  operators: OperatorEntry[];
}

const GENERIC_ID = 'generic';

function loadOperators(): OperatorEntry[] {
  return readJsonFile<OperatorsData>('operators.json').operators;
}

function normalizeOperatorName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function resolveOperator(rawOperator: string): OperatorGuide {
  const operators = loadOperators();
  const normalized = normalizeOperatorName(rawOperator);

  let match = operators.find((op) =>
    op.names.some((n) => normalizeOperatorName(n) === normalized)
  );

  if (!match) {
    match = operators.find(
      (op) =>
        op.id !== GENERIC_ID &&
        op.names.some(
          (n) =>
            normalized.includes(normalizeOperatorName(n)) ||
            normalizeOperatorName(n).includes(normalized)
        )
    );
  }

  const entry = match ?? operators.find((op) => op.id === GENERIC_ID)!;

  return {
    id: entry.id,
    displayName: entry.displayName,
    playStoreUrl: entry.playStoreUrl,
    iosScheme: entry.iosScheme,
    androidPackage: entry.androidPackage,
    minWalletInr: entry.minWalletInr,
    paymentMethods: entry.paymentMethods,
    signupSteps: entry.signupSteps,
    matched: entry.id !== GENERIC_ID,
  };
}

export function getOperatorDeepLink(guide: OperatorGuide, lat: number, lng: number): string {
  if (guide.androidPackage) {
    return `geo:${lat},${lng}?q=${lat},${lng}(${encodeURIComponent(guide.displayName)})`;
  }
  return guide.playStoreUrl;
}
