import { useState, useMemo, useCallback } from 'react';
import { Search, Navigation, SlidersHorizontal, MapPin, Zap } from 'lucide-react';
import ChargerMap from '../ChargerMap';
import { useGeolocation } from '../../hooks/useGeolocation';
import { useChargers } from '../../hooks/useChargers';
import { geocodeLocation, getGoogleMapsDirectionsUrl, type CityInfo } from '../../api/client';
import type { Charger, FilterState, Coordinates } from '../../types/charger';

const DEFAULT_FILTERS: FilterState = {
  connectorType: 'all',
  currentType: 'all',
  fastChargeOnly: false,
  availableOnly: false,
  minPowerKw: 0,
};

function applyFilters(chargers: Charger[], filters: FilterState): Charger[] {
  return chargers.filter((c) => {
    if (filters.fastChargeOnly && !c.isFastCharge) return false;
    if (filters.minPowerKw > 0 && (c.powerKw ?? 0) < filters.minPowerKw) return false;
    if (filters.currentType !== 'all' && !c.connectors.some((x) => x.currentType === filters.currentType)) return false;
    if (filters.connectorType !== 'all' && !c.connectors.some((x) => x.type === filters.connectorType)) return false;
    return true;
  });
}

interface DiscoverViewProps {
  location: Coordinates | null;
  onLocationChange: (loc: Coordinates) => void;
  popularCities: CityInfo[];
  defaultLocation: CityInfo;
}

