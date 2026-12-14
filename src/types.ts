// Domain types — shared by UI, engine, and API layer.

export type Zone =
  | 'Funchal'
  | 'Sud-Ovest'
  | 'Nord-Ovest'
  | 'Nord-Est'
  | 'Est-Penisola'
  | 'Montagna-Centrale';

export type Pace = 'chill' | 'medio' | 'pieno';
export type BudgetTier = 'gratis' | '€' | '€€' | '€€€';
export type Fitness = 'basso' | 'medio' | 'alto';
export type Difficulty = 'facile' | 'medio' | 'duro';
export type VibeTag =
  | 'trekking'
  | 'mare'
  | 'gusto'
  | 'cultura'
  | 'relax'
  | 'avventura'
  | 'panorami'
  | 'natura'
  | 'vita-notturna'
  | 'gastronomia';

export interface Trip {
  id: string;
  name: string;
  startDate: string; // ISO
  endDate: string; // ISO
  numCars: number;
  inviteCode: string;
  status: 'collecting' | 'planned';
}

export interface TravelerProfile {
  pace: Pace;
  budget: '€' | '€€' | '€€€';
  fitness: Fitness;
  mustDoText: string;
  noGoText: string;
  food: string[];
  interests?: Partial<Record<VibeTag, number>>; // 1-5 interesse per topic
}

export interface Traveler {
  id: string;
  name: string;
  profile: TravelerProfile | null;
  doneVoting: boolean;
}

export interface CatalogItem {
  id: string;
  title: string;
  kind: 'vibe' | 'poi' | 'meal';
  zone: Zone;
  vibeTags: VibeTag[];
  description: string;
  durationH: number;
  costTier: BudgetTier;
  difficulty: Difficulty;
  lat: number;
  lng: number;
  photo: string;
  photoQuery?: string; // Unsplash search query for dynamic photo resolution
  emoji?: string;
  addedBy?: string;
}

export type VoteValue = 'like' | 'skip' | 'superlike' | 'veto';

export interface Vote {
  travelerId: string;
  itemId: string;
  value: VoteValue;
  stage: '1-vibe' | '2-poi';
  order: number; // swipe order, used as fairness tie-break
}

export type Slot = 'mattina' | 'pranzo' | 'pomeriggio' | 'sera';

export interface PlanBlock {
  slot: Slot;
  item: CatalogItem;
  provenance: { likedBy: string[]; mustDoBy?: string };
  optional?: boolean;
  locked?: boolean;
}

export interface PlanDay {
  dayIndex: number;
  date: string; // ISO
  zone: Zone;
  blocks: PlanBlock[];
}

export interface PlanAI {
  dayNarratives: string[];
  groupProfile: string;
  tips: string[];
  model: string;
  enhancedAt: string;
}

export interface Plan {
  days: PlanDay[];
  bonus: CatalogItem[];
  generatedAt: string;
  ai?: PlanAI;
}

// ─── Hiking types ──────────────────────────────────────────────────────────

export interface HourlyForecast {
  time: string;
  tempC: number;
  precipMm: number;
  windKph: number;
  cloudCover: number;
  visibility: number;
}

export type TrailDifficulty = 'easy' | 'moderate' | 'hard' | 'expert';
export type TrailRegion = 'norte' | 'sul' | 'leste' | 'montanha';

export interface TrailPermit {
  required: boolean;
  priceEur?: number;
  portalUrl: string;
  typicalSelloutLeadDays: number;
  dailySlots?: number;
}

export interface Trail {
  id: string;
  code: string;
  name: string;
  region: TrailRegion;
  difficulty: TrailDifficulty;
  distanceKm: number;
  elevationGainM: number;
  durationH: number;
  description: string;
  highlights: string[];
  tags: string[];
  lat: number;
  lng: number;
  summitLat: number;
  summitLng: number;
  summitElevationM: number;
  photo: string;
  permit: TrailPermit;
  allTrailsUrl?: string;
}

export interface TrailStatus {
  trailId?: string;
  status: 'open' | 'closed' | 'unknown';
  reason?: string;
  source: 'ifcn' | 'heuristic';
  checkedAt: string;
}

export type FogRisk = 'low' | 'medium' | 'high';
export type WeatherSuitability = 'great' | 'good' | 'poor' | 'unsafe';

export interface DayForecast {
  date: string;
  maxTempC: number;
  minTempC: number;
  precipMm: number;
  maxWindKph: number;
  cloudCoverPct?: number;
  fogRisk: FogRisk;
  suitability: WeatherSuitability;
  summaryEmoji: string;
  blockers: string[];
  hours?: HourlyForecast[];
  source: 'open-meteo' | 'seasonal' | 'mock';
}

export interface PermitSlot {
  date: string;
  total: number;
  available: number;
  source: 'simplifica' | 'heuristic';
}

export interface Amenity {
  id: string;
  name: string;
  type: 'cafe' | 'restaurant' | 'parking' | 'toilet' | 'shelter' | 'shop';
  lat: number;
  lng: number;
  distanceM: number;
  openNow: boolean | null;
  openingHours?: string;
  phone?: string;
  website?: string;
  source: 'osm' | 'mock';
}

export interface BookingUrgency {
  trailId?: string;
  hikeDate?: string;
  bookByDate: string;
  daysLeft: number;
  urgencyLevel: 'ok' | 'soon' | 'urgent' | 'too-late';
  message: string;
}

export interface HikingPick {
  trailId: string;
  suggestedDate?: string;
}
