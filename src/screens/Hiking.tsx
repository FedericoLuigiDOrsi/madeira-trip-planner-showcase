import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip as LTooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Page } from '../ui/AppShell';
import type { Trail, TrailStatus, DayForecast, Amenity, PermitSlot, TravelerProfile } from '../types';
import { TRAILS } from '../data/trails';
import { fetchTrailStatus, fetchPermitSlots } from '../engine/hiking-status';
import { fetchSummitForecast } from '../engine/hiking-weather';
import { fetchAmenities } from '../engine/hiking-amenities';
import { calcUrgency } from '../engine/hiking-urgency';
import { store, getMe } from '../data/store';

const TRIP_START = '2026-08-13';
const TRIP_END   = '2026-08-22';
const INVITE_CODE = 'demo';

const LS_PICKS = 'mtp_hiking_picks_v1';

function loadPicks(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(LS_PICKS) ?? '[]')); } catch { return new Set(); }
}
function savePicks(picks: Set<string>) {
  localStorage.setItem(LS_PICKS, JSON.stringify([...picks]));
}

// ─── Group compatibility score ─────────────────────────────────────────────
function groupScore(trail: Trail, profiles: (TravelerProfile | null)[]): number {
  const valid = profiles.filter(Boolean) as TravelerProfile[];
  if (valid.length === 0) return 50;

  // Fitness check: hard/expert trail → need fitness alto
  const fitnessMap = { basso: 1, medio: 2, alto: 3 };
  const diffMap: Record<Trail['difficulty'], number> = { easy: 1, moderate: 2, hard: 3, expert: 4 };
  const trailLevel = diffMap[trail.difficulty];
  const avgFitness = valid.reduce((s, p) => s + (fitnessMap[p.fitness] ?? 2), 0) / valid.length;
  const fitnessScore = Math.max(0, 1 - Math.max(0, trailLevel - avgFitness) * 0.35);

  // Interest: media interesse trekking + natura
  const avgInterest = valid.reduce((s, p) => {
    const t = p.interests?.trekking ?? 3;
    const n = p.interests?.natura ?? 3;
    return s + (t + n) / 2;
  }, 0) / valid.length;
  const interestScore = avgInterest / 5;

  // No-go check: se qualcuno ha "no trekking" / "no escursioni" nel testo
  const noGoHits = valid.filter(p =>
    p.noGoText?.toLowerCase().match(/trekk|escursion|hik|cammin/)
  ).length;
  const noGoPenalty = noGoHits > 0 ? 0.6 : 1;

  return Math.round(fitnessScore * 0.4 * 100 + interestScore * 0.6 * 100) * noGoPenalty;
}

const DIFF_COLOR: Record<Trail['difficulty'], string> = {
  easy: 'bg-emerald-100 text-emerald-700',
  moderate: 'bg-amber-100 text-amber-700',
  hard: 'bg-orange-100 text-orange-700',
  expert: 'bg-red-100 text-red-600',
};
const DIFF_LABEL: Record<Trail['difficulty'], string> = {
  easy: 'Facile', moderate: 'Medio', hard: 'Difficile', expert: 'Esperto',
};

function ScorePie({ score }: { score: number }) {
  const color = score >= 70 ? '#22c55e' : score >= 45 ? '#f59e0b' : '#ef4444';
  return (
    <div className="flex flex-col items-center">
      <div
        className="w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-[13px] text-white shadow-soft"
        style={{ background: color }}
      >
        {Math.round(score)}
      </div>
      <span className="text-[9px] text-ink-3 mt-0.5 font-medium">fit gruppo</span>
    </div>
  );
}

// ─── Route map (trailhead → summit) ────────────────────────────────────────
function FitBounds({ a, b }: { a: [number, number]; b: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.fitBounds([a, b], { padding: [34, 34], maxZoom: 14 });
  }, [a, b, map]);
  return null;
}

