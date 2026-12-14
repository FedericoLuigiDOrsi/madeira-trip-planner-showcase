import type { VercelRequest, VercelResponse } from '@vercel/node';
import { update } from './_airtable.js';

// POST /api/doneVoting { travelerId }

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const { travelerId } = req.body as { travelerId: string };
    await update('Travelers', travelerId, { done_voting: true });
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
}
