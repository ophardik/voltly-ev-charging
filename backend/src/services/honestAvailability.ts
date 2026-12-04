import { Charger } from '../types/charger';
import { HonestAvailability, AvailabilitySource } from '../types/enriched';
import { getReportRepository, summarizeReports } from '../repositories/reportRepository';

function isSiteOperational(status: string): boolean {
  const lower = status.toLowerCase();
  return (
    lower.includes('operational') ||
    lower.includes('available') ||
    lower === 'unknown'
  );
}

function isSiteUnavailable(status: string): boolean {
  const lower = status.toLowerCase();
  return (
    lower.includes('non-operational') ||
    lower.includes('not operational') ||
    lower.includes('removed') ||
    lower.includes('planned') ||
    lower.includes('proposed')
  );
}

function isSiteFaulted(status: string): boolean {
  const lower = status.toLowerCase();
  return lower.includes('fault') || lower.includes('maintenance') || lower.includes('temporarily');
}

function totalPortsFromCharger(charger: Charger): number {
  const fromConnectors = charger.connectors.reduce((sum, c) => sum + (c.quantity ?? 1), 0);
  return fromConnectors > 0 ? fromConnectors : 1;
}

export function getHonestAvailability(charger: Charger): HonestAvailability {
  const repo = getReportRepository();
  const reports = repo.findByChargerId(charger.id);
  const community = summarizeReports(reports);
  const totalPorts = totalPortsFromCharger(charger);
  const now = new Date().toISOString();

  if (community.latestType) {
    let availablePorts: number | null = null;
    let message = community.summary ?? 'Community reported';

    switch (community.latestType) {
      case 'available':
      case 'working':
        availablePorts = Math.max(1, totalPorts - 1);
        message = community.summary ?? 'Drivers report station is working';
        break;
      case 'busy':
        availablePorts = 0;
        message = community.summary ?? 'Drivers report station is busy';
        break;
      case 'closed':
      case 'wrong_location':
        availablePorts = 0;
        message = community.summary ?? 'Drivers report issues at this station';
        break;
    }

    return {
      source: 'community',
      siteStatus: charger.status,
      portAvailabilityKnown: true,
      availablePorts,
      totalPorts,
      message,
      lastUpdated: community.latestAt ?? now,
      community,
    };
  }

  if (isSiteUnavailable(charger.status)) {
    return {
      source: 'ocm_site',
      siteStatus: charger.status,
      portAvailabilityKnown: false,
      availablePorts: null,
      totalPorts,
      message: 'Listed as not operational on Open Charge Map — verify before visiting',
      lastUpdated: now,
      community,
    };
  }

  if (isSiteFaulted(charger.status)) {
    return {
      source: 'ocm_site',
      siteStatus: charger.status,
      portAvailabilityKnown: false,
      availablePorts: null,
      totalPorts,
      message: 'May have faults or maintenance — check operator app or community reports',
      lastUpdated: now,
      community,
    };
  }

  if (isSiteOperational(charger.status)) {
    return {
      source: 'ocm_site',
      siteStatus: charger.status,
      portAvailabilityKnown: false,
      availablePorts: null,
      totalPorts,
      message: 'Site listed operational — port availability unknown. Check operator app.',
      lastUpdated: now,
      community,
    };
  }

  return {
    source: 'unknown',
    siteStatus: charger.status,
    portAvailabilityKnown: false,
    availablePorts: null,
    totalPorts,
    message: 'Availability unknown — use operator app or submit a community report',
    lastUpdated: now,
    community,
  };
}

export function getAvailabilitySourceLabel(source: AvailabilitySource): string {
  const labels: Record<AvailabilitySource, string> = {
    ocpi: 'Live (operator)',
    community: 'Community report',
    ocm_site: 'Site status (OCM)',
    unknown: 'Unknown',
  };
  return labels[source];
}
