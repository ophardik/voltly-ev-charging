import { useState, useEffect, useCallback } from 'react';
import { fetchChargers } from '../api/client';
import type { Charger, Coordinates } from '../types/charger';

interface UseChargersResult {
  chargers: Charger[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useChargers(
  location: Coordinates | null,
  radius: number
): UseChargersResult {
  const [chargers, setChargers] = useState<Charger[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!location) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetchChargers(location.lat, location.lng, radius);
      setChargers(response.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load chargers'
      );
      setChargers([]);
    } finally {
      setLoading(false);
    }
  }, [location, radius]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { chargers, loading, error, refetch: fetch };
}
