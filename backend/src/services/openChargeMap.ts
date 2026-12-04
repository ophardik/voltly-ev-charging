import { Charger, Connector, OCMChargePoint } from '../types/charger';

const OCM_BASE_URL = 'https://api.openchargemap.io/v3/poi/';

export async function fetchNearbyChargers(
  lat: number,
  lng: number,
  radiusKm: number
): Promise<Charger[]> {
  const apiKey = process.env.OCM_API_KEY;
  if (!apiKey) {
    throw new Error('OCM_API_KEY environment variable is not set');
  }

  const params = new URLSearchParams({
    output: 'json',
    latitude: lat.toString(),
    longitude: lng.toString(),
    distance: radiusKm.toString(),
    distanceunit: 'KM',
    maxresults: '100',
    compact: 'false',
    verbose: 'false',
    key: apiKey,
  });

  const response = await fetch(`${OCM_BASE_URL}?${params}`);

  if (!response.ok) {
    throw new Error(
      `Open Charge Map API returned ${response.status}: ${response.statusText}`
    );
  }

  const data = (await response.json()) as OCMChargePoint[];
  return normalizeChargers(data);
}

function parseCurrentType(title?: string): 'AC' | 'DC' | 'Unknown' {
  if (!title) return 'Unknown';
  const upper = title.toUpperCase();
  if (upper.includes('DC')) return 'DC';
  if (upper.includes('AC')) return 'AC';
  return 'Unknown';
}

export function normalizeCharger(raw: OCMChargePoint): Charger | null {
  const info = raw.AddressInfo;
  if (!info?.Latitude || !info?.Longitude) return null;

  const connectors: Connector[] = (raw.Connections ?? []).map((conn) => ({
    type: conn.ConnectionType?.Title ?? 'Unknown',
    powerKw: conn.PowerKW ?? null,
    quantity: conn.Quantity ?? 1,
    currentType: parseCurrentType(conn.CurrentType?.Title),
  }));

  const maxPower = connectors.reduce(
    (max, c) => Math.max(max, c.powerKw ?? 0),
    0
  );

  const addressParts = [info.AddressLine1, info.Town].filter(Boolean);

  return {
    id: raw.ID,
    name: info.Title || 'Unnamed Charger',
    address: addressParts.join(', ') || 'Address not available',
    city: info.Town ?? '',
    latitude: info.Latitude,
    longitude: info.Longitude,
    operator: raw.OperatorInfo?.Title ?? 'Unknown Operator',
    connectors,
    isFastCharge: maxPower >= 50,
    powerKw: maxPower > 0 ? maxPower : null,
    usageType: raw.UsageType?.Title ?? 'Unknown',
    status: raw.StatusType?.Title ?? 'Unknown',
    distanceKm: info.Distance ?? null,
  };
}

export function normalizeChargers(rawList: OCMChargePoint[]): Charger[] {
  return rawList
    .map(normalizeCharger)
    .filter((c): c is Charger => c !== null);
}
