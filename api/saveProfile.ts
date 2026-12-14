import type { VercelRequest, VercelResponse } from '@vercel/node';
import { update } from './_airtable.js';

// POST /api/saveProfile { travelerId, profile }
// Profile is stored as one JSON field: simpler schema, the engine reads it whole anyway.

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const { travelerId, profile } = req.body as { travelerId: string; profile: unknown };
    await update('Travelers', travelerId, { profile_json: JSON.stringify(profile) });
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
}