function TrailMap({ trail }: { trail: Trail }) {
  const start: [number, number] = [trail.lat, trail.lng];
  const summit: [number, number] = [trail.summitLat, trail.summitLng];
  const center: [number, number] = [(start[0] + summit[0]) / 2, (start[1] + summit[1]) / 2];

  return (
    <div>
      <div className="w-full h-[180px] rounded-2xl overflow-hidden border border-border shadow-soft">
        <MapContainer
          center={center}
          zoom={13}
          style={{ height: '100%', width: '100%' }}
          zoomControl={false}
          attributionControl={false}
          scrollWheelZoom={false}
        >
          <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
          <Polyline
            positions={[start, summit]}
            pathOptions={{ color: '#0e7490', weight: 3, dashArray: '6 8', opacity: 0.85 }}
          />
          <CircleMarker center={start} radius={8}
            pathOptions={{ color: '#fff', weight: 2, fillColor: '#22c55e', fillOpacity: 1 }}>
            <LTooltip>Partenza · {trail.code}</LTooltip>
          </CircleMarker>
          <CircleMarker center={summit} radius={8}
            pathOptions={{ color: '#fff', weight: 2, fillColor: '#1f2937', fillOpacity: 1 }}>
            <LTooltip>Vetta · {trail.summitElevationM}m</LTooltip>
          </CircleMarker>
          <FitBounds a={start} b={summit} />
        </MapContainer>
      </div>
      <div className="flex items-center justify-between mt-1.5 px-0.5">
        <span className="flex items-center gap-1 text-[10.5px] text-ink-3">
          <span className="w-2 h-2 rounded-full bg-emerald-500" /> Partenza
          <span className="w-2 h-2 rounded-full bg-ink ml-2" /> Vetta
        </span>
        <a
          href={`https://www.google.com/maps/dir/?api=1&origin=${trail.lat},${trail.lng}&destination=${trail.summitLat},${trail.summitLng}&travelmode=walking`}
          target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-0.5 text-[11px] font-semibold text-funchal"
        >
          <span className="material-symbols-outlined text-[14px]">navigation</span>
          Indicazioni
        </a>
      </div>
      <p className="text-[10px] text-ink-3 mt-1">Tracciato indicativo · partenza → vetta</p>
    </div>
  );
}

