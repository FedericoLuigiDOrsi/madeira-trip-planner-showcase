import { useState } from 'react';
import { TRAILS } from '../data/trails';
import type { Trail } from '../types';
import { TrailCard } from './TrailCard';
import { TrailDetail } from './TrailDetail';

type Region = Trail['region'] | 'all';
type Difficulty = Trail['difficulty'] | 'all';

const REGION_LABELS: Record<Region, string> = { all: 'Tutti', norte: 'Nord', sul: 'Sud', leste: 'Est', montanha: 'Montagna' };
const DIFF_LABELS: Record<Difficulty, string> = { all: 'Tutti', easy: 'Facile', moderate: 'Medio', hard: 'Difficile', expert: 'Esperto' };

export default function Explore() {
  const today = new Date().toISOString().slice(0, 10);
  const [region, setRegion] = useState<Region>('all');
  const [diff, setDiff] = useState<Difficulty>('all');
  const [hikeDate, setHikeDate] = useState(today);
  const [detail, setDetail] = useState<Trail | null>(null);

  const filtered = TRAILS.filter(t =>
    (region === 'all' || t.region === region) &&
    (diff === 'all' || t.difficulty === diff),
  );

  return (
    <div className="pb-4">
      {/* Date picker */}
      <div className="px-screen-edge py-3">
        <label className="text-[11px] font-semibold text-ink-2 uppercase tracking-wider mb-1 block">
          Data escursione (meteo + urgenza permessi)
        </label>
        <input type="date" value={hikeDate} min={today}
          onChange={e => setHikeDate(e.target.value)}
          className="h-10 px-3 rounded-2xl border border-border bg-surface text-[14px] text-ink focus:outline-none focus:border-funchal"
        />
      </div>

      {/* Region filter */}
      <div className="flex gap-2 overflow-x-auto hide-scrollbar px-screen-edge pb-2">
        {(Object.keys(REGION_LABELS) as Region[]).map(r => (
          <button key={r} onClick={() => setRegion(r)}
            className={`shrink-0 h-8 px-3 rounded-full text-[12px] font-semibold transition-all ${
              region === r ? 'bg-dark text-white' : 'bg-surface border border-border text-ink-2'
            }`}>
            {REGION_LABELS[r]}
          </button>
        ))}
      </div>

      {/* Difficulty filter */}
      <div className="flex gap-2 overflow-x-auto hide-scrollbar px-screen-edge pb-3">
        {(Object.keys(DIFF_LABELS) as Difficulty[]).map(d => (
          <button key={d} onClick={() => setDiff(d)}
            className={`shrink-0 h-8 px-3 rounded-full text-[12px] font-semibold transition-all ${
              diff === d ? 'bg-dark text-white' : 'bg-surface border border-border text-ink-2'
            }`}>
            {DIFF_LABELS[d]}
          </button>
        ))}
      </div>

      {/* Trail grid */}
      <div className="px-screen-edge grid grid-cols-1 gap-3">
        {filtered.map(t => (
          <TrailCard key={t.id} trail={t} hikeDate={hikeDate} onClick={() => setDetail(t)} />
        ))}
        {filtered.length === 0 && (
          <p className="text-center text-ink-2 text-[14px] py-8">Nessun sentiero trovato per questi filtri.</p>
        )}
      </div>

      {detail && (
        <TrailDetail trail={detail} hikeDate={hikeDate} onClose={() => setDetail(null)} />
      )}
    </div>
  );
}
