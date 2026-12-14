import type { Trail, TrailContext } from '../types';
import { fetchSummitForecast } from './weather';
import { fetchTrailStatus, fetchPermitSlots } from './status';
import { fetchAmenities } from './amenities';
import { calcUrgency } from './urgency';

// ─── Feasibility score (0-100) ────────────────────────────────────────────
function calcFeasibility(
  status: TrailContext['status'],
  weather: TrailContext['weather'],
  slots: TrailContext['slots'],
): { score: number; blockers: string[]; unverified: string[] } {
  let score = 100;
  const blockers: string[] = [];
  const unverified: string[] = [];

  // Status
  if (status?.status === 'closed') { score -= 100; blockers.push('Sentiero chiuso'); }
  else if (status?.status === 'unknown') { score -= 10; unverified.push('Stato apertura non verificabile in tempo reale'); }
  else if (status?.source === 'heuristic') { unverified.push('Stato apertura basato su euristiche stagionali'); }

  // Weather
  if (weather?.suitability === 'unsafe') { score -= 60; blockers.push(...(weather.blockers ?? [])); }
  else if (weather?.suitability === 'poor') { score -= 30; blockers.push(...(weather.blockers ?? [])); }
  else if (weather?.suitability === 'good') { score -= 10; }
  if (weather?.source === 'mock') { unverified.push('Meteo non disponibile — dati stimati'); }

  // Slots
  if (slots && slots.available === 0) { score -= 100; blockers.push('Permessi esauriti per questa data'); }
  else if (slots && slots.available < 10) { score -= 20; blockers.push(`Solo ${slots.available} posti rimasti`); }
  if (slots?.source === 'heuristic') { unverified.push('Disponibilità permessi stimata, non verificata su SIMplifica'); }

  return { score: Math.max(0, score), blockers, unverified };
}

// ─── Assemble full context for one trail × date ───────────────────────────
export async function assembleTrailContext(trail: Trail, date: string): Promise<TrailContext> {
  const [weather, status, slots, amenities] = await Promise.all([
    fetchSummitForecast(trail, date),
    fetchTrailStatus(trail),
    fetchPermitSlots(trail, date),
    fetchAmenities(trail),
  ]);

  const urgency = calcUrgency(trail, date);
  const { score, blockers, unverified } = calcFeasibility(status, weather, slots);

  return {
    trailId: trail.id,
    hikeDate: date,
    weather,
    status,
    slots,
    urgency,
    nearbyAmenities: amenities,
    feasibilityScore: score,
    blockers,
    unverified,
  };
}

// ─── Assemble contexts for planner input (all days × candidate trails) ────
export async function assembleAllContexts(
  trails: Trail[],
  dates: string[],
): Promise<Record<string, Record<string, TrailContext>>> {
  // { trailId → { date → context } }
  const result: Record<string, Record<string, TrailContext>> = {};

  await Promise.all(
    trails.flatMap(trail =>
      dates.map(async date => {
        const ctx = await assembleTrailContext(trail, date);
        if (!result[trail.id]) result[trail.id] = {};
        result[trail.id][date] = ctx;
      }),
    ),
  );

  return result;
}

export function getDatesInRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const cur = new Date(startDate);
  const end = new Date(endDate);
  while (cur <= end) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

export function filterFeasible(
  trails: Trail[],
  contexts: Record<string, Record<string, TrailContext>>,
  date: string,
  minScore = 30,
): Trail[] {
  return trails.filter(t => (contexts[t.id]?.[date]?.feasibilityScore ?? 0) >= minScore);
}
