import type { Charger } from '../types/charger';
import { getGoogleMapsDirectionsUrl } from '../api/client';

interface ChargerDetailsProps {
  charger: Charger;
  userLat?: number;
  userLng?: number;
  onClose: () => void;
}

export default function ChargerDetails({
  charger,
  userLat,
  userLng,
  onClose,
}: ChargerDetailsProps) {
  const directionsUrl = getGoogleMapsDirectionsUrl(
    charger.latitude,
    charger.longitude,
    userLat,
    userLng
  );

  return (
    <div className="p-4 border-t border-gray-200 bg-white">
      <div className="flex items-start justify-between gap-2 mb-3">
        <h3 className="font-semibold text-gray-900 text-sm leading-snug">
          {charger.name}
        </h3>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 shrink-0"
          aria-label="Close details"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="space-y-2 text-sm text-gray-600">
        <p>{charger.address}</p>
        <p>
          <span className="font-medium text-gray-700">Operator:</span>{' '}
          {charger.operator}
        </p>
        <p>
          <span className="font-medium text-gray-700">Status:</span>{' '}
          <span
            className={
              charger.status.toLowerCase().includes('operational')
                ? 'text-green-600'
                : 'text-amber-600'
            }
          >
            {charger.status}
          </span>
        </p>
        {charger.distanceKm !== null && (
          <p>
            <span className="font-medium text-gray-700">Distance:</span>{' '}
            {charger.distanceKm.toFixed(1)} km
          </p>
        )}
        {charger.powerKw && (
          <p>
            <span className="font-medium text-gray-700">Max power:</span>{' '}
            {charger.powerKw} kW
            {charger.isFastCharge && (
              <span className="ml-1 text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
                Fast
              </span>
            )}
          </p>
        )}
      </div>

      {charger.connectors.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-medium text-gray-700 mb-1.5">Connectors</p>
          <div className="space-y-1">
            {charger.connectors.map((conn, i) => (
              <div
                key={i}
                className="flex items-center justify-between text-xs bg-gray-50 px-2 py-1.5 rounded"
              >
                <span>{conn.type}</span>
                <span className="text-gray-500">
                  {conn.currentType}
                  {conn.powerKw ? ` · ${conn.powerKw}kW` : ''}
                  {conn.quantity > 1 ? ` ×${conn.quantity}` : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <a
        href={directionsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm font-medium text-white bg-brand-600 rounded-lg hover:bg-brand-700 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
          />
        </svg>
        Navigate with Google Maps
      </a>
    </div>
  );
}
