import type { Charger } from '../types/charger';

interface ChargerListProps {
  chargers: Charger[];
  selectedId: number | null;
  onSelect: (charger: Charger) => void;
  loading: boolean;
  error: string | null;
}

export default function ChargerList({
  chargers,
  selectedId,
  onSelect,
  loading,
  error,
}: ChargerListProps) {
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center">
          <div className="w-8 h-8 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Finding nearby chargers...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center">
          <p className="text-sm text-red-600 font-medium mb-1">
            Failed to load chargers
          </p>
          <p className="text-xs text-gray-500">{error}</p>
        </div>
      </div>
    );
  }

  if (chargers.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <p className="text-sm text-gray-500 text-center">
          No chargers found in this area.
          <br />
          Try increasing the search radius.
        </p>
      </div>
    );
  }

  return (
    <ul className="flex-1 overflow-y-auto divide-y divide-gray-100">
      {chargers.map((charger) => (
        <li key={charger.id}>
          <button
            onClick={() => onSelect(charger)}
            className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors ${
              selectedId === charger.id ? 'bg-brand-50 border-l-4 border-brand-600' : ''
            }`}
          >
            <p className="text-sm font-medium text-gray-900 truncate">
              {charger.name}
            </p>
            <p className="text-xs text-gray-500 truncate mt-0.5">
              {charger.operator} · {charger.address}
            </p>
            <div className="flex items-center gap-2 mt-1">
              {charger.powerKw && (
                <span className="text-xs text-gray-600">{charger.powerKw} kW</span>
              )}
              {charger.isFastCharge && (
                <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
                  Fast
                </span>
              )}
              {charger.distanceKm !== null && (
                <span className="text-xs text-gray-400">
                  {charger.distanceKm.toFixed(1)} km
                </span>
              )}
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
}
