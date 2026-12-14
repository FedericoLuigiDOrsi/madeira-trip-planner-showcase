import type { Amenity, Trail } from '../types';

const AMENITY_TYPES = ['cafe', 'restaurant', 'parking', 'toilets', 'shelter', 'shop'] as const;
const RADIUS_M = 1000;

// ─── OSM Overpass query ────────────────────────────────────────────────────
function buildQuery(lat: number, lng: number, radiusM: number): string {
  const around = `(around:${radiusM},${lat},${lng})`;
  return `[out:json][timeout:10];
(
  node["amenity"="cafe"]${around};
  node["amenity"="restaurant"]${around};
  node["amenity"="fast_food"]${around};
  node["amenity"="parking"]${around};
  node["amenity"="toilets"]${around};
  node["amenity"="shelter"]${around};
  node["shop"="outdoor"]${around};
  node["shop"="sports"]${around};
)out body;`;
}

function haversineM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── opening_hours → open-now resolution ─────────────────────────────────
function isOpenNow(hours?: string): boolean | null {
  if (!hours) return null;
  // Simple common patterns only — full OH spec is complex
  const now = new Date();
  const hhmm = now.getHours() * 60 + now.getMinutes();

  if (hours === '24/7') return true;

  // "Mo-Su 08:00-20:00" pattern
  const match = hours.match(/(\d{2}):(\d{2})-(\d{2}):(\d{2})/);
  if (match) {
    const open = parseInt(match[1]) * 60 + parseInt(match[2]);
    const close = parseInt(match[3]) * 60 + parseInt(match[4]);
    return hhmm >= open && hhmm < close;
  }
  return null;
}

function osmTypeToAmenity(tags: Record<string, string>): Amenity['type'] {
  if (tags.amenity === 'cafe') return 'cafe';
  if (tags.amenity === 'restaurant' || tags.amenity === 'fast_food') return 'restaurant';
  if (tags.amenity === 'parking') return 'parking';
  if (tags.amenity === 'toilets') return 'toilet';
  if (tags.amenity === 'shelter') return 'shelter';
  return 'shop';
}

// ─── Mock amenities for dev / fallback ───────────────────────────────────
function mockAmenities(trail: Trail): Amenity[] {
  return [
    {
      id: `mock-parking-${trail.id}`,
      name: 'Parcheggio trailhead',
      type: 'parking',
      lat: trail.lat,
      lng: trail.lng + 0.001,
      distanceM: 80,
      openNow: true,
      source: 'mock',
    },
    {
      id: `mock-cafe-${trail.id}`,
      name: 'Bar da montanha (stimato)',
      type: 'cafe',
      lat: trail.lat - 0.002,
      lng: trail.lng,
      distanceM: 320,
      openNow: null,
      openingHours: '08:00-18:00',
      source: 'mock',
    },
  ];
}

// ─── Main fetch ────────────────────────────────────────────────────────────
export async function fetchAmenities(trail: Trail): Promise<Amenity[]> {
  try {
    const query = buildQuery(trail.lat, trail.lng, RADIUS_M);
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: query,
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error('overpass err');
    const data = await res.json() as { elements: Array<{ id: number; lat: number; lon: number; tags: Record<string, string> }> };

    const amenities: Amenity[] = data.elements
      .filter(e => e.lat && e.lon)
      .map(e => ({
        id: String(e.id),
        name: e.tags.name ?? e.tags.amenity ?? 'Struttura',
        type: osmTypeToAmenity(e.tags),
        lat: e.lat,
        lng: e.lon,
        distanceM: Math.round(haversineM(trail.lat, trail.lng, e.lat, e.lon)),
        openNow: isOpenNow(e.tags.opening_hours),
        openingHours: e.tags.opening_hours,
        phone: e.tags.phone,
        website: e.tags.website,
        source: 'osm' as const,
      }))
      .sort((a, b) => a.distanceM - b.distanceM)
      .slice(0, 10);

    return amenities.length ? amenities : mockAmenities(trail);
  } catch {
    return mockAmenities(trail);
  }
}

export { AMENITY_TYPES };
