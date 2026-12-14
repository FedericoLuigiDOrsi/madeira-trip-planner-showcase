// Data layer — one interface, two adapters.
// LocalAdapter: localStorage, zero-setup demo/dev. ApiAdapter: Vercel /api/* proxy to Airtable.
// Switch with VITE_DATA_MODE=api.

import type { CatalogItem, Plan, Traveler, TravelerProfile, Trip, Vote } from '../types';
import { CATALOG } from './catalog';

export interface TripState {
  trip: Trip;
  travelers: Traveler[];
  votes: Vote[];
  plan: Plan | null;
}

export interface DataAdapter {
  getTripState(inviteCode: string): Promise<TripState>;
  getCatalog(): Promise<CatalogItem[]>;
  join(inviteCode: string, name: string): Promise<Traveler>;
  saveProfile(travelerId: string, profile: TravelerProfile): Promise<void>;
  saveVotes(travelerId: string, votes: Vote[]): Promise<void>;
  setDoneVoting(travelerId: string): Promise<void>;
  addPlace(item: Omit<CatalogItem, 'id'>): Promise<CatalogItem>;
  savePlan(inviteCode: string, plan: Plan): Promise<void>;
}

// ——————————————————— Local adapter ———————————————————

const LS_KEY = 'madeira-trip-v1';

const DEFAULT_TRIP: Trip = {
  id: 'trip-1',
  name: 'Madeira 2026',
  startDate: '2026-08-13',
  endDate: '2026-08-22',
  numCars: 1,
  inviteCode: 'demo',
  status: 'collecting',
};

interface LocalDb {
  trip: Trip;
  travelers: Traveler[];
  votes: Vote[];
  plan: Plan | null;
  customPlaces: CatalogItem[];
}

function loadDb(): LocalDb {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDb;
      return { ...parsed, customPlaces: parsed.customPlaces ?? [] };
    }
  } catch {
    // corrupted storage → start fresh
  }
  return { trip: DEFAULT_TRIP, travelers: [], votes: [], plan: null, customPlaces: [] };
}

function saveDb(db: LocalDb) {
  localStorage.setItem(LS_KEY, JSON.stringify(db));
}

class LocalAdapter implements DataAdapter {
  async getTripState(): Promise<TripState> {
    const db = loadDb();
    return { trip: db.trip, travelers: db.travelers, votes: db.votes, plan: db.plan };
  }

  async getCatalog(): Promise<CatalogItem[]> {
    const db = loadDb();
    return [...CATALOG, ...db.customPlaces];
  }

  async join(_invite: string, name: string): Promise<Traveler> {
    const db = loadDb();
    const existing = db.travelers.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (existing) return existing;
    const traveler: Traveler = {
      id: `t-${Math.random().toString(36).slice(2, 9)}`,
      name,
      profile: null,
      doneVoting: false,
    };
    db.travelers.push(traveler);
    saveDb(db);
    return traveler;
  }

  async saveProfile(travelerId: string, profile: TravelerProfile): Promise<void> {
    const db = loadDb();
    const t = db.travelers.find((x) => x.id === travelerId);
    if (t) t.profile = profile;
    saveDb(db);
  }

  async saveVotes(travelerId: string, votes: Vote[]): Promise<void> {
    const db = loadDb();
    db.votes = db.votes.filter(
      (v) => !(v.travelerId === travelerId && votes.some((n) => n.itemId === v.itemId)),
    );
    db.votes.push(...votes);
    saveDb(db);
  }

  async setDoneVoting(travelerId: string): Promise<void> {
    const db = loadDb();
    const t = db.travelers.find((x) => x.id === travelerId);
    if (t) t.doneVoting = true;
    saveDb(db);
  }

  async addPlace(item: Omit<CatalogItem, 'id'>): Promise<CatalogItem> {
    const db = loadDb();
    const created: CatalogItem = { ...item, id: `custom-${Date.now()}` };
    db.customPlaces.push(created);
    saveDb(db);
    return created;
  }

  async savePlan(_invite: string, plan: Plan): Promise<void> {
    const db = loadDb();
    db.plan = plan;
    db.trip.status = 'planned';
    saveDb(db);
  }
}

// ——————————————————— API adapter (Vercel → Airtable) ———————————————————

async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`API ${path}: ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}

class ApiAdapter implements DataAdapter {
  getTripState(inviteCode: string) {
    return api<TripState>(`tripState?invite=${encodeURIComponent(inviteCode)}`);
  }
  getCatalog() {
    return api<CatalogItem[]>('catalog');
  }
  join(inviteCode: string, name: string) {
    return api<Traveler>('join', { inviteCode, name });
  }
  async saveProfile(travelerId: string, profile: TravelerProfile) {
    await api('saveProfile', { travelerId, profile });
  }
  async saveVotes(travelerId: string, votes: Vote[]) {
    await api('saveVotes', { travelerId, votes });
  }
  async setDoneVoting(travelerId: string) {
    await api('doneVoting', { travelerId });
  }
  addPlace(item: Omit<CatalogItem, 'id'>) {
    return api<CatalogItem>('addPlace', { item });
  }
  async savePlan(inviteCode: string, plan: Plan) {
    await api('savePlan', { inviteCode, plan });
  }
}

export const store: DataAdapter =
  import.meta.env.VITE_DATA_MODE === 'api' ? new ApiAdapter() : new LocalAdapter();

// Session identity (which traveler am I on this device)
const ME_KEY = 'madeira-me';
export function getMe(): { id: string; name: string } | null {
  try {
    const raw = localStorage.getItem(ME_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
export function setMe(me: { id: string; name: string }) {
  localStorage.setItem(ME_KEY, JSON.stringify(me));
}
