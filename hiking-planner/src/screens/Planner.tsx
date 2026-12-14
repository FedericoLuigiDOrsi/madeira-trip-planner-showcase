import { useState } from 'react';
import type { AIItinerary, PlannerInput } from '../types';
import { TRAILS } from '../data/trails';
import { assembleAllContexts, getDatesInRange } from '../engine/contextAssembler';

const FITNESS_LABELS: Record<PlannerInput['fitnessLevel'], string> = {
  beginner: 'Principiante', intermediate: 'Intermedio', advanced: 'Avanzato', expert: 'Esperto',
};

export default function Planner() {
  const today = new Date().toISOString().slice(0, 10);
  const in7 = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const [input, setInput] = useState<PlannerInput>({
    startDate: today,
    endDate: in7,
    fitnessLevel: 'intermediate',
    baseLocation: 'Funchal',
    preferredRegions: [],
    maxDailyHours: 6,
  });
  const [step, setStep] = useState<'form' | 'assembling' | 'generating' | 'done' | 'error'>('form');
  const [itinerary, setItinerary] = useState<AIItinerary | null>(null);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState('');

  async function generate() {
    setStep('assembling');
    setProgress('Raccogliendo dati reali per ogni sentiero e giorno…');

    const dates = getDatesInRange(input.startDate, input.endDate);
    const contexts = await assembleAllContexts(TRAILS, dates);

    setStep('generating');
    setProgress('Claude sta costruendo l\'itinerario ottimale…');

    const res = await fetch('/api/generateItinerary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input, trails: TRAILS, contexts }),
    });

    if (!res.ok) {
      setError(await res.text());
      setStep('error');
      return;
    }
    const data = await res.json() as AIItinerary;
    setItinerary(data);
    setStep('done');
  }

  if (step === 'assembling' || step === 'generating') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60dvh] px-screen-edge text-center">
        <div className="w-10 h-10 border-4 border-funchal border-t-transparent rounded-full spin-slow mb-4" />
        <p className="font-display font-bold text-[18px] text-ink mb-1">
          {step === 'assembling' ? 'Raccogliendo dati…' : 'Generando itinerario…'}
        </p>
        <p className="text-[13px] text-ink-2">{progress}</p>
      </div>
    );
  }

  if (step === 'error') {
    return (
      <div className="px-screen-edge py-8 text-center">
        <p className="text-red-500 mb-4">{error}</p>
        <button onClick={() => setStep('form')} className="h-11 px-6 rounded-full bg-dark text-white font-semibold">
          Riprova
        </button>
      </div>
    );
  }

  if (step === 'done' && itinerary) {
    return <ItineraryResult itinerary={itinerary} onReset={() => { setStep('form'); setItinerary(null); }} />;
  }

  return (
    <div className="px-screen-edge py-5">
      <h2 className="font-display font-bold text-[22px] text-ink mb-1">Pianifica il tuo trekking</h2>
      <p className="text-[13px] text-ink-2 mb-5">Date, fitness, e l'AI costruisce un piano fattibile basato su meteo, permessi e status reali.</p>

      <div className="flex flex-col gap-4">
        <div className="flex gap-3">
          <div className="flex-1 flex flex-col gap-1.5">
            <label className="text-[12px] font-semibold text-ink-2">Arrivo</label>
            <input type="date" value={input.startDate} min={today}
              onChange={e => setInput(p => ({ ...p, startDate: e.target.value }))}
              className="h-11 px-3 rounded-2xl border border-border bg-surface text-[14px] text-ink focus:outline-none focus:border-funchal"
            />
          </div>
          <div className="flex-1 flex flex-col gap-1.5">
            <label className="text-[12px] font-semibold text-ink-2">Partenza</label>
            <input type="date" value={input.endDate} min={input.startDate}
              onChange={e => setInput(p => ({ ...p, endDate: e.target.value }))}
              className="h-11 px-3 rounded-2xl border border-border bg-surface text-[14px] text-ink focus:outline-none focus:border-funchal"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] font-semibold text-ink-2">Livello fitness</label>
          <div className="flex gap-2 flex-wrap">
            {(Object.keys(FITNESS_LABELS) as PlannerInput['fitnessLevel'][]).map(f => (
              <button key={f} onClick={() => setInput(p => ({ ...p, fitnessLevel: f }))}
                className={`px-3 h-9 rounded-full text-[13px] font-semibold transition-all ${
                  input.fitnessLevel === f ? 'bg-dark text-white' : 'bg-surface border border-border text-ink-2'
                }`}>
                {FITNESS_LABELS[f]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] font-semibold text-ink-2">Ore max al giorno</label>
          <div className="flex items-center gap-3">
            <input type="range" min={3} max={10} step={0.5} value={input.maxDailyHours}
              onChange={e => setInput(p => ({ ...p, maxDailyHours: Number(e.target.value) }))}
              className="flex-1 accent-funchal"
            />
            <span className="font-display font-bold text-[16px] text-ink w-10 text-right">{input.maxDailyHours}h</span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] font-semibold text-ink-2">Base (punto di partenza)</label>
          <input value={input.baseLocation}
            onChange={e => setInput(p => ({ ...p, baseLocation: e.target.value }))}
            placeholder="Funchal, Calheta, …"
            className="h-11 px-4 rounded-2xl border border-border bg-surface text-[14px] text-ink placeholder:text-ink-3 focus:outline-none focus:border-funchal"
          />
        </div>

        <button onClick={generate}
          className="w-full h-14 rounded-full bg-dark text-white font-display font-semibold text-[16px] flex items-center justify-center gap-2 shadow-card active:scale-[0.98] transition-transform"
        >
          <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
          Genera itinerario AI
        </button>
        <p className="text-[11px] text-ink-3 text-center">Raccoglie meteo vetta, stato sentieri e disponibilità permessi in tempo reale</p>
      </div>
    </div>
  );
}

