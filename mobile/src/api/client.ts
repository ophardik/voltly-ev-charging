import { Platform } from 'react-native';
import Constants from 'expo-constants';
import type { EvCar, ChargeMode } from '@/data/evCars';

const envUrl = process.env.EXPO_PUBLIC_API_URL;

function getDefaultApiUrl() {
  if (envUrl) return envUrl;
  if (Platform.OS === 'android') return 'http://10.0.2.2:3001';
  return 'http://localhost:3001';
}

export const API_URL = getDefaultApiUrl();

let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string>),
  };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request failed (${response.status})`);
  }
  return response.json();
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  createdAt: string;
}

export async function signup(name: string, email: string, password: string, phone?: string) {
  return apiFetch<{ success: boolean; user: User; token: string }>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, phone }),
  });
}

export async function login(email: string, password: string) {
  return apiFetch<{ success: boolean; user: User; token: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function fetchMe() {
  return apiFetch<{ success: boolean; user: User }>('/api/auth/me');
}

export async function fetchChargers(
  lat: number,
  lng: number,
  radius: number,
  options?: { carId?: string; compatibleOnly?: boolean }
) {
  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    radius: String(radius),
  });
  if (options?.carId) params.set('carId', options.carId);
  if (options?.compatibleOnly) params.set('compatibleOnly', 'true');
  return apiFetch<{ success: boolean; disclaimer?: string; data: EnrichedCharger[] }>(`/api/chargers?${params}`);
}

export interface OperatorGuide {
  id: string;
  displayName: string;
  playStoreUrl: string;
  minWalletInr: number;
  paymentMethods: string[];
  signupSteps: string[];
  matched: boolean;
}

export interface CompatibilityInfo {
  compatible: boolean;
  carConnector: string;
  maxCompatiblePowerKw: number | null;
  chargeEstimateLabel: string;
  warning?: string;
}

export interface CommunitySummary {
  reportCount: number;
  latestType: string | null;
  latestAt: string | null;
  summary: string | null;
}

export interface HonestAvailability {
  source: string;
  siteStatus: string;
  portAvailabilityKnown: boolean;
  availablePorts: number | null;
  totalPorts: number;
  message: string;
  lastUpdated: string;
  community: CommunitySummary;
}

export interface EnrichedCharger {
  id: number;
  name: string;
  address: string;
  city?: string;
  operator: string;
  latitude: number;
  longitude: number;
  powerKw: number | null;
  isFastCharge: boolean;
  distanceKm: number | null;
  status?: string;
  operatorGuide: OperatorGuide;
  compatibility?: CompatibilityInfo;
  availability: HonestAvailability;
  pricingSource: 'estimated' | 'live';
  dataSource: 'ocm' | 'ocpi';
}

/** @deprecated use EnrichedCharger */
export type Charger = EnrichedCharger;

export async function calculateCharging(params: {
  currentSoc: number;
  targetSoc: number;
  batteryCapacityKwh: number;
  chargerPowerKw?: number;
  carMaxChargeKw?: number;
  isFastCharge?: boolean;
}) {
  const res = await apiFetch<{ success: boolean; data: ChargingResult }>('/api/calculate', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  return res.data;
}

export interface ChargingResult {
  energyNeededKwh: number;
  estimatedTimeMinutes: number;
  estimatedCost: number;
  effectiveChargeKw: number;
}

export async function compareCosts(params: {
  lat: number;
  lng: number;
  radius?: number;
  currentSoc: number;
  targetSoc: number;
  batteryCapacityKwh: number;
  carMaxChargeKw: number;
  carMaxAcKw?: number;
  carConnector?: string;
  compatibleOnly?: boolean;
}) {
  const res = await apiFetch<{ success: boolean; disclaimer?: string; data: CompareItem[] }>('/api/compare', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  return res.data;
}

export interface CompareItem {
  chargerId: number;
  chargerName: string;
  operator: string;
  estimatedCost: number;
  chargingTimeMinutes: number;
  effectiveChargeKw: number;
  distanceKm: number | null;
  availablePorts: number;
  operatorGuide?: OperatorGuide;
  pricingSource?: string;
  disclaimer?: string;
}

export async function fetchAvailability(lat: number, lng: number, radius = 15) {
  const params = new URLSearchParams({ lat: String(lat), lng: String(lng), radius: String(radius) });
  const res = await apiFetch<{ success: boolean; data: AvailabilityItem[] }>(`/api/availability?${params}`);
  return res.data;
}

export interface AvailabilityItem {
  chargerId: number;
  name: string;
  operator: string;
  operatorGuide: OperatorGuide;
  availablePorts: number | null;
  totalPorts: number;
  portAvailabilityKnown: boolean;
  source: string;
  siteStatus: string;
  message: string;
  community: CommunitySummary;
  distanceKm: number | null;
  powerKw: number | null;
  isFastCharge: boolean;
  latitude: number;
  longitude: number;
}

export async function planTrip(params: Record<string, unknown>) {
  const res = await apiFetch<{ success: boolean; data: TripPlan }>('/api/trip', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  return res.data;
}

export interface NearbyPlace {
  name: string;
  type: 'restaurant' | 'cafe' | 'mall' | 'dhaba' | 'food';
  distanceM: number;
  lat: number;
  lng: number;
}

export interface TripTimelineStep {
  type: 'start' | 'drive' | 'charge' | 'arrive';
  title: string;
  subtitle?: string;
  details?: string;
  durationMinutes?: number;
  distanceKm?: number;
  socFrom?: number;
  socTo?: number;
  cost?: number;
  lat?: number;
  lng?: number;
  nearbyPlaces?: NearbyPlace[];
  stopIndex?: number;
  breakSuggestion?: string;
  isEstimated?: boolean;
  locationName?: string;
  kmMarker?: number;
}

export type TripRiskLevel = 'comfortable' | 'moderate' | 'risky';

export interface TripRiskAssessment {
  level: TripRiskLevel;
  score: number;
  message: string;
  arrivalBufferPercent: number;
  estimatedStopCount: number;
  hasOppositeSideStops: boolean;
  hasSyntheticStops: boolean;
}

export interface EvVsPetrolComparison {
  distanceKm: number;
  evEstimatedCostInr: number;
  petrolEstimatedCostInr: number;
  savingsInr: number;
  evEnergyKwh: number;
  petrolLiters: number;
  message: string;
}

export interface CorridorPlaybook {
  id: string;
  title: string;
  subtitle: string;
  origin: { name: string; lat: number; lng: number };
  destination: { name: string; lat: number; lng: number };
  recommendedCarIds: string[];
  tips: string[];
  tags: string[];
}

export interface PanicStation extends EnrichedCharger {
  reachable: boolean;
  arrivalSocEstimate: number | null;
  priorityScore: number;
}

export type CommunityReportType = 'available' | 'busy' | 'closed' | 'wrong_location' | 'working';

export type TripPlanStatus = 'direct' | 'with_stops' | 'infeasible' | 'needs_more_chargers';

export interface TripPlan {
  totalDistanceKm: number;
  totalDriveTimeMinutes: number;
  totalChargeTimeMinutes: number;
  totalCost: number;
  arrivalSoc: number;
  startSoc: number;
  status: TripPlanStatus;
  feasible: boolean;
  maxRangeAtStartKm: number;
  estimatedArrivalIfDirect: number;
  message: string;
  origin: { lat: number; lng: number; name: string };
  destination: { lat: number; lng: number; name: string };
  timeline?: TripTimelineStep[];
  risk?: TripRiskAssessment;
  evVsPetrol?: EvVsPetrolComparison;
  stops: Array<{
    charger: {
      name: string;
      operator: string;
      address?: string;
      city?: string;
      latitude: number;
      longitude: number;
      powerKw?: number;
      isFastCharge?: boolean;
      connectors?: Array<{ type: string; powerKw?: number }>;
    };
    operatorGuide?: OperatorGuide;
    arrivalSoc: number;
    departureSoc: number;
    chargeTimeMinutes: number;
    chargeCost: number;
    driveKmFromPrevious: number;
    driveMinutesFromPrevious: number;
    connectorSummary?: string;
    nearbyPlaces?: NearbyPlace[];
    isEstimated?: boolean;
    routeSide?: string;
    routeSideMessage?: string;
    backupStop?: {
      chargerId: number;
      name: string;
      operator: string;
      latitude: number;
      longitude: number;
      distanceKmFromPrimary: number;
    } | null;
  }>;
}

export async function fetchCars() {
  const res = await apiFetch<{ success: boolean; data: EvCar[]; brands: string[] }>('/api/cars');
  return res;
}

export async function fetchChargeModes(carId: string) {
  const res = await apiFetch<{ success: boolean; data: ChargeMode[] }>(`/api/cars/${carId}/charge-modes`);
  return res.data;
}

export interface CityInfo {
  name: string;
  lat: number;
  lng: number;
}

export async function fetchCities() {
  return apiFetch<{ success: boolean; default: CityInfo; popular: CityInfo[] }>('/api/cities');
}

export async function fetchDefaultLocation() {
  const res = await apiFetch<{ success: boolean; data: CityInfo }>('/api/default-location');
  return res.data;
}

export async function geocodeLocation(query: string) {
  const trimmed = query.trim();
  if (!trimmed) return null;
  try {
    const res = await apiFetch<{ success: boolean; data: { lat: number; lng: number; displayName: string } }>(
      `/api/geocode?q=${encodeURIComponent(trimmed)}`
    );
    return res.data;
  } catch {
    return null;
  }
}

export function formatCurrency(n: number) {
  return `₹${Math.round(n)}`;
}

export function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export const INDIA_DEFAULT = { lat: 28.6139, lng: 77.209, name: 'New Delhi' };

export async function fetchPlaybooks() {
  const res = await apiFetch<{ success: boolean; data: CorridorPlaybook[] }>('/api/playbooks');
  return res.data;
}

export async function submitCommunityReport(params: {
  chargerId: number;
  type: CommunityReportType;
  note?: string;
  directionHint?: string;
}) {
  return apiFetch<{ success: boolean; data: unknown; summary: CommunitySummary }>('/api/reports', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function fetchPanicStations(params: {
  lat: number;
  lng: number;
  currentSoc: number;
  carId: string;
  radius?: number;
}) {
  const q = new URLSearchParams({
    lat: String(params.lat),
    lng: String(params.lng),
    currentSoc: String(params.currentSoc),
    carId: params.carId,
    radius: String(params.radius ?? 25),
  });
  const res = await apiFetch<{ success: boolean; disclaimer?: string; data: PanicStation[] }>(`/api/panic?${q}`);
  return res;
}

export function buildTripShareMessage(plan: TripPlan): string {
  const stops = plan.stops.length;
  const lines = [
    `🚗 Voltly Trip Plan`,
    `${plan.origin.name} → ${plan.destination.name}`,
    `${plan.totalDistanceKm} km · ${stops} charge stop${stops === 1 ? '' : 's'}`,
    `Est. charge cost: ${formatCurrency(plan.totalCost)} · Arrive ~${plan.arrivalSoc}%`,
    plan.risk ? `Risk: ${plan.risk.level}` : '',
    plan.evVsPetrol && plan.evVsPetrol.savingsInr > 0
      ? `Est. savings vs petrol: ${formatCurrency(plan.evVsPetrol.savingsInr)}`
      : '',
  ].filter(Boolean);
  return lines.join('\n');
}

export type { EvCar, ChargeMode };