export default function DiscoverView({ location, onLocationChange, popularCities, defaultLocation }: DiscoverViewProps) {
  const effectiveLocation = location ?? { lat: defaultLocation.lat, lng: defaultLocation.lng };

  const { status, error: geoError, requestLocation } = useGeolocation({
    onLocationFound: onLocationChange,
    autoRequest: false,
    fallbackLocation: defaultLocation,
  });

  const [radius, setRadius] = useState(15);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [selectedCharger, setSelectedCharger] = useState<Charger | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const { chargers, loading, error: fetchError } = useChargers(effectiveLocation, radius);
  const filteredChargers = useMemo(() => applyFilters(chargers, filters), [chargers, filters]);

  const connectorTypes = useMemo(() => {
    const types = new Set<string>();
    chargers.forEach((c) => c.connectors.forEach((conn) => {
      if (conn.type !== 'Unknown') types.add(conn.type);
    }));
    return Array.from(types).sort();
  }, [chargers]);

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return;
    setSearchError(null);
    setSelectedCharger(null);
    try {
      const result = await geocodeLocation(searchQuery.trim());
      if (!result) { setSearchError('City not found — try Delhi, Mumbai, Bengaluru'); return; }
      onLocationChange({ lat: result.lat, lng: result.lng });
    } catch {
      setSearchError('Search failed. Please try again.');
    }
  }, [searchQuery, onLocationChange]);

  return (
    <div className="h-full flex flex-col bg-gray-100">
      {/* ── Map (hero, fixed height) ── */}
      <div className="relative shrink-0" style={{ height: '48vh', minHeight: 260 }}>
        <ChargerMap
          center={effectiveLocation}
          chargers={filteredChargers}
          selectedCharger={selectedCharger}
          onSelectCharger={setSelectedCharger}
        />

        {/* Floating search bar over map */}
        <div className="absolute top-3 left-3 right-3 z-[400] space-y-2">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Search Delhi, Mumbai, Bengaluru..."
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white rounded-xl shadow-md border-0 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2.5 rounded-xl shadow-md transition-colors ${
                showFilters ? 'bg-teal-600 text-white' : 'bg-white text-gray-600'
              }`}
            >
              <SlidersHorizontal size={18} />
            </button>
          </div>

          {!location && (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {popularCities.map((city) => (
                <button
                  key={city.name}
                  onClick={() => onLocationChange({ lat: city.lat, lng: city.lng })}
                  className="shrink-0 px-3 py-1.5 text-xs font-medium bg-white rounded-full shadow text-gray-700 hover:bg-teal-50 hover:text-teal-700 transition-colors"
                >
                  {city.name}
                </button>
              ))}
            </div>
          )}

          <button
            onClick={requestLocation}
            disabled={status === 'loading'}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white rounded-full shadow text-teal-700 hover:bg-teal-50 disabled:opacity-50 transition-colors"
          >
            <Navigation size={13} />
            {status === 'loading' ? 'Finding you...' : 'Use my location'}
          </button>
        </div>

        {(geoError || searchError) && (
          <p className="absolute bottom-2 left-3 right-3 z-[400] text-xs text-red-600 bg-red-50 px-3 py-1.5 rounded-lg shadow">
            {geoError || searchError}
          </p>
        )}
      </div>

      {/* ── Filters (collapsible) ── */}
      {showFilters && (
        <div className="shrink-0 px-4 py-3 bg-white border-b border-gray-200 space-y-2">
          <div className="flex flex-wrap gap-2">
            <select
              value={filters.currentType}
              onChange={(e) => setFilters({ ...filters, currentType: e.target.value as FilterState['currentType'] })}
              className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-gray-50"
            >
              <option value="all">All AC/DC</option>
              <option value="AC">AC only</option>
              <option value="DC">DC Fast</option>
            </select>
            <select
              value={filters.connectorType}
              onChange={(e) => setFilters({ ...filters, connectorType: e.target.value })}
              className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-gray-50"
            >
              <option value="all">All connectors</option>
              {connectorTypes.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-gray-50 cursor-pointer">
              <input type="checkbox" checked={filters.fastChargeOnly} onChange={(e) => setFilters({ ...filters, fastChargeOnly: e.target.checked })} />
              50kW+
            </label>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500 whitespace-nowrap">Radius: {radius} km</span>
            <input type="range" min={5} max={50} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="flex-1 accent-teal-600" />
          </div>
        </div>
      )}

      {/* ── Charger list (scrollable bottom sheet) ── */}
      <div className="flex-1 min-h-0 overflow-y-auto bg-white rounded-t-2xl shadow-[0_-4px_20px_rgba(0,0,0,0.08)] -mt-3 relative z-10">
        <div className="sticky top-0 bg-white px-4 pt-4 pb-2 border-b border-gray-100 z-10">
          <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-3" />
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-900">
              {loading ? 'Finding chargers...' : `${filteredChargers.length} chargers nearby`}
            </h2>
            {!location && (
              <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                Showing {defaultLocation.name}
              </span>
            )}
          </div>
        </div>

        {fetchError && (
          <p className="px-4 py-2 text-xs text-red-600">{fetchError}</p>
        )}

        <div className="divide-y divide-gray-100">
          {filteredChargers.map((charger) => (
            <button
              key={charger.id}
              onClick={() => setSelectedCharger(charger)}
              className={`w-full text-left px-4 py-3.5 hover:bg-gray-50 transition-colors ${
                selectedCharger?.id === charger.id ? 'bg-teal-50 border-l-4 border-teal-600' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{charger.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{charger.operator}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    {charger.powerKw && (
                      <span className="text-xs text-teal-700 font-medium flex items-center gap-0.5">
                        <Zap size={11} />{charger.powerKw} kW
                      </span>
                    )}
                    {charger.isFastCharge && (
                      <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-medium">Fast</span>
                    )}
                  </div>
                </div>
                {charger.distanceKm !== null && (
                  <span className="text-xs text-gray-500 shrink-0 flex items-center gap-0.5">
                    <MapPin size={11} />{charger.distanceKm.toFixed(1)} km
                  </span>
                )}
              </div>

              {selectedCharger?.id === charger.id && (
                <a
                  href={getGoogleMapsDirectionsUrl(charger.latitude, charger.longitude, effectiveLocation.lat, effectiveLocation.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 bg-teal-50 px-3 py-1.5 rounded-lg hover:bg-teal-100"
                >
                  <Navigation size={12} /> Navigate
                </a>
              )}
            </button>
          ))}
        </div>

        {!loading && filteredChargers.length === 0 && (
          <div className="text-center py-12 px-6">
            <p className="text-sm text-gray-500">No chargers found in this area.</p>
            <p className="text-xs text-gray-400 mt-1">Try increasing the search radius or pick another city.</p>
          </div>
        )}
      </div>
    </div>
  );
}
