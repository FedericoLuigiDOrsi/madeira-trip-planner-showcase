// Matching engine — pure, deterministic. Turns N travelers' votes into a week plan.
// Three phases: A) group scoring with veto/must-do, B) fairness pass, C) day assembly by zone.

import type {
  CatalogItem,
  Plan,
  PlanBlock,
  PlanDay,
  Slot,
  Traveler,
  Vote,
  Zone,
} from '../types';

const ZONE_ORDER: Zone[] = [
  'Funchal',
  'Est-Penisola',
  'Nord-Est',
  'Montagna-Centrale',
  'Nord-Ovest',
  'Sud-Ovest',
];

const PACE_LOAD: Record<string, number> = { chill: 2, medio: 3, pieno: 4 };
const BUDGET_RANK: Record<string, number> = { gratis: 0, '€': 1, '€€': 2, '€€€': 3 };

export interface EngineInput {
  travelers: Traveler[];
  catalog: CatalogItem[];
  votes: Vote[];
  numDays: number;
  startDate: string; // ISO
  /** Minimum personal top picks guaranteed per traveler. Target raises to +1 when days allow. */
  fairnessMin?: number;
}

interface ScoredItem {
  item: CatalogItem;
  score: number;
  likedBy: string[];
  mustDoBy?: string;
  optional: boolean;
  locked: boolean; // must-do or fairness-inserted: cannot be swapped out
}

function median<T>(values: T[], rank: (v: T) => number): number {
  if (values.length === 0) return 1;
  const sorted = values.map(rank).sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function addDays(iso: string, days: number): string {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Phase A — group scoring: likes summed, vetoes excluded, must-dos forced, fitness/budget modifiers. */
export function scoreItems(input: EngineInput): ScoredItem[] {
  const { travelers, catalog, votes } = input;
  const pois = catalog.filter((c) => c.kind === 'poi');

  const groupBudget = median(
    travelers.filter((t) => t.profile),
    (t) => BUDGET_RANK[t.profile!.budget],
  );
  const someoneLowFitness = travelers.some((t) => t.profile?.fitness === 'basso');

  const out: ScoredItem[] = [];
  for (const item of pois) {
    const itemVotes = votes.filter((v) => v.itemId === item.id && v.stage === '2-poi');
    // Veto: one veto excludes, always.
    if (itemVotes.some((v) => v.value === 'veto')) continue;

    const likedBy = itemVotes
      .filter((v) => v.value === 'like' || v.value === 'superlike')
      .map((v) => v.travelerId);
    const superliker = itemVotes.find((v) => v.value === 'superlike');

    let score = likedBy.length + (superliker ? 1 : 0); // superlike counts double
    // Soft budget penalty: above group median costs half a like, never excludes.
    if (BUDGET_RANK[item.costTier] > groupBudget) score -= 0.5;

    const optional = item.difficulty === 'duro' && someoneLowFitness;
    const mustDoBy = superliker
      ? travelers.find((t) => t.id === superliker.travelerId)?.name
      : undefined;

    if (likedBy.length === 0 && !mustDoBy) continue; // nobody wants it
    out.push({
      item,
      score,
      likedBy: likedBy.map((id) => travelers.find((t) => t.id === id)?.name ?? id),
      mustDoBy,
      optional,
      locked: Boolean(mustDoBy),
    });
  }
  // Deterministic order: score desc, then id for stability.
  return out.sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id));
}

/** Phase B — fairness: every traveler keeps at least `fairnessMin` of their personal top-3 in the selection. */
export function fairnessPass(
  scored: ScoredItem[],
  input: EngineInput,
  capacity: number,
): ScoredItem[] {
  const { travelers, votes } = input;
  const fairnessMin = input.fairnessMin ?? 1;
  // Generous days → aim for 2 personal picks each.
  const target = capacity >= travelers.length * 2 + 4 ? fairnessMin + 1 : fairnessMin;

  let selection = scored.slice(0, capacity);
  const rest = scored.slice(capacity);

  for (const t of travelers) {
    const personalOrder = votes
      .filter(
        (v) =>
          v.travelerId === t.id &&
          v.stage === '2-poi' &&
          (v.value === 'like' || v.value === 'superlike'),
      )
      .sort((a, b) => a.order - b.order)
      .map((v) => v.itemId);
    if (personalOrder.length === 0) continue;

    // Top-3: their liked items ranked by group score (desc), swipe order as tie-break.
    const top3 = [...personalOrder]
      .map((id) => ({
        id,
        groupScore: scored.find((s) => s.item.id === id)?.score ?? -1,
        order: personalOrder.indexOf(id),
      }))
      .filter((x) => x.groupScore >= 0)
      .sort((a, b) => b.groupScore - a.groupScore || a.order - b.order)
      .slice(0, 3);

    const have = top3.filter((x) => selection.some((s) => s.item.id === x.id)).length;
    let missing = Math.min(target, top3.length) - have;

    for (const pick of top3) {
      if (missing <= 0) break;
      if (selection.some((s) => s.item.id === pick.id)) continue;
      const candidate = rest.find((s) => s.item.id === pick.id);
      if (!candidate) continue;
      // Swap with lowest-score unlocked filler.
      const swapIdx = [...selection]
        .map((s, i) => ({ s, i }))
        .filter(({ s }) => !s.locked)
        .sort((a, b) => a.s.score - b.s.score)[0]?.i;
      if (swapIdx === undefined) break;
      candidate.locked = true;
      selection = [...selection.slice(0, swapIdx), candidate, ...selection.slice(swapIdx + 1)];
      missing--;
    }
  }
  return selection;
}

