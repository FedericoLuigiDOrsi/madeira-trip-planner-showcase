import type { VercelRequest, VercelResponse } from '@vercel/node';
import { create } from './_airtable.js';

// POST /api/addPlace { item } → created CatalogItem

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const { item } = req.body as { item: Record<string, unknown> };
    const created = await create('Catalog', {
      title: item.title,
      kind: 'poi',
      zone: item.zone,
      vibe_tags: Array.isArray(item.vibeTags) ? item.vibeTags.join(',') : 'natura',
      description: item.description ?? 'Aggiunto dal gruppo',
      duration_h: item.durationH ?? 2,
      cost_tier: item.costTier ?? '€',
      difficulty: item.difficulty ?? 'facile',
      lat: item.lat,
      lng: item.lng,
      photo: item.photo ?? '',
    });
    res.status(200).json({ ...item, id: created.id });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
}
