export interface NearbyPlace {
  name: string;
  type: 'restaurant' | 'cafe' | 'mall' | 'dhaba' | 'food';
  distanceM: number;
  lat: number;
  lng: number;
}

function haversineM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function classifyType(tags: Record<string, string>, name: string): NearbyPlace['type'] {
  const lower = name.toLowerCase();
  if (lower.includes('dhaba') || lower.includes('highway')) return 'dhaba';
  if (tags.shop === 'mall' || tags.amenity === 'marketplace') return 'mall';
  if (tags.amenity === 'cafe' || tags.amenity === 'coffee_shop') return 'cafe';
  if (tags.amenity === 'restaurant' || tags.amenity === 'fast_food' || tags.amenity === 'food_court') {
    return lower.includes('dhaba') ? 'dhaba' : 'restaurant';
  }
  return 'food';
}

function placeLabel(type: NearbyPlace['type']) {
  if (type === 'dhaba') return 'Dhaba';
  if (type === 'cafe') return 'Café';
  if (type === 'mall') return 'Mall';
  if (type === 'restaurant') return 'Restaurant';
  return 'Food';
}

async function fetchNominatimNearby(lat: number, lng: number): Promise<NearbyPlace[]> {
  const queries = ['dhaba', 'restaurant', 'cafe', 'mall'];
  const places: NearbyPlace[] = [];
  const seen = new Set<string>();

  for (const q of queries) {
    try {
      const params = new URLSearchParams({
        q,
        format: 'json',
        lat: lat.toString(),
        lon: lng.toString(),
        radius: '2500',
        limit: '4',
        countrycodes: 'in',
      });
      const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
        headers: {
          'Accept-Language': 'en',
          'User-Agent': 'VoltlyEVApp/1.0 (contact@voltly.app)',
        },
      });
      if (!response.ok) continue;

      const results = (await response.json()) as Array<{
        lat: string;
        lon: string;
        display_name: string;
        type?: string;
        class?: string;
      }>;

      for (const r of results) {
        const name = r.display_name.split(',')[0]?.trim();
        if (!name || seen.has(name.toLowerCase())) continue;
        seen.add(name.toLowerCase());

        const plat = parseFloat(r.lat);
        const plng = parseFloat(r.lon);
        let type: NearbyPlace['type'] = 'food';
        if (q === 'dhaba' || name.toLowerCase().includes('dhaba')) type = 'dhaba';
        else if (q === 'cafe') type = 'cafe';
        else if (q === 'mall') type = 'mall';
        else if (q === 'restaurant') type = 'restaurant';

        places.push({
          name,
          type,
          distanceM: Math.round(haversineM(lat, lng, plat, plng)),
          lat: plat,
          lng: plng,
        });
      }
    } catch {
      /* try next query */
    }
  }

  return places.sort((a, b) => a.distanceM - b.distanceM);
}

export async function fetchNearbyPlaces(
  lat: number,
  lng: number,
  radiusM = 1500
): Promise<NearbyPlace[]> {
  const query = `
    [out:json][timeout:10];
    (
      node["amenity"~"restaurant|cafe|fast_food|food_court|coffee_shop"](around:${radiusM},${lat},${lng});
      node["shop"~"mall|supermarket|department_store"](around:${Math.round(radiusM * 1.2)},${lat},${lng});
      way["shop"="mall"](around:${Math.round(radiusM * 1.5)},${lat},${lng});
      node["name"~"Dhaba|dhaba",i](around:${radiusM},${lat},${lng});
    );
    out center 15;
  `;

  const places: NearbyPlace[] = [];
  const seen = new Set<string>();

  try {
    const response = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
    });

    if (response.ok) {
      const data = (await response.json()) as {
        elements?: Array<{
          lat?: number;
          lon?: number;
          center?: { lat: number; lon: number };
          tags?: Record<string, string>;
        }>;
      };

      for (const el of data.elements ?? []) {
        const plat = el.lat ?? el.center?.lat;
        const plng = el.lon ?? el.center?.lon;
        const name = el.tags?.name;
        if (!plat || !plng || !name) continue;

        const key = name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);

        places.push({
          name,
          type: classifyType(el.tags ?? {}, name),
          distanceM: Math.round(haversineM(lat, lng, plat, plng)),
          lat: plat,
          lng: plng,
        });
      }
    }
  } catch {
    /* fall through to nominatim */
  }

  if (places.length < 3) {
    const nominatim = await fetchNominatimNearby(lat, lng);
    for (const p of nominatim) {
      if (!seen.has(p.name.toLowerCase())) {
        seen.add(p.name.toLowerCase());
        places.push(p);
      }
    }
  }

  return places.sort((a, b) => a.distanceM - b.distanceM).slice(0, 5);
}

export { placeLabel };
