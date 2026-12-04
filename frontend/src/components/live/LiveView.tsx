import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Timer } from 'lucide-react';
import CarHero from '../car/CarHero';
import { fetchAvailability, formatDuration, type CityInfo } from '../../api/client';
import { useCar } from '../../context/CarContext';
import type { ChargerAvailabilityItem } from '../../types/api';
import type { Coordinates } from '../../types/charger';

interface LiveViewProps {
  location: Coordinates | null;
  defaultLocation: CityInfo;
}

function Dot({ status }: { status: string }) {
  const c = { available: 'bg-emerald-500', charging: 'bg-amber-400', occupied: 'bg-red-500' };
  return <span className={`w-2 h-2 rounded-full ${c[status as keyof typeof c] ?? 'bg-gray-400'}`} />;
}

export default function LiveView({ location, defaultLocation }: LiveViewProps) {
  const { car } = useCar();
  const [data, setData] = useState<ChargerAvailabilityItem[]>([]);
  const [loading, setLoading] = useState(false);
  const effectiveLocation = location ?? { lat: defaultLocation.lat, lng: defaultLocation.lng };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await fetchAvailability(effectiveLocation.lat, effectiveLocation.lng, 15));
    } catch {
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [effectiveLocation]);

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [load]);

  const free = data.filter((d) => d.availablePorts > 0).length;

  return (
    <div className="p-4 space-y-4">
      <CarHero />

      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          <span className="font-bold text-emerald-600">{free}</span> available ·{' '}
          <span className="font-bold text-red-500">{data.length - free}</span> busy
        </p>
        <button onClick={load} disabled={loading} className="p-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {car && <p className="text-xs text-gray-400">Connector: {car.connector}</p>}

      <div className="space-y-2">
        {data.map((item) => (
          <div key={item.chargerId} className="card p-4">
            <div className="flex justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{item.name}</p>
                <p className="text-xs text-gray-500">{item.operator}</p>
              </div>
              <span className={`text-sm font-bold shrink-0 ${item.availablePorts > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                {item.availablePorts}/{item.totalPorts}
              </span>
            </div>

            {item.nextFreeMinutes !== null && item.availablePorts === 0 && (
              <p className="flex items-center gap-1 text-xs text-amber-600 mt-2 bg-amber-50 px-2 py-1 rounded-lg w-fit">
                <Timer size={12} /> Free in ~{formatDuration(item.nextFreeMinutes)}
              </p>
            )}

            <div className="flex flex-wrap gap-1.5 mt-2">
              {item.ports.map((port) => (
                <span key={port.id} className="flex items-center gap-1 text-[10px] bg-gray-50 px-2 py-1 rounded-lg text-gray-600">
                  <Dot status={port.status} />
                  {port.connectorType}
                  {port.status !== 'available' && port.minutesUntilFree !== null && (
                    <span className="text-amber-600">{port.minutesUntilFree}m</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {!loading && data.length === 0 && (
        <p className="text-sm text-gray-500 text-center py-8">No chargers found nearby</p>
      )}
    </div>
  );
}
