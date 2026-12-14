import type { VercelRequest, VercelResponse } from '@vercel/node';
import { listAll } from './_airtable.js';

// GET /api/tripState?invite=<code>
// Returns { trip, travelers, votes, plan } in app shape.

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const invite = String(req.query.invite ?? '');
    const trips = await listAll<Record<string, unknown>>('Trips');
    const trip = trips.find((t) => t.fields.invite_code === invite) ?? trips[0];
    if (!trip) return res.status(404).json({ error: 'trip not found' });

    const [rawTravelers, votes] = await Promise.all([
      listAll<Record<string, unknown>>('Travelers'),
      listAll<Record<string, unknown>>('Votes'),
    ]);

    // Dedup by name (case-insensitive): keep the record with a profile, or the latest one.
    const seen = new Map<string, typeof rawTravelers[number]>();
    for (const t of rawTravelers) {
      const key = String(t.fields.name ?? '').toLowerCase().trim();
      if (!key) continue;
      const prev = seen.get(key);
      if (!prev) { seen.set(key, t); continue; }
      // prefer the one that has a profile
      const prevHasProfile = Boolean(prev.fields.profile_json);
      const currHasProfile = Boolean(t.fields.profile_json);
      if (currHasProfile && !prevHasProfile) seen.set(key, t);
    }
    const travelers = [...seen.values()];

    res.status(200).json({
      trip: {
        id: trip.id,
        name: trip.fields.name,
        startDate: trip.fields.start_date,
        endDate: trip.fields.end_date,
        numCars: trip.fields.num_cars ?? 1,
        inviteCode: trip.fields.invite_code,
        status: trip.fields.status ?? 'collecting',
      },
      travelers: travelers.map((t) => ({
        id: t.id,
        name: t.fields.name,
        doneVoting: Boolean(t.fields.done_voting),
        profile: t.fields.profile_json ? JSON.parse(String(t.fields.profile_json)) : null,
      })),
      votes: votes.map((v) => ({
        travelerId: Array.isArray(v.fields.traveler) ? v.fields.traveler[0] : v.fields.traveler,
        itemId: String(v.fields.item_id ?? ''),
        value: v.fields.value,
        stage: v.fields.stage,
        order: Number(v.fields.order ?? 0),
      })),
      plan: trip.fields.plan_json ? JSON.parse(String(trip.fields.plan_json)) : null,
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
}
