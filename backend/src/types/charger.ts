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

export interface Connector {
  type: string;
  powerKw: number | null;
  quantity: number;
  currentType: 'AC' | 'DC' | 'Unknown';
}

export interface OCMConnection {
  ConnectionType?: { Title?: string };
  PowerKW?: number | null;
  Quantity?: number;
  CurrentType?: { Title?: string };
}

export interface OCMChargePoint {
  ID: number;
  AddressInfo?: {
    Title?: string;
    AddressLine1?: string;
    Town?: string;
    Latitude?: number;
    Longitude?: number;
    Distance?: number;
    DistanceUnit?: number;
  };
  OperatorInfo?: { Title?: string };
  Connections?: OCMConnection[];
  UsageType?: { Title?: string };
  StatusType?: { Title?: string };
}
