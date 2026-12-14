import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { TrailStatus, PermitSlot } from '../src/types.js';

// Unified hiking proxy — ?action=status&id=pr1 or ?action=slots&id=pr1&date=2026-08-15

const DAILY_SLOTS: Record<string, number> = {
  pr1: 200, 'pr1-1': 150, pr6: 300, pr8: 250, pr39: 100,
};

async function handleStatus(id: string, res: VercelResponse) {
  try {
    const ifcnRes = await fetch(
      'https://ifcn.madeira.gov.pt/trilhos-pedestres/trilhos-pedestres-da-madeira/',
      { signal: AbortSignal.timeout(5000) },
    );
    if (ifcnRes.ok) {
      const html = await ifcnRes.text();
      const closed = html.toLowerCase().includes('encerrado') || html.toLowerCase().includes('fechado');
      const status: TrailStatus = {
        trailId: id,
        status: closed ? 'closed' : 'open',
        source: 'ifcn',
        checkedAt: new Date().toISOString(),
      };
      return res.status(200).json(status);
    }
  } catch { /* fall through */ }

  const month = new Date().getMonth() + 1;
  const fireRisk = month === 8 || month === 9;
  const status: TrailStatus = {
    trailId: id,
    status: fireRisk ? 'unknown' : 'open',
    reason: fireRisk ? 'Possibile chiusura per rischio incendi' : undefined,
    source: 'heuristic',
    checkedAt: new Date().toISOString(),
  };
  res.status(200).json(status);
}

async function handleSlots(id: string, date: string, res: VercelResponse) {
  const total = DAILY_SLOTS[id] ?? 100;
  const dow = new Date(date).getDay();
  const month = new Date(date).getMonth() + 1;
  const isWeekend = dow === 0 || dow === 6;
  const isPeak = month >= 6 && month <= 9;
  const fillRate = isWeekend && isPeak ? 0.65 : isWeekend ? 0.35 : isPeak ? 0.25 : 0.10;
  const slot: PermitSlot = {
    date,
    available: Math.round(total * (1 - fillRate)),
    total,
    source: 'heuristic',
  };
  res.status(200).json(slot);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const action = String(req.query.action ?? '');
  const id = String(req.query.id ?? '');
  if (!id) return res.status(400).json({ error: 'id required' });

  if (action === 'status') return handleStatus(id, res);
  if (action === 'slots') {
    const date = String(req.query.date ?? '');
    if (!date) return res.status(400).json({ error: 'date required' });
    return handleSlots(id, date, res);
  }
  return res.status(400).json({ error: 'action must be status or slots' });
}
