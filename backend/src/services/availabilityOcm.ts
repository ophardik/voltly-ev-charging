import { Connector } from '../types/charger';
import { simulateAvailability, ChargerAvailability } from './availability';

function isFullyUnavailable(status: string): boolean {
  const lower = status.toLowerCase();
  return (
    lower.includes('non-operational') ||
    lower.includes('not operational') ||
    lower.includes('removed') ||
    lower.includes('planned') ||
    lower.includes('proposed')
  );
}

function isPartiallyUnavailable(status: string): boolean {
  const lower = status.toLowerCase();
  return (
    lower.includes('fault') ||
    lower.includes('temporarily') ||
    lower.includes('maintenance')
  );
}

export function deriveAvailability(
  chargerId: number,
  connectors: Connector[],
  ocmStatus: string
): ChargerAvailability & { source: string; ocmStatus: string } {
  const simulated = simulateAvailability(chargerId, connectors);

  if (isFullyUnavailable(ocmStatus)) {
    return {
      ...simulated,
      availablePorts: 0,
      ports: simulated.ports.map((p) => ({
        ...p,
        status: 'occupied' as const,
        minutesUntilFree: null,
      })),
      source: 'ocm',
      ocmStatus,
    };
  }

  if (isPartiallyUnavailable(ocmStatus)) {
    const reducedAvailable = Math.max(
      0,
      Math.floor(simulated.availablePorts * 0.3)
    );
    return {
      ...simulated,
      availablePorts: reducedAvailable,
      ports: simulated.ports.map((p, i) =>
        i < reducedAvailable
          ? { ...p, status: 'available' as const, minutesUntilFree: null }
          : { ...p, status: 'occupied' as const, minutesUntilFree: p.minutesUntilFree ?? 30 }
      ),
      source: 'ocm+estimated',
      ocmStatus,
    };
  }

  return {
    ...simulated,
    source: ocmStatus.toLowerCase().includes('operational') ? 'ocm+live-estimate' : 'estimated',
    ocmStatus,
  };
}
