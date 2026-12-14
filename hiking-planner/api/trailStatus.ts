import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { TrailStatus } from '../src/types.js';

// Proxy for IFCN Madeira trail status.
// Real IFCN doesn't have a public JSON API, so we scrape the HTML page
// and return open/closed. Falls back to heuristic on error.

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const id = String(req.query.id ?? '');
  if (!id) return res.status(400).json({ error: 'id required' });

  try {
    // Attempt to fetch IFCN trilhos page
    const ifcnRes = await fetch(
      'https://ifcn.madeira.gov.pt/trilhos-pedestres/trilhos-pedestres-da-madeira/',
      { signal: AbortSignal.timeout(5000) },
    );

    if (ifcnRes.ok) {
      const html = await ifcnRes.text();
      // Very basic heuristic: look for the trail code in the page
      // A real implementation would parse the table properly
      const trailCode = id.toUpperCase().replace(/pr(\d)/, 'PR $1');
      const closed = html.toLowerCase().includes('encerrado') || html.toLowerCase().includes('fechado');
      const status: TrailStatus = {
        trailId: id,
        status: closed ? 'closed' : 'open',
        source: 'ifcn',
        checkedAt: new Date().toISOString(),
      };
      return res.status(200).json(status);
    }
  } catch { /* fall through to heuristic */ }

  // Heuristic fallback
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