/** Phase C — assemble days: group by zone, order zones to minimize travel, attach meals. */
export function assembleDays(
  selection: ScoredItem[],
  input: EngineInput,
  loadPerDay: number,
): { days: PlanDay[]; bonus: CatalogItem[] } {
  const byZone = new Map<Zone, ScoredItem[]>();
  for (const s of selection) {
    const list = byZone.get(s.item.zone) ?? [];
    list.push(s);
    byZone.set(s.item.zone, list);
  }

  // Zones with content, in geographic ring order (adjacent zones on consecutive days).
  const zonesWithContent = ZONE_ORDER.filter((z) => (byZone.get(z)?.length ?? 0) > 0);
  const meals = input.catalog.filter((c) => c.kind === 'meal');
  const slots: Slot[] = ['mattina', 'pomeriggio', 'sera', 'mattina'];

  const days: PlanDay[] = [];
  const bonus: CatalogItem[] = [];
  let dayIndex = 0;

  for (const zone of zonesWithContent) {
    if (dayIndex >= input.numDays) {
      // Out of days: everything left becomes bonus.
      for (const s of byZone.get(zone) ?? []) bonus.push(s.item);
      continue;
    }
    const zoneItems = byZone.get(zone) ?? [];
    // One day per zone; spill-over within the zone gets extra days if available.
    let cursor = 0;
    while (cursor < zoneItems.length && dayIndex < input.numDays) {
      const todays = zoneItems.slice(cursor, cursor + loadPerDay);
      cursor += loadPerDay;

      const blocks: PlanBlock[] = todays.map((s, i) => ({
        slot: slots[i % slots.length],
        item: s.item,
        provenance: { likedBy: s.likedBy, mustDoBy: s.mustDoBy },
        optional: s.optional || undefined,
      }));

      // Lunch in the same zone when the catalog has one.
      const lunch = meals.find((m) => m.zone === zone);
      if (lunch) {
        blocks.splice(Math.min(1, blocks.length), 0, {
          slot: 'pranzo',
          item: lunch,
          provenance: { likedBy: [] },
        });
      }

      days.push({
        dayIndex,
        date: addDays(input.startDate, dayIndex),
        zone,
        blocks,
      });
      dayIndex++;
    }
    // Zone leftovers when days ran out mid-zone.
    for (const s of zoneItems.slice(cursor)) bonus.push(s.item);
  }

  // More days than zones → free Funchal day.
  while (dayIndex < input.numDays) {
    days.push({ dayIndex, date: addDays(input.startDate, dayIndex), zone: 'Funchal', blocks: [] });
    dayIndex++;
  }

  return { days, bonus };
}

export function generatePlan(input: EngineInput): Plan {
  const loadPerDay = median(
    input.travelers.filter((t) => t.profile),
    (t) => PACE_LOAD[t.profile!.pace],
  );
  const capacity = input.numDays * loadPerDay;

  const scored = scoreItems(input);
  const selection = fairnessPass(scored, input, capacity);
  const { days, bonus } = assembleDays(selection, input, loadPerDay);

  // Bonus also collects scored winners that never made selection.
  const inPlan = new Set(days.flatMap((d) => d.blocks.map((b) => b.item.id)));
  const inBonus = new Set(bonus.map((b) => b.id));
  for (const s of scored) {
    if (!inPlan.has(s.item.id) && !inBonus.has(s.item.id) && s.score >= 2) bonus.push(s.item);
  }

  return { days, bonus, generatedAt: new Date().toISOString() };
}
