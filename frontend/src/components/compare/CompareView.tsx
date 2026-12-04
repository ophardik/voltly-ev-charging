import { useState, useEffect } from 'react';
import { Trophy, Clock, MapPin, Zap } from 'lucide-react';
import ChargePanel from '../car/ChargePanel';
import CarHero from '../car/CarHero';
import { compareCosts, formatCurrency, formatDuration, type CityInfo } from '../../api/client';
import { useCar } from '../../context/CarContext';
import type { CostComparisonItem } from '../../types/api';
import type { Coordinates } from '../../types/charger';

interface CompareViewProps {
  location: Coordinates | null;
  defaultLocation: CityInfo;
}

export default function CompareView({ location, defaultLocation }: CompareViewProps) {
  const { car, charge } = useCar();
  const [results, setResults] = useState<CostComparisonItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveLocation = location ?? { lat: defaultLocation.lat, lng: defaultLocation.lng };

  useEffect(() => {
    if (!car || charge.targetSoc <= charge.currentSoc) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await compareCosts({
          lat: effectiveLocation.lat,
          lng: effectiveLocation.lng,
          radius: 20,
          currentSoc: charge.currentSoc,
          targetSoc: charge.targetSoc,
          batteryCapacityKwh: car.usableKwh,
          carMaxChargeKw: car.maxDcKw,
        });
        setResults(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to compare');
      } finally {
        setLoading(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [effectiveLocation, car, charge]);

  if (!car) return null;

  return (
    <div className="p-4 space-y-4">
      <CarHero />
      <ChargePanel compact />

      {loading && (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 card animate-pulse bg-gray-100" />
          ))}
        </div>
      )}

      {error && <p className="text-xs text-red-600 text-center">{error}</p>}

      {!loading && results.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-gray-500 px-1">
            Best prices for your {car.model} · {charge.targetSoc - charge.currentSoc}% charge needed
          </p>
          {results.map((item, i) => (
            <div
              key={item.chargerId}
              className={`card p-4 ${i === 0 ? 'ring-2 ring-amber-400' : ''}`}
            >
              {i === 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full mb-2">
                  <Trophy size={10} /> Cheapest
                </span>
              )}
              <div className="flex justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{item.chargerName}</p>
                  <p className="text-xs text-gray-500">{item.operator}</p>
                </div>
                <p className={`text-lg font-bold shrink-0 ${i === 0 ? 'text-amber-600' : 'text-teal-700'}`}>
                  {formatCurrency(item.estimatedCost)}
                </p>
              </div>
              <div className="flex gap-3 mt-2 text-xs text-gray-500">
                <span className="flex items-center gap-1"><Clock size={11} />{formatDuration(item.chargingTimeMinutes)}</span>
                <span className="flex items-center gap-1"><Zap size={11} />{item.effectiveChargeKw} kW</span>
                {item.distanceKm !== null && (
                  <span className="flex items-center gap-1"><MapPin size={11} />{item.distanceKm.toFixed(1)} km</span>
                )}
                <span className="ml-auto text-teal-600 font-medium">{item.availablePorts} free</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && results.length === 0 && charge.targetSoc > charge.currentSoc && (
        <p className="text-sm text-gray-500 text-center py-8">No chargers found — try the Map tab with a larger radius</p>
      )}
    </div>
  );
}
