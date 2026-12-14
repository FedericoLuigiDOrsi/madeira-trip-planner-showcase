import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { PermitSlot } from '../src/types.js';

// Proxy for SIMplifica permit availability.
// SIMplifica requires auth for real slot data; we return a heuristic
// and surface the booking URL for the user to check/book directly.

const DAILY_SLOTS: Record<string, number> = {
  pr1: 200, 'pr1-1': 150, pr6: 300, pr8: 250, pr39: 100,
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const id = String(req.query.id ?? '');
  const date = String(req.query.date ?? '');
  if (!id || !date) return res.status(400).json({ error: 'id and date required' });

  const total = DAILY_SLOTS[id] ?? 100;
  const dow = new Date(date).getDay();
  const month = new Date(date).getMonth() + 1;
  const isWeekend = dow === 0 || dow === 6;
  const isPeak = month >= 6 && month <= 9;

  const fillRate = isWeekend && isPeak ? 0.65 : isWeekend ? 0.35 : isPeak ? 0.25 : 0.10;
  const available = Math.round(total * (1 - fillRate));

  const slot: PermitSlot = {
    date,
    available,
    total,
    source: 'heuristic',
  };
  res.status(200).json(slot);
}
