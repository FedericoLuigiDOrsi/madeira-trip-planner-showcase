import { useEffect, useState } from 'react';
import type { Trail, TrailStatus, DayForecast, BookingUrgency } from '../types';
import { fetchTrailStatus } from '../engine/status';
import { fetchSummitForecast } from '../engine/weather';
import { calcUrgency } from '../engine/urgency';

const DIFF_COLOR: Record<Trail['difficulty'], string> = {
  easy: 'bg-easy/15 text-easy',
  moderate: 'bg-amber-100 text-amber-700',
  hard: 'bg-hard/15 text-hard',
  expert: 'bg-red-100 text-red-600',
};
const DIFF_LABEL: Record<Trail['difficulty'], string> = {
  easy: 'Facile', moderate: 'Medio', hard: 'Difficile', expert: 'Esperto',
};

function StatusBadge({ status }: { status: TrailStatus | null }) {
  if (!status) return <div className="ai-shimmer h-5 w-20 rounded-full" />;
  const { status: s, source } = status;
  const cfg = {
    open: { color: 'bg-easy/15 text-easy', icon: 'check_circle', label: 'Aperto' },
    closed: { color: 'bg-red-100 text-red-600', icon: 'cancel', label: 'Chiuso' },
    unknown: { color: 'bg-amber-100 text-amber-700', icon: 'help', label: 'Incerto' },
  }[s];
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${cfg.color}`}>
      <span className="material-symbols-outlined text-[13px]">{cfg.icon}</span>
      {cfg.label}
      {source === 'heuristic' && <span className="opacity-60">~</span>}
    </span>
  );
}

function WeatherBadge({ weather }: { weather: DayForecast | null }) {
  if (!weather) return <div className="ai-shimmer h-5 w-24 rounded-full" />;
  const { summaryEmoji, maxTempC, suitability, source } = weather;
  const suit = { great: 'text-easy', good: 'text-funchal', poor: 'text-amber-600', unsafe: 'text-red-500' }[suitability];
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${suit}`}>
      {summaryEmoji} {maxTempC}°C
      {source === 'mock' && <span className="opacity-50">~</span>}
    </span>
  );
}

function UrgencyBanner({ urgency }: { urgency: BookingUrgency | null }) {
  if (!urgency || urgency.urgencyLevel === 'ok') return null;
  const cfg = {
    urgent: 'bg-red-50 border-red-200 text-red-700',
    'too-late': 'bg-red-100 border-red-300 text-red-800',
    soon: 'bg-amber-50 border-amber-200 text-amber-700',
    ok: '',
  }[urgency.urgencyLevel];
  return (
    <div className={`mt-3 px-3 py-2 rounded-xl border text-[12px] leading-snug ${cfg}`}>
      {urgency.message}
    </div>
  );
}

export function TrailCard({ trail, hikeDate, onClick }: { trail: Trail; hikeDate?: string; onClick: () => void }) {
  const [status, setStatus] = useState<TrailStatus | null>(null);
  const [weather, setWeather] = useState<DayForecast | null>(null);
  const [urgency, setUrgency] = useState<BookingUrgency | null>(null);

  const today = hikeDate ?? new Date().toISOString().slice(0, 10);

  useEffect(() => {
    fetchTrailStatus(trail).then(setStatus);
    fetchSummitForecast(trail, today).then(setWeather);
    setUrgency(calcUrgency(trail, today));
  }, [trail.id, today]);

  return (
    <div
      onClick={onClick}
      className="bg-surface rounded-card shadow-soft border border-border overflow-hidden cursor-pointer active:scale-[0.99] transition-transform"
    >
      <div className="relative h-40">
        <img src={trail.photo} alt={trail.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute bottom-3 left-3 right-3">
          <p className="text-white/70 text-[11px] font-semibold uppercase tracking-wider mb-0.5">{trail.code}</p>
          <h3 className="text-white font-display font-bold text-[17px] leading-tight">{trail.name}</h3>
        </div>
        <div className="absolute top-3 left-3">
          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${DIFF_COLOR[trail.difficulty]}`}>
            {DIFF_LABEL[trail.difficulty]}
          </span>
        </div>
      </div>

      <div className="p-3">
        <div className="flex items-center gap-3 text-[12px] text-ink-2 mb-2">
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">straighten</span> {trail.distanceKm}km
          </span>
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">schedule</span> {trail.durationH}h
          </span>
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">trending_up</span> +{trail.elevationGainM}m
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <StatusBadge status={status} />
          <WeatherBadge weather={weather} />
          {trail.permit.required && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-funchal/10 text-funchal">
              <span className="material-symbols-outlined text-[13px]">confirmation_number</span>
              €{trail.permit.priceEur}
            </span>
          )}
        </div>

        <UrgencyBanner urgency={urgency} />
      </div>
    </div>
  );
}
