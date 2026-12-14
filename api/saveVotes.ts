import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createMany } from './_airtable.js';

// POST /api/saveVotes { travelerId, votes: Vote[] } — batched client-side (≤5 per call)

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const { travelerId, votes } = req.body as {
      travelerId: string;
      votes: { itemId: string; value: string; stage: string; order: number }[];
    };
    await createMany(
      'Votes',
      votes.map((v) => ({
        traveler: [travelerId],
        item_id: v.itemId,
        value: v.value,
        stage: v.stage,
        order: v.order,
      })),
    );
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
}
