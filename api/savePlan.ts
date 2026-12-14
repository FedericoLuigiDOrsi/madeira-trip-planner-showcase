import type { VercelRequest, VercelResponse } from '@vercel/node';
import { listAll, update } from './_airtable.js';

// POST /api/savePlan { inviteCode, plan } — plan persisted as JSON on the Trip record

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const { inviteCode, plan } = req.body as { inviteCode: string; plan: unknown };
    const trips = await listAll<{ invite_code?: string }>('Trips');
    const trip = trips.find((t) => t.fields.invite_code === inviteCode) ?? trips[0];
    if (!trip) return res.status(404).json({ error: 'trip not found' });
    await update('Trips', trip.id, { plan_json: JSON.stringify(plan), status: 'planned' });
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
}