// ─── Detail bottom sheet ───────────────────────────────────────────────────
function TrailDetail({
  trail, hikeDate, onClose, isPicked, onTogglePick,
}: {
  trail: Trail; hikeDate: string; onClose: () => void;
  isPicked: boolean; onTogglePick: () => void;
}) {
  const [status, setStatus]   = useState<TrailStatus | null>(null);
  const [weather, setWeather] = useState<DayForecast | null>(null);
  const [slots, setSlots]     = useState<PermitSlot | null>(null);
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const urgency = calcUrgency(trail, hikeDate);

  useEffect(() => {
    fetchTrailStatus(trail).then(setStatus);
    fetchSummitForecast(trail, hikeDate).then(setWeather);
    fetchPermitSlots(trail, hikeDate).then(setSlots);
    fetchAmenities(trail).then(setAmenities);
  }, [trail.id, hikeDate]);

  const suitColor = { great: 'text-emerald-600', good: 'text-funchal', poor: 'text-amber-600', unsafe: 'text-red-500' }[weather?.suitability ?? 'good'];
  const urgColor = {
    ok: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    soon: 'bg-amber-50 border-amber-200 text-amber-700',
    urgent: 'bg-red-50 border-red-200 text-red-700',
    'too-late': 'bg-red-100 border-red-300 text-red-800',
  }[urgency.urgencyLevel];

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center" onClick={onClose}>
      <div
        className="w-full max-w-[430px] bg-bg rounded-t-[28px] max-h-[92dvh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Hero */}
        <div className="relative h-52 shrink-0">
          <img src={trail.photo} alt={trail.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
          <button onClick={onClose} className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px] text-ink">close</span>
          </button>
          <div className="absolute bottom-4 left-4">
            <p className="text-white/70 text-[11px] font-semibold uppercase tracking-wider">{trail.code}</p>
            <h2 className="text-white font-display font-bold text-[22px]">{trail.name}</h2>
          </div>
        </div>

        <div className="p-5">
          {/* Stats */}
          <div className="flex gap-2 mb-4">
            {[
              { i: 'straighten', v: `${trail.distanceKm}km` },
              { i: 'schedule', v: `${trail.durationH}h` },
              { i: 'trending_up', v: `+${trail.elevationGainM}m` },
              { i: 'landscape', v: `${trail.summitElevationM}m` },
            ].map(m => (
              <div key={m.i} className="flex-1 bg-surface rounded-2xl py-2.5 flex flex-col items-center gap-0.5 border border-border">
                <span className="material-symbols-outlined text-[18px] text-ink-2">{m.i}</span>
                <span className="text-[11px] font-semibold text-ink text-center">{m.v}</span>
              </div>
            ))}
          </div>

          <p className="text-[13.5px] text-ink-2 leading-relaxed mb-4">{trail.description}</p>

          {/* Mappa percorso */}
          <div className="mb-4">
            <p className="text-[11px] font-semibold text-ink-3 uppercase tracking-wider mb-2">Percorso</p>
            <TrailMap trail={trail} />
          </div>

          {/* Stato sentiero */}
          <div className="mb-4">
            <p className="text-[11px] font-semibold text-ink-3 uppercase tracking-wider mb-2">Stato sentiero</p>
            {!status ? (
              <div className="ai-shimmer h-10 rounded-2xl" />
            ) : (
              <div className={`flex items-center gap-2 p-3 rounded-2xl border text-[13px] ${
                status.status === 'open' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' :
                status.status === 'closed' ? 'bg-red-50 border-red-200 text-red-700' :
                'bg-amber-50 border-amber-200 text-amber-700'
              }`}>
                <span className="material-symbols-outlined text-[18px]">
                  {status.status === 'open' ? 'check_circle' : status.status === 'closed' ? 'cancel' : 'help'}
                </span>
                <div>
                  <p className="font-semibold">
                    {status.status === 'open' ? 'Aperto' : status.status === 'closed' ? 'Chiuso' : 'Incerto'}
                  </p>
                  {status.reason && <p className="text-[11px] opacity-75">{status.reason}</p>}
                  {status.source === 'heuristic' && <p className="text-[10px] opacity-60">Stima stagionale</p>}
                </div>
              </div>
            )}
          </div>

          {/* Meteo vetta */}
          <div className="mb-4">
            <p className="text-[11px] font-semibold text-ink-3 uppercase tracking-wider mb-2">
              Meteo vetta — {trail.summitElevationM}m
            </p>
            {!weather ? (
              <div className="ai-shimmer h-16 rounded-2xl" />
            ) : (
              <div className="bg-surface border border-border rounded-2xl p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[26px]">{weather.summaryEmoji}</span>
                    <p className={`font-display font-bold text-[15px] ${suitColor}`}>
                      {{ great: 'Ottima', good: 'Buona', poor: 'Sconsigliata', unsafe: '⛔ Pericolosa' }[weather.suitability]}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-[13px] text-ink">{weather.maxTempC}° / {weather.minTempC}°</p>
                    <p className="text-[11px] text-ink-3">{weather.precipMm}mm · {weather.maxWindKph}km/h</p>
                  </div>
                </div>
                {weather.blockers.map((b, i) => (
                  <p key={i} className="text-[11.5px] text-amber-600 mt-1.5">⚠️ {b}</p>
                ))}
                {weather.source === 'seasonal' && (
                  <p className="text-[10px] text-ink-3 mt-1">
                    📊 Media storica di agosto · meteo preciso da ~15 giorni prima
                  </p>
                )}
                {weather.source === 'mock' && <p className="text-[10px] text-ink-3 mt-1">Forecast non disponibile — stima generica</p>}
              </div>
            )}
          </div>

          {/* Servizi aperti */}
          {amenities.length > 0 && (
            <div className="mb-4">
              <p className="text-[11px] font-semibold text-ink-3 uppercase tracking-wider mb-2">Servizi al trailhead</p>
              <div className="space-y-1.5">
                {amenities.slice(0, 4).map(a => (
                  <div key={a.id} className="flex items-center gap-2 bg-surface border border-border rounded-xl px-3 py-2">
                    <span className="text-[11px] font-semibold text-ink flex-1 truncate">{a.name}</span>
                    <span className="text-[10px] text-ink-3">{a.distanceM}m</span>
                    {a.openNow === true && <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full">Aperto</span>}
                    {a.openNow === false && <span className="text-[10px] font-semibold text-red-500 bg-red-50 px-1.5 py-0.5 rounded-full">Chiuso</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Permesso + urgenza */}
          {trail.permit.required && (
            <div className="mb-5">
              <p className="text-[11px] font-semibold text-ink-3 uppercase tracking-wider mb-2">Permesso SIMplifica</p>
              <div className={`p-3 rounded-2xl border text-[13px] mb-2 ${urgColor}`}>
                {urgency.message}
              </div>
              {slots && (
                <p className="text-[12px] text-ink-3 mb-2">{slots.available}/{slots.total} posti stimati disponibili</p>
              )}
              <a href={trail.permit.portalUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 h-10 rounded-full bg-funchal text-white font-semibold text-[13px]">
                <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                Prenota su SIMplifica · €{trail.permit.priceEur}
              </a>
            </div>
          )}

          {/* CTA: aggiungi/rimuovi dal piano */}
          <button
            onClick={onTogglePick}
            className={`w-full h-14 rounded-full font-display font-semibold text-[16px] flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-card ${
              isPicked
                ? 'bg-surface border-2 border-dark text-dark'
                : 'bg-dark text-white'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">{isPicked ? 'remove_circle' : 'add_circle'}</span>
            {isPicked ? 'Rimuovi dal piano' : 'Aggiungi al piano'}
          </button>
          {isPicked && (
            <p className="text-center text-[11.5px] text-ink-3 mt-2">
              L'AI includerà questo trek nel piano di gruppo
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Trail card (list) ─────────────────────────────────────────────────────
function TrailCard({
  trail, hikeDate, score, isPicked, onClick,
}: {
  trail: Trail; hikeDate: string; score: number;
  isPicked: boolean; onClick: () => void;
}) {
  const [status, setStatus]   = useState<TrailStatus | null>(null);
  const [weather, setWeather] = useState<DayForecast | null>(null);
  const urgency = calcUrgency(trail, hikeDate);

  useEffect(() => {
    fetchTrailStatus(trail).then(setStatus);
    fetchSummitForecast(trail, hikeDate).then(setWeather);
  }, [trail.id, hikeDate]);

  const suitDot = { great: 'bg-emerald-500', good: 'bg-funchal', poor: 'bg-amber-500', unsafe: 'bg-red-500' }[weather?.suitability ?? 'good'];

  return (
    <div
      onClick={onClick}
      className={`relative bg-surface rounded-3xl border overflow-hidden shadow-soft cursor-pointer active:scale-[0.99] transition-transform ${
        isPicked ? 'border-dark ring-1 ring-dark' : 'border-border'
      }`}
    >
      <div className="relative h-36">
        <img src={trail.photo} alt={trail.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        {isPicked && (
          <div className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-dark flex items-center justify-center">
            <span className="material-symbols-outlined text-[16px] text-white">check</span>
          </div>
        )}
        <div className="absolute bottom-2.5 left-3 right-3">
          <p className="text-white/70 text-[10px] font-semibold uppercase tracking-wider">{trail.code}</p>
          <h3 className="text-white font-display font-bold text-[16px] leading-tight">{trail.name}</h3>
        </div>
        <div className="absolute top-2.5 left-2.5">
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${DIFF_COLOR[trail.difficulty]}`}>
            {DIFF_LABEL[trail.difficulty]}
          </span>
        </div>
      </div>

      <div className="px-3 pt-2.5 pb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3 text-[11px] text-ink-3">
            <span className="flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[13px]">straighten</span>{trail.distanceKm}km
            </span>
            <span className="flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[13px]">schedule</span>{trail.durationH}h
            </span>
            <span className="flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[13px]">trending_up</span>+{trail.elevationGainM}m
            </span>
          </div>
          <ScorePie score={score} />
        </div>

        {/* Badges row */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Status badge */}
          {!status ? (
            <div className="ai-shimmer h-5 w-16 rounded-full" />
          ) : (
            <span className={`inline-flex items-center gap-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
              status.status === 'open' ? 'bg-emerald-100 text-emerald-700' :
              status.status === 'closed' ? 'bg-red-100 text-red-600' :
              'bg-amber-100 text-amber-700'
            }`}>
              <span className="material-symbols-outlined text-[11px]">
                {status.status === 'open' ? 'check_circle' : status.status === 'closed' ? 'cancel' : 'help'}
              </span>
              {status.status === 'open' ? 'Aperto' : status.status === 'closed' ? 'Chiuso' : 'Incerto'}
            </span>
          )}

          {/* Weather badge */}
          {weather && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-ink-2">
              <span className={`w-1.5 h-1.5 rounded-full ${suitDot}`} />
              {weather.summaryEmoji} {weather.maxTempC}°C
            </span>
          )}

          {/* Permit badge */}
          {trail.permit.required && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-funchal/10 text-funchal">
              <span className="material-symbols-outlined text-[11px]">confirmation_number</span>
              €{trail.permit.priceEur}
            </span>
          )}

          {/* Urgency */}
          {urgency.urgencyLevel !== 'ok' && (
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
              urgency.urgencyLevel === 'urgent' || urgency.urgencyLevel === 'too-late'
                ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'
            }`}>
              {urgency.urgencyLevel === 'too-late' ? '⛔ Permesso scaduto' : `⚡ Prenota entro ${urgency.bookByDate}`}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main screen ────────────────────────────────────────────────────────────
export default function Hiking() {
  getMe(); // triggers redirect if not logged in via store side-effects
  const [profiles, setProfiles] = useState<(TravelerProfile | null)[]>([]);
  const [hikeDate, setHikeDate] = useState(TRIP_START);
  const [filter, setFilter] = useState<Trail['difficulty'] | 'all'>('all');
  const [detail, setDetail] = useState<Trail | null>(null);
  const [picks, setPicks] = useState<Set<string>>(loadPicks);

  useEffect(() => {
    store.getTripState(INVITE_CODE).then(state => {
      setProfiles(state.travelers.map(t => t.profile));
    });
  }, []);

  function togglePick(id: string) {
    setPicks(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      savePicks(next);
      return next;
    });
  }

  const sorted = [...TRAILS]
    .filter(t => filter === 'all' || t.difficulty === filter)
    .map(t => ({ trail: t, score: groupScore(t, profiles) }))
    .sort((a, b) => {
      if (picks.has(a.trail.id) !== picks.has(b.trail.id)) return picks.has(a.trail.id) ? -1 : 1;
      return b.score - a.score;
    });

  const pickedCount = picks.size;

  return (
    <Page>
      <div className="px-screen-edge">
        {/* Header */}
        <div className="pt-1 mb-4">
          <h2 className="font-display font-bold text-[26px] leading-tight text-ink">Trekking</h2>
          <p className="text-[13px] text-ink-2 mt-0.5">
            Status, meteo vetta e permessi in tempo reale · ordinati per il vostro gruppo
          </p>
        </div>

        {/* Data picker + picks counter */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex flex-col gap-0.5 flex-1">
            <label className="text-[10px] font-semibold text-ink-3 uppercase tracking-wider">Data escursione</label>
            <input
              type="date"
              value={hikeDate}
              min={TRIP_START}
              max={TRIP_END}
              onChange={e => setHikeDate(e.target.value)}
              className="h-10 px-3 rounded-2xl border border-border bg-surface text-[13px] text-ink focus:outline-none focus:border-dark"
            />
          </div>
          {pickedCount > 0 && (
            <div className="flex flex-col items-center gap-0.5">
              <div className="w-10 h-10 rounded-full bg-dark flex items-center justify-center shadow-card">
                <span className="font-display font-bold text-[15px] text-white">{pickedCount}</span>
              </div>
              <span className="text-[9px] font-semibold text-ink-3 uppercase tracking-wider">nel piano</span>
            </div>
          )}
        </div>

        {/* Difficulty filter */}
        <div className="flex gap-2 overflow-x-auto hide-scrollbar -mx-screen-edge px-screen-edge pb-3">
          {(['all', 'easy', 'moderate', 'hard', 'expert'] as const).map(d => (
            <button key={d} onClick={() => setFilter(d)}
              className={`shrink-0 h-8 px-3 rounded-full text-[12px] font-semibold transition-all ${
                filter === d ? 'bg-dark text-white' : 'bg-surface border border-border text-ink-2'
              }`}>
              {d === 'all' ? 'Tutti' : DIFF_LABEL[d]}
            </button>
          ))}
        </div>

        {/* Group score legend */}
        {profiles.filter(Boolean).length > 0 && (
          <div className="flex items-center gap-2 mb-4 bg-surface border border-border rounded-2xl px-3 py-2">
            <div className="flex -space-x-1">
              {(['#22c55e', '#f59e0b', '#ef4444'] as const).map(c => (
                <div key={c} className="w-4 h-4 rounded-full border border-white" style={{ background: c }} />
              ))}
            </div>
            <p className="text-[11.5px] text-ink-2">
              Score verde = adatto al gruppo · calcolato su fitness + interessi
            </p>
          </div>
        )}

        {/* Trail list */}
        <div className="space-y-3 pb-4">
          {sorted.map(({ trail, score }) => (
            <TrailCard
              key={trail.id}
              trail={trail}
              hikeDate={hikeDate}
              score={score}
              isPicked={picks.has(trail.id)}
              onClick={() => setDetail(trail)}
            />
          ))}
        </div>

        {/* Sticky bottom banner se ci sono picks */}
        {pickedCount > 0 && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[390px] bg-dark text-white rounded-full px-4 py-3 flex items-center justify-between shadow-nav z-30">
            <p className="font-semibold text-[13px]">
              {pickedCount} trek selezionat{pickedCount > 1 ? 'i' : 'o'}
            </p>
            <p className="text-[12px] text-white/70">L'AI li include nel piano ✓</p>
          </div>
        )}
      </div>

      {detail && (
        <TrailDetail
          trail={detail}
          hikeDate={hikeDate}
          onClose={() => setDetail(null)}
          isPicked={picks.has(detail.id)}
          onTogglePick={() => { togglePick(detail.id); setDetail(null); }}
        />
      )}
    </Page>
  );
}
