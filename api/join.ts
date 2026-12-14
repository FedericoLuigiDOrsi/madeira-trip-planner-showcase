import type { VercelRequest, VercelResponse } from '@vercel/node';
import { create, listAll } from './_airtable.js';

// POST /api/join { inviteCode, name } → Traveler (existing same-name traveler is reused)

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const { name } = req.body as { inviteCode: string; name: string };
    if (!name?.trim()) return res.status(400).json({ error: 'name required' });

    const travelers = await listAll<{ name?: string; done_voting?: boolean; profile_json?: string }>('Travelers');
    const existing = travelers.find(
      (t) => String(t.fields.name).toLowerCase() === name.trim().toLowerCase(),
    );
    if (existing) {
      return res.status(200).json({
        id: existing.id,
        name: existing.fields.name,
        doneVoting: Boolean(existing.fields.done_voting),
        profile: existing.fields.profile_json ? JSON.parse(existing.fields.profile_json) : null,
      });
    }

    const created = await create('Travelers', { name: name.trim(), done_voting: false });
    res.status(200).json({ id: created.id, name: name.trim(), doneVoting: false, profile: null });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
}
