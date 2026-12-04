import { useState, useEffect } from 'react';
import { fetchDefaultLocation, fetchCities, type CityInfo } from '../api/client';
import { FALLBACK_DEFAULT_LOCATION } from '../data/evCars';

export function useAppConfig() {
  const [defaultLocation, setDefaultLocation] = useState<CityInfo>(FALLBACK_DEFAULT_LOCATION);
  const [popularCities, setPopularCities] = useState<CityInfo[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.all([
      fetchDefaultLocation().catch(() => FALLBACK_DEFAULT_LOCATION),
      fetchCities().then((r) => r.popular).catch(() => [] as CityInfo[]),
    ]).then(([def, cities]) => {
      setDefaultLocation(def);
      setPopularCities(cities);
      setReady(true);
    });
  }, []);

  return { defaultLocation, popularCities, ready };
}
