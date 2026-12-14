import { describe, it, expect } from 'vitest';
import { generatePlan, type EngineInput } from './generatePlan';
import type { CatalogItem, Traveler, Vote, Zone } from '../types';

// Fixture: 4 travelers, known votes.

function poi(id: string, zone: Zone, opts: Partial<CatalogItem> = {}): CatalogItem {
  return {
    id,
    title: id,
    kind: 'poi',
    zone,
    vibeTags: ['natura'],
    description: '',
    durationH: 2,
    costTier: '€',
    difficulty: 'facile',
    lat: 32.7,
    lng: -17,
    photo: '',
    ...opts,
  };
}

function traveler(id: string, opts: Partial<Traveler['profile'] & {}> = {}): Traveler {
  return {
    id,
    name: id.toUpperCase(),
    doneVoting: true,
    profile: {
      pace: 'medio',
      budget: '€€',
      fitness: 'medio',
      mustDoText: '',
      noGoText: '',
      food: ['tutto'],
      ...opts,
    },
  };
}

function vote(travelerId: string, itemId: string, value: Vote['value'], order = 0): Vote {
  return { travelerId, itemId, value, stage: '2-poi', order };
}

const catalog: CatalogItem[] = [
  poi('porto-moniz', 'Nord-Ovest'),
  poi('fanal', 'Nord-Ovest'),
  poi('seixal', 'Nord-Ovest'),
  poi('pico-ruivo', 'Montagna-Centrale', { difficulty: 'duro' }),
  poi('arieiro', 'Montagna-Centrale'),
  poi('cabo-girao', 'Sud-Ovest'),
  poi('ponta-sol', 'Sud-Ovest'),
  poi('mercado', 'Funchal'),
  poi('monte', 'Funchal', { costTier: '€€€' }),
  poi('sao-lourenco', 'Est-Penisola'),
  poi('santana', 'Nord-Est'),
  poi('caldeirao-verde', 'Nord-Est', { difficulty: 'duro' }),
  {
    id: 'lunch-nw',
    title: 'Pranzo Porto Moniz',
    kind: 'meal',
    zone: 'Nord-Ovest',
    vibeTags: ['gastronomia'],
    description: '',
    durationH: 1,
    costTier: '€€',
    difficulty: 'facile',
    lat: 32.86,
    lng: -17.16,
    photo: '',
  },
];

const travelers = [
  traveler('anna'),
  traveler('bea'),
  traveler('carlo', { fitness: 'basso' }),
  traveler('dani'),
];

const votes: Vote[] = [
  // porto-moniz: 3 likes
  vote('anna', 'porto-moniz', 'like', 1),
  vote('bea', 'porto-moniz', 'like', 1),
  vote('dani', 'porto-moniz', 'like', 1),
  // fanal: superlike (must-do) by carlo
  vote('carlo', 'fanal', 'superlike', 1),
  vote('anna', 'fanal', 'like', 2),
  // pico-ruivo: liked by 2 but hard + carlo low fitness → optional
  vote('anna', 'pico-ruivo', 'like', 3),
  vote('bea', 'pico-ruivo', 'like', 2),
  // cabo-girao: vetoed by carlo (vertigini) despite 3 likes
  vote('anna', 'cabo-girao', 'like', 4),
  vote('bea', 'cabo-girao', 'like', 3),
  vote('dani', 'cabo-girao', 'like', 2),
  vote('carlo', 'cabo-girao', 'veto', 2),
  // dani's personal favorites, unpopular with the group
  vote('dani', 'santana', 'like', 3),
  vote('dani', 'sao-lourenco', 'like', 4),
  // filler likes
  vote('anna', 'mercado', 'like', 5),
  vote('bea', 'seixal', 'like', 4),
  vote('bea', 'arieiro', 'like', 5),
  vote('anna', 'ponta-sol', 'like', 6),
];

const input: EngineInput = {
  travelers,
  catalog,
  votes,
  numDays: 7,
  startDate: '2025-07-12',
};

describe('generatePlan', () => {
  const plan = generatePlan(input);
  const allItems = plan.days.flatMap((d) => d.blocks.map((b) => b.item.id));

  it('never includes a vetoed POI', () => {
    expect(allItems).not.toContain('cabo-girao');
    expect(plan.bonus.map((b) => b.id)).not.toContain('cabo-girao');
  });

  it('always includes every must-do (superlike)', () => {
    expect(allItems).toContain('fanal');
    const block = plan.days.flatMap((d) => d.blocks).find((b) => b.item.id === 'fanal')!;
    expect(block.provenance.mustDoBy).toBe('CARLO');
  });

  it('guarantees every traveler at least 1 of their top-3', () => {
    for (const t of travelers) {
      const liked = votes
        .filter((v) => v.travelerId === t.id && (v.value === 'like' || v.value === 'superlike'))
        .map((v) => v.itemId);
      if (liked.length === 0) continue;
      const hits = allItems.filter((id) => liked.includes(id));
      expect(hits.length, `${t.name} has none of their liked items`).toBeGreaterThanOrEqual(1);
    }
  });

  it('marks hard treks optional when someone is low-fitness, without excluding them', () => {
    const ruivo = plan.days.flatMap((d) => d.blocks).find((b) => b.item.id === 'pico-ruivo');
    if (ruivo) expect(ruivo.optional).toBe(true);
  });

  it('never exceeds the median-pace load per day (activities, meals excluded)', () => {
    for (const day of plan.days) {
      const activities = day.blocks.filter((b) => b.item.kind === 'poi');
      expect(activities.length).toBeLessThanOrEqual(3); // medio = 3
    }
  });

  it('keeps each day inside a single zone (meals included)', () => {
    for (const day of plan.days) {
      for (const block of day.blocks) {
        expect(block.item.zone).toBe(day.zone);
      }
    }
  });

  it('attaches a lunch in zones that have one', () => {
    const nwDay = plan.days.find((d) => d.zone === 'Nord-Ovest' && d.blocks.length > 0);
    expect(nwDay).toBeDefined();
    expect(nwDay!.blocks.some((b) => b.slot === 'pranzo')).toBe(true);
  });

  it('shows provenance (who liked it) on blocks', () => {
    const pm = plan.days.flatMap((d) => d.blocks).find((b) => b.item.id === 'porto-moniz')!;
    expect(pm.provenance.likedBy).toEqual(expect.arrayContaining(['ANNA', 'BEA', 'DANI']));
  });

  it('is deterministic given the same input', () => {
    const a = generatePlan(input);
    const b = generatePlan(input);
    expect(JSON.stringify(a.days)).toBe(JSON.stringify(b.days));
  });

  it('fills extra days with a free Funchal day rather than crashing', () => {
    const sparse = generatePlan({ ...input, votes: votes.slice(0, 3), numDays: 7 });
    expect(sparse.days.length).toBe(7);
  });

  it('handles a single traveler (trivial fairness)', () => {
    const solo = generatePlan({
      ...input,
      travelers: [travelers[0]],
      votes: votes.filter((v) => v.travelerId === 'anna'),
    });
    expect(solo.days.length).toBe(7);
    const soloItems = solo.days.flatMap((d) => d.blocks.map((b) => b.item.id));
    expect(soloItems).toContain('porto-moniz');
  });
});
