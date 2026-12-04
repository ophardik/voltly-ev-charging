import { TripRiskAssessment, TripRiskLevel } from '../types/enriched';
import { TripChargingStop, TripPlan } from './tripPlanning';

export function assessTripRisk(
  trip: Pick<
    TripPlan,
    | 'arrivalSoc'
    | 'targetArrivalSoc'
    | 'stops'
    | 'totalDistanceKm'
    | 'startSoc'
    | 'estimatedArrivalIfDirect'
    | 'status'
  >,
  stops: TripChargingStop[]
): TripRiskAssessment {
  const targetArrival = trip.targetArrivalSoc ?? 20;
  const estimatedStops = stops.filter((s) => s.isEstimated).length;
  const oppositeSide = stops.filter((s) => s.routeSide === 'opposite_side').length;

  let score = 100;

  if (trip.arrivalSoc < targetArrival) score -= 40;
  else if (trip.arrivalSoc < targetArrival + 10) score -= 20;
  else if (trip.arrivalSoc >= targetArrival + 15) score += 10;

  score -= estimatedStops * 15;
  score -= oppositeSide * 10;

  for (const stop of stops) {
    if (stop.arrivalSoc < 12) score -= 15;
    else if (stop.arrivalSoc < 18) score -= 8;
  }

  if (trip.status === 'direct' && trip.estimatedArrivalIfDirect >= targetArrival + 10) {
    score += 15;
  }

  score = Math.max(0, Math.min(100, score));

  let level: TripRiskLevel = 'comfortable';
  if (score < 45) level = 'risky';
  else if (score < 70) level = 'moderate';

  let message: string;
  switch (level) {
    case 'comfortable':
      message = `Comfortable plan — est. ${trip.arrivalSoc}% arrival with good buffers`;
      break;
    case 'moderate':
      message = `Moderate risk — charge earlier if driving fast or using AC`;
      break;
    case 'risky':
      message = `Tight plan — add buffer, verify stops on community tab, consider extra charge`;
      break;
  }

  if (estimatedStops > 0) {
    message += `. ${estimatedStops} planned stop(s) need charger verification on map.`;
  }

  return {
    level,
    score,
    message,
    arrivalBufferPercent: trip.arrivalSoc - targetArrival,
    estimatedStopCount: estimatedStops,
    hasOppositeSideStops: oppositeSide > 0,
    hasSyntheticStops: estimatedStops > 0,
  };
}