function ItineraryResult({ itinerary, onReset }: { itinerary: AIItinerary; onReset: () => void }) {
  const urgLevelColor = { ok: 'text-easy', soon: 'text-amber-600', urgent: 'text-red-600', 'too-late': 'text-red-700' };
  return (
    <div className="px-screen-edge py-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-bold text-[20px] text-ink">Il tuo itinerario</h2>
        <button onClick={onReset} className="text-[13px] text-ink-2 flex items-center gap-1">
          <span className="material-symbols-outlined text-[16px]">refresh</span> Ricrea
        </button>
      </div>

      <p className="text-[13px] text-ink-2 italic mb-4 bg-surface border border-border rounded-2xl p-3">{itinerary.groupProfile}</p>

      <div className="space-y-4 mb-6">
        {itinerary.days.map((day, i) => (
          <div key={day.date} className="bg-surface rounded-card shadow-soft border border-border overflow-hidden block-in" style={{ animationDelay: `${i * 50}ms` }}>
            <div className="bg-dark px-4 py-2 flex items-center justify-between">
              <p className="text-white font-display font-semibold text-[13px]">
                {new Date(day.date).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' })}
              </p>
              {day.context?.weather && (
                <span className="text-white/80 text-[12px]">
                  {day.context.weather.summaryEmoji} {day.context.weather.maxTempC}°
                </span>
              )}
            </div>
            <div className="p-3">
              {day.trail ? (
                <div className="flex items-start gap-2 mb-2">
                  <span className="material-symbols-outlined text-[18px] text-funchal mt-0.5">hiking</span>
                  <div>
                    <p className="font-semibold text-[14px] text-ink">{day.trail.code} — {day.trail.name}</p>
                    <p className="text-[11.5px] text-ink-2">{day.trail.distanceKm}km · {day.trail.durationH}h</p>
                  </div>
                </div>
              ) : (
                <p className="text-[13px] font-semibold text-ink-2 mb-2">🛋️ Giorno libero</p>
              )}
              <p className="text-[13px] text-ink-2 leading-relaxed mb-2">{day.narrative}</p>
              {day.context?.urgency && day.context.urgency.urgencyLevel !== 'ok' && (
                <p className={`text-[12px] font-semibold mb-2 ${urgLevelColor[day.context.urgency.urgencyLevel]}`}>
                  {day.context.urgency.message}
                </p>
              )}
              {day.timelineSlots.length > 0 && (
                <div className="border-t border-border pt-2 space-y-1">
                  {day.timelineSlots.map((s, j) => (
                    <div key={j} className="flex gap-2 text-[12px]">
                      <span className="text-ink-3 w-10 shrink-0">{s.time}</span>
                      <span className="text-ink-2">{s.activity}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {itinerary.unverified.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 mb-5">
          <p className="text-[12px] font-semibold text-amber-700 mb-1.5">⚠️ Non verificabile in tempo reale:</p>
          {itinerary.unverified.map((u, i) => (
            <p key={i} className="text-[11.5px] text-amber-600">· {u}</p>
          ))}
        </div>
      )}

      <div className="bg-surface border border-border rounded-2xl p-3">
        <p className="text-[12px] font-semibold text-ink-2 mb-1.5">Consigli generali</p>
        {itinerary.generalTips.map((t, i) => (
          <p key={i} className="text-[12.5px] text-ink-2 mb-1">· {t}</p>
        ))}
      </div>
    </div>
  );
}
