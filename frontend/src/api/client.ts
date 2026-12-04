import type { ChargersResponse } from '../types/charger';
import type {
  ChargingCalculation,
  CostComparisonItem,
  ChargerAvailabilityItem,
  TripPlan,
} from '../types/api';
import type { EvCar } from '../data/evCars';

const API_URL = import.meta.env.VITE_API_URL || '';

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      (body as { error?: string; message?: string }).error ||
        (body as { message?: string }).message ||
        `Request failed (${response.status})`
    );
  }

  return response.json();
}

export interface ChargeMode {
  id: string;
  label: string;
  kw: number;
  isFastCharge: boolean;
}

export interface CityInfo {
  name: string;
  lat: number;
  lng: number;
}

export interface GeocodeResult {
  lat: number;
  lng: number;
  displayName: string;
}

export async function fetchCars() {
  return apiFetch<{ success: boolean; data: EvCar[]; brands: string[] }>('/api/cars');
}

export async function fetchChargeModes(carId: string) {
  const res = await apiFetch<{ success: boolean; data: ChargeMode[] }>(`/api/cars/${carId}/charge-modes`);
  return res.data;
}

export async function fetchCities() {
  return apiFetch<{ success: boolean; default: CityInfo; popular: CityInfo[] }>('/api/cities');
}

export async function fetchDefaultLocation() {
  const res = await apiFetch<{ success: boolean; data: CityInfo }>('/api/default-location');
  return res.data;
}

export async function geocodeLocation(query: string): Promise<GeocodeResult | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;
  try {
    const res = await apiFetch<{ success: boolean; data: GeocodeResult }>(
      `/api/geocode?q=${encodeURIComponent(trimmed)}`
    );
    return res.data;
  } catch {
    return null;
  }
}

export async function fetchChargers(
  lat: number,
  lng: number,
  radius: number
): Promise<ChargersResponse> {
  const params = new URLSearchParams({
    lat: lat.toString(),
    lng: lng.toString(),
    radius: radius.toString(),
  });
  return apiFetch(`/api/chargers?${params}`);
}

export async function calculateCharging(params: {
  currentSoc: number;
  targetSoc: number;
  batteryCapacityKwh: number;
  chargerPowerKw?: number;
  carMaxChargeKw?: number;
  operator?: string;
  isFastCharge?: boolean;
}): Promise<ChargingCalculation> {
  const res = await apiFetch<{ success: boolean; data: ChargingCalculation }>(
    '/api/calculate',
    { method: 'POST', body: JSON.stringify(params) }
  );
  return res.data;
}

export async function compareCosts(params: {
  lat: number;
  lng: number;
  radius?: number;
  currentSoc: number;
  targetSoc: number;
  batteryCapacityKwh: number;
  carMaxChargeKw: number;
}): Promise<CostComparisonItem[]> {
  const res = await apiFetch<{ success: boolean; data: CostComparisonItem[] }>(
    '/api/compare',
    { method: 'POST', body: JSON.stringify(params) }
  );
  return res.data;
}

export async function fetchAvailability(
  lat: number,
  lng: number,
  radius?: number
): Promise<ChargerAvailabilityItem[]> {
  const params = new URLSearchParams({
    lat: lat.toString(),
    lng: lng.toString(),
    radius: (radius ?? 15).toString(),
  });
  const res = await apiFetch<{ success: boolean; data: ChargerAvailabilityItem[] }>(
    `/api/availability?${params}`
  );
  return res.data;
}

export async function planTrip(params: {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  originName?: string;
  destName?: string;
  batteryCapacityKwh: number;
  startSoc: number;
  targetArrivalSoc?: number;
  carMaxChargeKw: number;
  efficiencyKwhPer100km: number;
}): Promise<TripPlan> {
  const res = await apiFetch<{ success: boolean; data: TripPlan }>('/api/trip', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  return res.data;
}

export function getGoogleMapsDirectionsUrl(
  destLat: number,
  destLng: number,
  originLat?: number,
  originLng?: number
): string {
  const destination = `${destLat},${destLng}`;
  const origin =
    originLat !== undefined && originLng !== undefined
      ? `${originLat},${originLng}`
      : 'My+Location';

  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatCurrency(amount: number): string {
  return `₹${amount.toFixed(0)}`;
}
