import { useEffect, useState } from 'react';
import type { Trail, TrailStatus, DayForecast, PermitSlot, Amenity } from '../types';
import { fetchTrailStatus, fetchPermitSlots } from '../engine/status';
import { fetchSummitForecast } from '../engine/weather';
import { fetchAmenities } from '../engine/amenities';
import { calcUrgency } from '../engine/urgency';

const AMENITY_ICON: Record<Amenity['type'], string> = {
  cafe: 'local_cafe', restaurant: 'restaurant', parking: 'local_parking',
  toilet: 'wc', shelter: 'home', shop: 'shopping_bag',
};

function Section({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="mb-5">
      <div className="flex items-center gap-1.5 mb-2">
        <span className="material-symbols-outlined text-[16px] text-funchal">{icon}</span>
        <h3 className="text-[12px] font-semibold text-funchal uppercase tracking-wider">{title}</h3>
      </div>
      {children}
    </div>
  );
}

export function TrailDetail({ trail, hikeDate, onClose }: { trail: Trail; hikeDate: string; onClose: () => void }) {
  const [status, setStatus] = useState<TrailStatus | null>(null);
  const [weather, setWeather] = useState<DayForecast | null>(null);
  const [slots, setSlots] = useState<PermitSlot | null>(null);
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const urgency = calcUrgency(trail, hikeDate);

  useEffect(() => {
    fetchTrailStatus(trail).then(setStatus);
    fetchSummitForecast(trail, hikeDate).then(setWeather);
    fetchPermitSlots(trail, hikeDate).then(setSlots);
    fetchAmenities(trail).then(setAmenities);
  }, [trail.id, hikeDate]);

  const suitColor = {
    great: 'text-easy', good: 'text-funchal', poor: 'text-amber-600', unsafe: 'text-red-500',
  }[weather?.suitability ?? 'good'];

  const urgColor = {
    ok: 'bg-easy/10 border-easy/30 text-easy',
    soon: 'bg-amber-50 border-amber-200 text-amber-700',
    urgent: 'bg-red-50 border-red-200 text-red-700',
    'too-late': 'bg-red-100 border-red-300 text-red-800',
  }[urgency.urgencyLevel];

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center" onClick={onClose}>
      <div
        className="w-full max-w-[430px] bg-surface rounded-t-[28px] max-h-[92dvh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Hero */}
        <div className="relative h-52">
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
          {/* Stats row */}
          <div className="flex gap-2 mb-4">
            {[
              { i: 'straighten', v: `${trail.distanceKm}km` },
              { i: 'schedule', v: `${trail.durationH}h` },
              { i: 'trending_up', v: `+${trail.elevationGainM}m` },
              { i: 'landscape', v: `${trail.summitElevationM}m vetta` },
            ].map(m => (
              <div key={m.i} className="flex-1 bg-bg rounded-2xl py-2.5 flex flex-col items-center gap-0.5">
                <span className="material-symbols-outlined text-[18px] text-ink-2">{m.i}</span>
                <span className="text-[11px] font-semibold text-ink text-center leading-tight">{m.v}</span>
              </div>
            ))}
          </div>

          <p className="text-[13.5px] text-ink-2 leading-relaxed mb-5">{trail.description}</p>

          {/* Feature 1 — Status */}
          <Section title="Stato sentiero" icon="emergency">
            {!status ? (
              <div className="ai-shimmer h-10 rounded-xl" />
            ) : (
              <div className={`flex items-center gap-2 p-3 rounded-xl border text-[13px] ${
                status.status === 'open' ? 'bg-easy/10 border-easy/30 text-easy' :
                status.status === 'closed' ? 'bg-red-50 border-red-200 text-red-700' :
                'bg-amber-50 border-amber-200 text-amber-700'
              }`}>
                <span className="material-symbols-outlined text-[18px]">
                  {status.status === 'open' ? 'check_circle' : status.status === 'closed' ? 'cancel' : 'help'}
                </span>
                <div>
                  <p className="font-semibold">
                    {status.status === 'open' ? 'Sentiero aperto' : status.status === 'closed' ? 'Sentiero chiuso' : 'Stato incerto'}
                  </p>
                  {status.reason && <p className="text-[11.5px] opacity-80">{status.reason}</p>}
                  <p className="text-[10.5px] opacity-60">Fonte: {status.source} · {new Date(status.checkedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</p>
                </div>
              </div>
            )}
          </Section>

          {/* Feature 2 — Summit Weather */}
          <Section title={`Meteo vetta — ${trail.summitElevationM}m`} icon="cloud">
            {!weather ? (
              <div className="space-y-2"><div className="ai-shimmer h-8 rounded-xl" /><div className="ai-shimmer h-6 w-3/4 rounded-xl" /></div>
            ) : (
              <div className="bg-bg rounded-2xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[28px]">{weather.summaryEmoji}</span>
                    <div>
                      <p className={`font-display font-bold text-[16px] ${suitColor}`}>
                        {{ great: 'Ottima', good: 'Buona', poor: 'Sconsigliata', unsafe: '⛔ Pericolosa' }[weather.suitability]}
                      </p>
                      <p className="text-[11px] text-ink-3">Forecast vetta, non costiero</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-[14px] text-ink">{weather.maxTempC}° / {weather.minTempC}°</p>
                    <p className="text-[11px] text-ink-3">{weather.precipMm}mm · {weather.maxWindKph}km/h</p>
                  </div>
                </div>
                {weather.blockers.map((b, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-[12px] text-amber-700 mt-1">
                    <span className="material-symbols-outlined text-[14px] mt-0.5">warning</span> {b}
                  </div>
                ))}
                {weather.source === 'mock' && (
                  <p className="text-[10.5px] text-ink-3 mt-1.5">⚠️ Dati meteo non disponibili — stima</p>
                )}
              </div>
            )}
          </Section>

          {/* Feature 3 — Nearby Amenities */}
          <Section title="Aperture vicine al trailhead" icon="storefront">
            {amenities.length === 0 ? (
              <div className="ai-shimmer h-16 rounded-xl" />
            ) : (
              <div className="space-y-2">
                {amenities.slice(0, 5).map(a => (
                  <div key={a.id} className="flex items-center gap-2.5 bg-bg rounded-xl px-3 py-2">
                    <span className="material-symbols-outlined text-[18px] text-ink-2">{AMENITY_ICON[a.type]}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold text-ink truncate">{a.name}</p>
                      <p className="text-[11px] text-ink-3">{a.distanceM}m {a.openingHours ? `· ${a.openingHours}` : ''}</p>
                    </div>
                    {a.openNow === true && <span className="text-[10px] font-semibold text-easy bg-easy/10 px-2 py-0.5 rounded-full">Aperto</span>}
                    {a.openNow === false && <span className="text-[10px] font-semibold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">Chiuso</span>}
                    {a.openNow === null && <span className="text-[10px] font-semibold text-ink-3 bg-border px-2 py-0.5 rounded-full">N/D</span>}
                  </div>
                ))}
                {amenities.some(a => a.source === 'mock') && (
                  <p className="text-[10.5px] text-ink-3">⚠️ Alcune strutture sono stimate</p>
                )}
              </div>
            )}
          </Section>

          {/* Feature 1+4 — Permit & Urgency */}
          {trail.permit.required && (
            <Section title="Permessi SIMplifica" icon="confirmation_number">
              <div className={`p-3 rounded-xl border text-[13px] mb-2 ${urgColor}`}>
                {urgency.message}
              </div>
              {slots && (
                <div className="flex items-center gap-2 text-[12px] text-ink-2 mb-2">
                  <span className="material-symbols-outlined text-[15px]">groups</span>
                  <span>{slots.available}/{slots.total} posti stimati disponibili</span>
                  {slots.source === 'heuristic' && <span className="text-ink-3">(stima)</span>}
                </div>
              )}
              <a
                href={trail.permit.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full h-11 rounded-full bg-funchal text-white font-semibold text-[14px] active:opacity-80 transition-opacity"
              >
                <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                Prenota su SIMplifica
              </a>
            </Section>
          )}

          {/* AllTrails link */}
          {trail.allTrailsUrl && (
            <a
              href={trail.allTrailsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full h-11 rounded-full border border-border text-ink font-semibold text-[14px] active:bg-bg transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">hiking</span>
              Apri su AllTrails
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
