import { TripPlan, TripChargingStop } from './tripPlanning';
import { fetchNearbyPlaces, placeLabel } from './nearbyPlaces';
import { reverseGeocode } from './geocoding';

function formatConnectorSummary(charger: TripChargingStop['charger']): string {
  if (charger.connectors?.length) {
    return charger.connectors
      .slice(0, 2)
      .map((c) => `${c.type}${c.powerKw ? ` ${c.powerKw}kW` : ''}`)
      .join(' · ');
  }
  return `${charger.isFastCharge ? 'DC Fast' : 'AC'} · ${charger.powerKw ?? '?'} kW`;
}

function buildBreakSuggestion(
  chargeMinutes: number,
  nearbyPlaces: TripChargingStop['nearbyPlaces']
): string {
  if (!nearbyPlaces?.length) {
    return `Charge ~${chargeMinutes} min · explore food options on Maps nearby`;
  }
  const top = nearbyPlaces.slice(0, 2);
  const names = top
    .map((p) => `${p.name} (${placeLabel(p.type)}, ${p.distanceM}m)`)
    .join(' · ');
  return `While charging ~${chargeMinutes} min — ${names}`;
}

export async function enrichTripWithPlaces(trip: TripPlan): Promise<TripPlan> {
  const enrichedStops = await Promise.all(
    trip.stops.map(async (stop, index) => {
      const [nearbyPlaces, locationName] = await Promise.all([
        fetchNearbyPlaces(stop.charger.latitude, stop.charger.longitude),
        reverseGeocode(stop.charger.latitude, stop.charger.longitude),
      ]);

      const kmMarker = Math.round(stop.distanceFromStartKm);
      const chargerName = stop.isEstimated
        ? `Charging zone · ${locationName}`
        : stop.charger.name;

      return {
        ...stop,
        locationName,
        kmMarker,
        charger: {
          ...stop.charger,
          name: chargerName,
          city: locationName.split(',')[0],
          address: `Route km ${kmMarker} · ${locationName}`,
        },
        connectorSummary: formatConnectorSummary(stop.charger),
        nearbyPlaces,
        breakSuggestion: buildBreakSuggestion(stop.chargeTimeMinutes, nearbyPlaces),
      };
    })
  );

  const enriched: TripPlan = {
    ...trip,
    stops: enrichedStops,
  };

  return {
    ...enriched,
    timeline: buildTimeline(enriched),
  };
}

export function buildTimeline(trip: TripPlan): TripTimelineStep[] {
  const steps: TripTimelineStep[] = [];

  steps.push({
    type: 'start',
    title: trip.origin.name,
    subtitle: 'Trip begins here',
    details: `Battery at ${trip.startSoc}%`,
    socFrom: trip.startSoc,
    lat: trip.origin.lat,
    lng: trip.origin.lng,
  });

  let prevDist = 0;

  trip.stops.forEach((stop, index) => {
    const driveKm = Math.round((stop.distanceFromStartKm - prevDist) * 10) / 10;
    const driveMin = stop.driveMinutesFromPrevious ?? Math.ceil((driveKm / 80) * 60);
    const location = stop.locationName ?? stop.charger.city ?? 'Highway';

    steps.push({
      type: 'drive',
      title: `Drive ${driveKm} km to Stop ${index + 1}`,
      subtitle: `~${driveMin} min on route`,
      distanceKm: driveKm,
      durationMinutes: driveMin,
      details: `Heading toward ${location}`,
      locationName: location,
    });

    steps.push({
      type: 'charge',
      title: `Stop ${index + 1} · ${location}`,
      subtitle: stop.isEstimated
        ? `Km ${stop.kmMarker ?? Math.round(stop.distanceFromStartKm)} · Find EV charger here`
        : stop.charger.operator,
      details: stop.connectorSummary ?? 'EV charging station',
      durationMinutes: stop.chargeTimeMinutes,
      cost: stop.chargeCost,
      socFrom: stop.arrivalSoc,
      socTo: stop.departureSoc,
      lat: stop.charger.latitude,
      lng: stop.charger.longitude,
      nearbyPlaces: stop.nearbyPlaces,
      stopIndex: index + 1,
      isEstimated: stop.isEstimated,
      locationName: location,
      kmMarker: stop.kmMarker ?? Math.round(stop.distanceFromStartKm),
      breakSuggestion: stop.breakSuggestion ?? buildBreakSuggestion(
        stop.chargeTimeMinutes,
        stop.nearbyPlaces
      ),
    });

    prevDist = stop.distanceFromStartKm;
  });

  const finalDriveKm = Math.round((trip.totalDistanceKm - prevDist) * 10) / 10;
  if (finalDriveKm > 0.5) {
    steps.push({
      type: 'drive',
      title: `Final ${finalDriveKm} km to ${trip.destination.name}`,
      subtitle: `~${Math.ceil((finalDriveKm / trip.totalDistanceKm) * trip.totalDriveTimeMinutes)} min`,
      distanceKm: finalDriveKm,
      durationMinutes: Math.ceil(
        (finalDriveKm / trip.totalDistanceKm) * trip.totalDriveTimeMinutes
      ),
      details: `Almost there — ${trip.destination.name} ahead`,
    });
  }

  steps.push({
    type: 'arrive',
    title: trip.destination.name,
    subtitle: 'Destination reached',
    details: `Estimated battery on arrival: ${trip.arrivalSoc}%`,
    socFrom: trip.arrivalSoc,
    lat: trip.destination.lat,
    lng: trip.destination.lng,
  });

  return steps;
}

export interface TripTimelineStep {
  type: 'start' | 'drive' | 'charge' | 'arrive';
  title: string;
  subtitle?: string;
  details?: string;
  durationMinutes?: number;
  distanceKm?: number;
  socFrom?: number;
  socTo?: number;
  cost?: number;
  lat?: number;
  lng?: number;
  nearbyPlaces?: TripChargingStop['nearbyPlaces'];
  stopIndex?: number;
  breakSuggestion?: string;
  isEstimated?: boolean;
  locationName?: string;
  kmMarker?: number;
}
