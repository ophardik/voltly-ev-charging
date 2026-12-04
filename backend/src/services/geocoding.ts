import { readJsonFile } from './dataStore';
import { CitiesData, CityLocation } from '../types/config';

export function getDefaultLocation(): CityLocation {
  return readJsonFile<CitiesData>('cities.json').default;
}

export function getPopularCities() {
  return readJsonFile<CitiesData>('cities.json').popular;
}

function normalizeQuery(q: string): string {
  return q.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function resolveCityAlias(query: string): CityLocation | null {
  const data = readJsonFile<CitiesData>('cities.json');
  const q = normalizeQuery(query);
  if (!q) return null;

  if (data.aliases[q]) return data.aliases[q];

  for (const [key, city] of Object.entries(data.aliases)) {
    if (q.includes(key) || key.includes(q)) return city;
  }

  const popular = data.popular.find(
    (c) => normalizeQuery(c.name) === q || q.includes(normalizeQuery(c.name))
  );
  if (popular) return { lat: popular.lat, lng: popular.lng, name: popular.name };

  return null;
}

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const params = new URLSearchParams({
    lat: lat.toString(),
    lon: lng.toString(),
    format: 'json',
    zoom: '10',
  });

  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
      headers: {
        'Accept-Language': 'en',
        'User-Agent': 'VoltlyEVApp/1.0 (contact@voltly.app)',
      },
    });

    if (!response.ok) return `Route km ${Math.round(lat)}`;

    const data = (await response.json()) as {
      address?: {
        city?: string;
        town?: string;
        village?: string;
        state?: string;
        county?: string;
        road?: string;
      };
      display_name?: string;
    };

    const a = data.address;
    if (!a) return data.display_name?.split(',')[0] ?? 'Highway stop';

    const place = a.town || a.city || a.village || a.county || 'Highway';
    const state = a.state ? `, ${a.state}` : '';
    const road = a.road ? ` · ${a.road}` : '';
    return `${place}${state}${road}`;
  } catch {
    return 'Highway stop';
  }
}

export async function geocodeQuery(query: string): Promise<CityLocation | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const local = resolveCityAlias(trimmed);
  if (local) return local;

  const searchQuery = /india/i.test(trimmed) ? trimmed : `${trimmed}, India`;
  const params = new URLSearchParams({
    q: searchQuery,
    format: 'json',
    limit: '1',
    countrycodes: 'in',
  });

  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: {
      'Accept-Language': 'en',
      'User-Agent': 'VoltlyEVApp/1.0 (contact@voltly.app)',
    },
  });

  if (!response.ok) return null;

  const results = (await response.json()) as Array<{
    lat: string;
    lon: string;
    display_name: string;
  }>;

  if (!results.length) return null;

  return {
    lat: parseFloat(results[0].lat),
    lng: parseFloat(results[0].lon),
    name: results[0].display_name.split(',')[0],
  };
}
