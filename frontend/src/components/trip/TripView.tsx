import { useState } from 'react';
import { Route, Car } from 'lucide-react';
import CarHero from '../car/CarHero';
import FriendlySlider from '../ui/FriendlySlider';
import { geocodeLocation, planTrip, formatCurrency, formatDuration, getGoogleMapsDirectionsUrl, type CityInfo } from '../../api/client';
import { useCar } from '../../context/CarContext';
import type { TripPlan } from '../../types/api';
import type { Coordinates } from '../../types/charger';

interface TripViewProps {
  location: Coordinates | null;
  popularCities: CityInfo[];
  defaultLocation: CityInfo;
}

export default function TripView({ location, popularCities, defaultLocation }: TripViewProps) {
  const { car, charge, setCurrentSoc } = useCar();
  const [destination, setDestination] = useState('');
  const [plan, setPlan] = useState<TripPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveLocation = location ?? { lat: defaultLocation.lat, lng: defaultLocation.lng };

  const handlePlan = async () => {
    if (!car || !destination.trim()) return;
    setLoading(true);
    setError(null);
    setPlan(null);
    try {
      const dest = await geocodeLocation(destination.trim());
      if (!dest) { setError('Destination not found — try Mumbai, Goa, Jaipur'); return; }

      setPlan(await planTrip({
        originLat: effectiveLocation.lat,
        originLng: effectiveLocation.lng,
        destLat: dest.lat,
        destLng: dest.lng,
        originName: 'Your location',
        destName: dest.displayName.split(',')[0],
        batteryCapacityKwh: car.usableKwh,
        startSoc: charge.currentSoc,
        targetArrivalSoc: 20,
        carMaxChargeKw: car.maxDcKw,
        efficiencyKwhPer100km: car.efficiencyKwhPer100km,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Trip planning failed');
    } finally {
      setLoading(false);
    }
  };

  if (!car) return null;

  return (
    <div className="p-4 space-y-4">
      <CarHero />

      <div className="card p-4 space-y-4">
        <p className="text-xs text-gray-500 flex items-center gap-1">
          <Car size={13} /> {car.model} · {car.rangeKm} km ARAI range
        </p>

        <div>
          <label className="text-xs text-gray-500">From</label>
          <p className="text-sm font-medium text-gray-900">Your current location</p>
        </div>

        <div>
          <label className="text-xs text-gray-500">To</label>
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handlePlan()}
            placeholder="Mumbai, Goa, Jaipur, Bengaluru..."
            className="w-full mt-1 px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <div className="flex flex-wrap gap-2 mt-2">
            {popularCities.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => { setDestination(c.name); }}
                className="px-3 py-1 text-xs font-medium rounded-full bg-teal-50 text-teal-700 hover:bg-teal-100"
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        <FriendlySlider
          label="Starting charge"
          value={charge.currentSoc}
          onChange={setCurrentSoc}
          subValue={`~${Math.round((charge.currentSoc / 100) * car.rangeKm)} km`}
        />

        <button onClick={handlePlan} disabled={loading || !destination.trim()} className="btn-primary">
          {loading ? 'Planning route...' : 'Plan trip'}
        </button>
      </div>

      {error && <p className="text-xs text-red-600 text-center">{error}</p>}

      {plan && (
        <div className="space-y-3">
          <div className="card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Route size={16} className="text-teal-600" />
              <span className="text-sm font-semibold text-gray-900">Trip summary</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-xs text-gray-500">Distance</p><p className="font-bold">{plan.totalDistanceKm} km</p></div>
              <div><p className="text-xs text-gray-500">Drive</p><p className="font-bold">{formatDuration(plan.totalDriveTimeMinutes)}</p></div>
              <div><p className="text-xs text-gray-500">Charging</p><p className="font-bold">{formatDuration(plan.totalChargeTimeMinutes)}</p></div>
              <div><p className="text-xs text-gray-500">Cost</p><p className="font-bold text-teal-700">{formatCurrency(plan.totalCost)}</p></div>
            </div>
            <p className="text-xs text-gray-500 mt-3 pt-3 border-t border-gray-100">
              Arrive with <span className="font-semibold text-amber-600">{plan.arrivalSoc}%</span> · {plan.stops.length} charging stop{plan.stops.length !== 1 ? 's' : ''}
            </p>
          </div>

          {plan.stops.map((stop, i) => (
            <div key={stop.charger.id} className="card p-4">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center text-sm font-bold shrink-0">{i + 1}</div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{stop.charger.name}</p>
                  <p className="text-xs text-gray-500">{stop.charger.operator}</p>
                  <p className="text-xs text-gray-600 mt-1">
                    {stop.arrivalSoc}% → {stop.departureSoc}% · {formatDuration(stop.chargeTimeMinutes)} · {formatCurrency(stop.chargeCost)}
                  </p>
                </div>
              </div>
            </div>
          ))}

          <a
            href={getGoogleMapsDirectionsUrl(plan.destination.lat, plan.destination.lng, plan.origin.lat, plan.origin.lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center py-3 rounded-xl border border-teal-200 text-teal-700 text-sm font-semibold hover:bg-teal-50"
          >
            Open in Google Maps
          </a>
        </div>
      )}
    </div>
  );
}
