import { Charger, Connector } from './charger';

export type CommunityReportType =
  | 'available'
  | 'busy'
  | 'closed'
  | 'wrong_location'
  | 'working';

export type AvailabilitySource = 'ocpi' | 'community' | 'ocm_site' | 'unknown';

export type TripRiskLevel = 'comfortable' | 'moderate' | 'risky';

export type RouteSideWarning = 'same_side' | 'opposite_side' | 'unknown';

export interface OperatorGuide {
  id: string;
  displayName: string;
  playStoreUrl: string;
  iosScheme?: string;
  androidPackage?: string;
  minWalletInr: number;
  paymentMethods: string[];
  signupSteps: string[];
  matched: boolean;
}

export interface CompatibilityInfo {
  compatible: boolean;
  carConnector: string;
  matchingConnectors: Connector[];
  maxCompatiblePowerKw: number | null;
  chargeEstimateLabel: string;
  warning?: string;
}

export interface CommunitySummary {
  reportCount: number;
  latestType: CommunityReportType | null;
  latestAt: string | null;
  summary: string | null;
}

export interface HonestAvailability {
  source: AvailabilitySource;
  siteStatus: string;
  portAvailabilityKnown: boolean;
  availablePorts: number | null;
  totalPorts: number;
  message: string;
  lastUpdated: string;
  community: CommunitySummary;
}

export interface EnrichedCharger extends Charger {
  operatorGuide: OperatorGuide;
  compatibility?: CompatibilityInfo;
  availability: HonestAvailability;
  pricingSource: 'estimated' | 'live';
  dataSource: 'ocm' | 'ocpi';
}

export interface CommunityReport {
  id: string;
  chargerId: number;
  type: CommunityReportType;
  note?: string;
  directionHint?: string;
  lat?: number;
  lng?: number;
  createdAt: string;
  expiresAt: string;
}

export interface TripRiskAssessment {
  level: TripRiskLevel;
  score: number;
  message: string;
  arrivalBufferPercent: number;
  estimatedStopCount: number;
  hasOppositeSideStops: boolean;
  hasSyntheticStops: boolean;
}

export interface BackupStopInfo {
  chargerId: number;
  name: string;
  operator: string;
  latitude: number;
  longitude: number;
  distanceKmFromPrimary: number;
}

export interface CorridorPlaybook {
  id: string;
  title: string;
  subtitle: string;
  origin: { name: string; lat: number; lng: number };
  destination: { name: string; lat: number; lng: number };
  recommendedCarIds: string[];
  tips: string[];
  tags: string[];
}

export interface PanicStationResult extends EnrichedCharger {
  reachable: boolean;
  arrivalSocEstimate: number | null;
  priorityScore: number;
}

export interface EvVsPetrolComparison {
  distanceKm: number;
  evEstimatedCostInr: number;
  petrolEstimatedCostInr: number;
  savingsInr: number;
  evEnergyKwh: number;
  petrolLiters: number;
  petrolPricePerLiter: number;
  efficiencyKwhPer100km: number;
  message: string;
}
