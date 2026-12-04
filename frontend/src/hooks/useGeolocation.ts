import { useState, useCallback, useEffect } from 'react';
import type { Coordinates } from '../types/charger';
import type { CityInfo } from '../api/client';
import { FALLBACK_DEFAULT_LOCATION } from '../data/evCars';

type GeolocationStatus = 'idle' | 'loading' | 'success' | 'error' | 'denied';

interface UseGeolocationOptions {
  onLocationFound?: (coords: Coordinates) => void;
  autoRequest?: boolean;
  fallbackLocation?: { lat: number; lng: number };
}

interface UseGeolocationResult {
  status: GeolocationStatus;
  error: string | null;
  requestLocation: () => void;
}

export function useGeolocation(options: UseGeolocationOptions = {}): UseGeolocationResult {
  const { onLocationFound, autoRequest = true, fallbackLocation } = options;
  const [status, setStatus] = useState<GeolocationStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus('error');
      setError('Geolocation not supported — pick a city below');
      if (fallbackLocation) onLocationFound?.(fallbackLocation);
      return;
    }

    setStatus('loading');
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        onLocationFound?.({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setStatus('success');
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setStatus('denied');
          setError('Location denied — pick a city or search above');
        } else {
          setStatus('error');
          setError('Could not get location — pick a city below');
        }
        if (fallbackLocation) onLocationFound?.(fallbackLocation);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 120000 }
    );
  }, [onLocationFound, fallbackLocation]);

  useEffect(() => {
    if (autoRequest) requestLocation();
  }, [autoRequest, requestLocation]);

  return { status, error, requestLocation };
}

export { FALLBACK_DEFAULT_LOCATION };
