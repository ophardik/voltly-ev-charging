export interface ChargingCalculation {
  currentSoc: number;
  targetSoc: number;
  batteryCapacityKwh: number;
  energyNeededKwh: number;
  estimatedTimeMinutes: number;
  estimatedCost: number;
  chargerPowerKw: number;
  carMaxChargeKw: number;
  effectiveChargeKw: number;
  costPerKwh: number;
}

export interface CostComparisonItem {
  chargerId: number;
  chargerName: string;
  operator: string;
  distanceKm: number | null;
  powerKw: number | null;
  isFastCharge: boolean;
  energyNeededKwh: number;
  estimatedCost: number;
  costPerKwh: number;
  sessionFee: number;
  chargingTimeMinutes: number;
  effectiveChargeKw: number;
  availablePorts: number;
  totalPorts: number;
}

export type PortStatus = 'available' | 'occupied' | 'charging';

export interface ChargerPort {
  id: number;
  connectorType: string;
  powerKw: number | null;
  status: PortStatus;
  minutesUntilFree: number | null;
}

export interface ChargerAvailabilityItem {
  chargerId: number;
  name: string;
  operator: string;
  latitude: number;
  longitude: number;
  distanceKm: number | null;
  powerKw: number | null;
  isFastCharge: boolean;
  totalPorts: number;
  availablePorts: number;
  ports: ChargerPort[];
  lastUpdated: string;
  nextFreeMinutes: number | null;
}

export interface TripChargingStop {
  charger: {
    id: number;
    name: string;
    operator: string;
    address: string;
    latitude: number;
    longitude: number;
    powerKw: number | null;
    isFastCharge: boolean;
  };
  arrivalSoc: number;
  departureSoc: number;
  chargeTimeMinutes: number;
  chargeCost: number;
  distanceFromStartKm: number;
  availablePorts: number;
  minutesUntilFree: number | null;
}

export interface TripPlan {
  origin: { lat: number; lng: number; name: string };
  destination: { lat: number; lng: number; name: string };
  totalDistanceKm: number;
  totalDriveTimeMinutes: number;
  totalChargeTimeMinutes: number;
  totalCost: number;
  stops: TripChargingStop[];
  routeCoordinates: Array<[number, number]>;
  batteryCapacityKwh: number;
  startSoc: number;
  arrivalSoc: number;
}

export type AppTab = 'discover' | 'calculate' | 'compare' | 'live' | 'trip';
