import type { Trail, TrailStatus, PermitSlot } from '../types';

// ─── IFCN scraper proxy (via our API route) ────────────────────────────────
export async function fetchTrailStatus(trail: Trail): Promise<TrailStatus> {
  try {
    const res = await fetch(`/api/hiking?action=status&id=${trail.id}`, { signal: AbortSignal.timeout(6000) });
    if (res.ok) {
      const data = await res.json() as TrailStatus;
      return data;
    }
  } catch { /* fall through */ }
  return euristicStatus(trail);
}

// ─── Heuristic: open unless July–September fire risk season ──────────────
function euristicStatus(trail: Trail): TrailStatus {
  const month = new Date().getMonth() + 1; // 1-12
  // Fire closure risk: Aug-Sep in montanha/norte regions
  const fireRisk = (month === 8 || month === 9) && (trail.region === 'montanha' || trail.region === 'norte');
  return {
    trailId: trail.id,
    status: fireRisk ? 'unknown' : 'open',
    reason: fireRisk ? 'Possibile chiusura per rischio incendi (agosto-settembre)' : undefined,
    source: 'heuristic',
    checkedAt: new Date().toISOString(),
  };
}

// ─── SIMplifica slot availability (via proxy) ─────────────────────────────
export async function fetchPermitSlots(trail: Trail, date: string): Promise<PermitSlot> {
  if (!trail.permit.required) {
    return { date, available: 9999, total: 9999, source: 'heuristic' };
  }
  try {
    const res = await fetch(`/api/hiking?action=slots&id=${trail.id}&date=${date}`, { signal: AbortSignal.timeout(6000) });
    if (res.ok) {
      const data = await res.json() as PermitSlot;
      return data;
    }
  } catch { /* fall through */ }

  // Heuristic: assume 60% full on weekends in summer
  const dow = new Date(date).getDay();
  const month = new Date(date).getMonth() + 1;
  const isWeekend = dow === 0 || dow === 6;
  const isPeak = month >= 6 && month <= 9;
  const fillRate = isWeekend && isPeak ? 0.6 : isWeekend ? 0.3 : 0.15;
  const total = trail.permit.dailySlots ?? 80;
  const available = Math.round(total * (1 - fillRate));
  return { date, available, total, source: 'heuristic' as const };
}
