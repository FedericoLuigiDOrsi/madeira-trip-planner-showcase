// ─── Trail ────────────────────────────────────────────────────────────────────
export type Difficulty = 'easy' | 'moderate' | 'hard' | 'expert';
export type TrailRegion = 'norte' | 'sul' | 'leste' | 'montanha';

export interface TrailPermit {
  required: boolean;
  portalUrl: string;          // SIMplifica deep-link
  priceEur: number;
  typicalSelloutLeadDays: number; // how many days ahead sells out
  dailySlots: number;
}

export interface Trail {
  id: string;               // e.g. "pr1"
  code: string;             // e.g. "PR 1"
  name: string;
  region: TrailRegion;
  difficulty: Difficulty;
  distanceKm: number;
  durationH: number;
  elevationGainM: number;
  summitElevationM: number; // used for Open-Meteo point forecast
  lat: number;              // trailhead lat
  lng: number;              // trailhead lng
  summitLat: number;
  summitLng: number;
  description: string;
  highlights: string[];
  permit: TrailPermit;
  allTrailsUrl?: string;
  photo: string;
  tags: string[];
}

// ─── Live status (Feature 1) ───────────────────────────────────────────────────
export type TrailStatusCode = 'open' | 'closed' | 'unknown';
export interface TrailStatus {
  trailId: string;
  status: TrailStatusCode;
  reason?: string;           // e.g. "fire risk"
  source: 'ifcn' | 'heuristic';
  checkedAt: string;         // ISO
}

export interface PermitSlot {
  date: string;             // ISO date
  available: number;
  total: number;
  source: 'simplifica' | 'heuristic';
}

// ─── Weather (Feature 2) ──────────────────────────────────────────────────────
export interface HourlyForecast {
  time: string;             // ISO
  tempC: number;
  precipMm: number;
  windKph: number;
  cloudCover: number;       // 0-100 %
  visibility: number;       // metres
}

export interface DayForecast {
  date: string;             // ISO date
  summaryEmoji: string;
  maxTempC: number;
  minTempC: number;
  precipMm: number;
  maxWindKph: number;
  fogRisk: 'low' | 'medium' | 'high';   // cloud+vis heuristic at summit
  suitability: 'great' | 'good' | 'poor' | 'unsafe';
  blockers: string[];       // e.g. ["fogRisk: high", "wind > 60 kph"]
  hours: HourlyForecast[];
  source: 'open-meteo' | 'mock';
}

// ─── Amenities (Feature 3) ────────────────────────────────────────────────────
export interface Amenity {
  id: string;
  name: string;
  type: 'cafe' | 'restaurant' | 'parking' | 'toilet' | 'shelter' | 'shop';
  lat: number;
  lng: number;
  distanceM: number;        // from trailhead
  openNow: boolean | null;  // null = unknown
  openingHours?: string;
  phone?: string;
  website?: string;
  source: 'osm' | 'mock';
}

// ─── Urgency (Feature 4) ──────────────────────────────────────────────────────
export interface BookingUrgency {
  trailId: string;
  hikeDate: string;         // ISO date user wants to hike
  bookByDate: string;       // ISO date — "prenota entro il…"
  daysLeft: number;         // from today to bookByDate
  urgencyLevel: 'ok' | 'soon' | 'urgent' | 'too-late';
  message: string;          // human-readable Italian
}

// ─── AI Itinerary (Feature 5) ─────────────────────────────────────────────────
export interface TrailContext {
  trailId: string;
  hikeDate: string;
  weather: DayForecast | null;
  status: TrailStatus | null;
  slots: PermitSlot | null;
  urgency: BookingUrgency | null;
  nearbyAmenities: Amenity[];
  feasibilityScore: number;   // 0-100
  blockers: string[];
  unverified: string[];       // honesty layer — what we couldn't verify
}

export interface ItineraryDay {
  date: string;
  trail: Trail | null;       // null = rest day
  context: TrailContext | null;
  narrative: string;
  tips: string[];
  timelineSlots: { time: string; activity: string }[];
}

export interface AIItinerary {
  days: ItineraryDay[];
  groupProfile: string;
  generalTips: string[];
  unverified: string[];
  model: string;
  generatedAt: string;
}

// ─── Planner Input ────────────────────────────────────────────────────────────
export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export interface PlannerInput {
  startDate: string;
  endDate: string;
  fitnessLevel: FitnessLevel;
  baseLocation: string;
  preferredRegions: TrailRegion[];
  maxDailyHours: number;
}
