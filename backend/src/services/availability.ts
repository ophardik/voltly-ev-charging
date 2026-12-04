import { Connector } from '../types/charger';

export type PortStatus = 'available' | 'occupied' | 'charging';

export interface ChargerPort {
  id: number;
  connectorType: string;
  powerKw: number | null;
  status: PortStatus;
  minutesUntilFree: number | null;
}

export interface ChargerAvailability {
  totalPorts: number;
  availablePorts: number;
  ports: ChargerPort[];
  lastUpdated: string;
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export function simulateAvailability(
  chargerId: number,
  connectors: Connector[]
): ChargerAvailability {
  const now = Date.now();
  const timeSlot = Math.floor(now / 60000);
  const ports: ChargerPort[] = [];
  let portId = 0;

  for (const conn of connectors) {
    for (let q = 0; q < conn.quantity; q++) {
      const seed = chargerId * 1000 + portId * 37 + timeSlot;
      const roll = seededRandom(seed);

      let status: PortStatus = 'available';
      let minutesUntilFree: number | null = null;

      if (roll < 0.35) {
        status = 'occupied';
        minutesUntilFree = Math.floor(seededRandom(seed + 1) * 90) + 5;
      } else if (roll < 0.55) {
        status = 'charging';
        minutesUntilFree = Math.floor(seededRandom(seed + 2) * 45) + 3;
      }

      ports.push({
        id: portId,
        connectorType: conn.type,
        powerKw: conn.powerKw,
        status,
        minutesUntilFree,
      });
      portId++;
    }
  }

  if (ports.length === 0) {
    const seed = chargerId * 1000 + timeSlot;
    const roll = seededRandom(seed);
    ports.push({
      id: 0,
      connectorType: 'Standard',
      powerKw: 22,
      status: roll < 0.4 ? 'available' : 'charging',
      minutesUntilFree: roll < 0.4 ? null : Math.floor(seededRandom(seed + 1) * 30) + 5,
    });
  }

  const availablePorts = ports.filter((p) => p.status === 'available').length;

  return {
    totalPorts: ports.length,
    availablePorts,
    ports,
    lastUpdated: new Date().toISOString(),
  };
}
