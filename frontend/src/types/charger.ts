export interface Connector {
  type: string;
  powerKw: number | null;
  quantity: number;
  currentType: 'AC' | 'DC' | 'Unknown';
}

export interface Charger {
  id: number;
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  operator: string;
  connectors: Connector[];
  isFastCharge: boolean;
  powerKw: number | null;
  usageType: string;
  status: string;
  distanceKm: number | null;
}

export interface ChargersResponse {
  success: boolean;
  count: number;
  data: Charger[];
}

export interface FilterState {
  connectorType: string;
  currentType: 'all' | 'AC' | 'DC';
  fastChargeOnly: boolean;
  availableOnly: boolean;
  minPowerKw: number;
}

export interface Coordinates {
  lat: number;
  lng: number;
}
