import type { VercelRequest, VercelResponse } from '@vercel/node';
import { listAll } from './_airtable.js';
import { CATALOG } from '../src/data/catalog.js';

// GET /api/catalog → curated catalog + custom places added by the group (Airtable `Catalog` table)

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  try {
    const custom = await listAll<Record<string, unknown>>('Catalog').catch(() => []);
    const customItems = custom.map((c) => ({
      id: c.id,
      title: c.fields.title,
      kind: 'poi',
      zone: c.fields.zone,
      vibeTags: String(c.fields.vibe_tags ?? 'natura').split(','),
      description: c.fields.description ?? 'Aggiunto dal gruppo',
      durationH: Number(c.fields.duration_h ?? 2),
      costTier: c.fields.cost_tier ?? '€',
      difficulty: c.fields.difficulty ?? 'facile',
      lat: Number(c.fields.lat ?? 32.74),
      lng: Number(c.fields.lng ?? -16.97),
      photo: c.fields.photo ?? '',
    }));
    res.status(200).json([...CATALOG, ...customItems]);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
}
