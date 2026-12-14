import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { store, getMe } from '../data/store';
import { INTEREST_TOPICS } from '../data/catalog';
import type { Fitness, Pace, TravelerProfile, VibeTag } from '../types';
import { Page, PrimaryButton } from '../ui/AppShell';

const RATING_LABELS = ['', 'Per niente', 'Poco', 'Nella media', 'Mi piace', 'Imperdibile'];

const PACES: { value: Pace; label: string }[] = [
  { value: 'chill', label: 'Relax' },
  { value: 'medio', label: 'Bilanciato' },
  { value: 'pieno', label: 'Tutto pieno' },
];
const FITNESS: { value: Fitness; label: string }[] = [
  { value: 'basso', label: 'Passeggiate' },
  { value: 'medio', label: 'Levadas' },
  { value: 'alto', label: 'Trekking duri' },
];
const BUDGETS = ['€', '€€', '€€€'] as const;
const FOODS = [
  { v: 'Pesce', i: '🐟' },
  { v: 'Veg', i: '🥗' },
  { v: 'Tutto', i: '🍽️' },
  { v: 'Allergie', i: '⚠️' },
];

function Slider<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const idx = options.findIndex((o) => o.value === value);
  const pct = (idx / (options.length - 1)) * 100;
  return (
    <div className="flex flex-col gap-2.5">
      <label className="font-display font-semibold text-[15px] text-ink">{label}</label>
      <div className="bg-surface border border-border shadow-soft p-4 rounded-3xl">
        <div
          className="relative h-10 flex items-center cursor-pointer touch-none"
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const move = (clientX: number) => {
              const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
              onChange(options[Math.round(ratio * (options.length - 1))].value);
            };
            move(e.clientX);
            const onMove = (ev: PointerEvent) => move(ev.clientX);
            const onUp = () => {
              window.removeEventListener('pointermove', onMove);
              window.removeEventListener('pointerup', onUp);
            };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
          }}
        >
          <div className="absolute w-full h-1.5 bg-border rounded-full" />
          <div className="absolute h-1.5 bg-funchal rounded-full" style={{ width: `${pct}%` }} />
          <div
            className="absolute w-7 h-7 bg-white rounded-full shadow-card border-2 border-funchal -translate-x-1/2 flex items-center justify-center"
            style={{ left: `${pct}%` }}
          >
            <span className="w-2 h-2 rounded-full bg-funchal" />
          </div>
        </div>
        <div className="flex justify-between mt-2">
          {options.map((o) => (
            <span key={o.value} className={`text-[12px] ${o.value === value ? 'text-ink font-semibold' : 'text-ink-3'}`}>
              {o.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Riga interesse: emoji + label + 5 segmenti tappabili (1-5). */
function InterestMeter({
  topic,
  value,
  onChange,
}: {
  topic: { tag: VibeTag; label: string; emoji: string; hint: string };
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="bg-surface border border-border shadow-soft rounded-3xl p-4 flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="text-[24px] leading-none">{topic.emoji}</span>
        <div className="min-w-0 flex-1">
          <p className="font-display font-semibold text-[15px] text-ink leading-tight">{topic.label}</p>
          <p className="text-[11.5px] text-ink-3 truncate">{topic.hint}</p>
        </div>
        <span className={`text-[11px] font-semibold tabular-nums ${value ? 'text-funchal' : 'text-ink-3'}`}>
          {value ? RATING_LABELS[value] : '—'}
        </span>
      </div>
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(value === n ? 0 : n)}
            aria-label={`${topic.label}: ${n} su 5`}
            className={`flex-1 h-2.5 rounded-full transition-all ${
              value >= n ? 'bg-funchal' : 'bg-border active:bg-ink-3/40'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export default function Profile() {
  const navigate = useNavigate();
  const [me] = useState(getMe);
  const [step, setStep] = useState(0);
  const [pace, setPace] = useState<Pace>('medio');
  const [fitness, setFitness] = useState<Fitness>('medio');
  const [budget, setBudget] = useState<'€' | '€€' | '€€€'>('€€');
  const [interests, setInterests] = useState<Partial<Record<VibeTag, number>>>({});
  const [food, setFood] = useState<string[]>(['Tutto']);
  const [mustDo, setMustDo] = useState('');
  const [noGo, setNoGo] = useState('');
  const [busy, setBusy] = useState(false);

  if (!me) {
    navigate('/', { replace: true });
    return null;
  }

  async function save() {
    if (busy) return;
    setBusy(true);
    const profile: TravelerProfile = { pace, budget, fitness, interests, mustDoText: mustDo.trim(), noGoText: noGo.trim(), food };
    await store.saveProfile(me!.id, profile);
    navigate('/swipe');
  }

  return (
    <Page chrome={false}>
      <div className="min-h-dvh flex flex-col px-screen-edge bg-bg">
        <header className="pt-8 pb-6">
          <div className="flex items-center justify-between mb-5">
            <button
              onClick={() => (step === 0 ? navigate('/') : setStep((s) => s - 1))}
              className="w-10 h-10 rounded-full bg-surface shadow-soft flex items-center justify-center active:scale-95 transition-transform"
              aria-label="Indietro"
            >
              <span className="material-symbols-outlined text-[20px] text-ink">arrow_back</span>
            </button>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className={`rounded-full transition-all ${i === step ? 'w-6 h-2 bg-dark' : 'w-2 h-2 bg-border'}`}
                />
              ))}
            </div>
            <div className="w-10" />
          </div>
          <h1 className="font-display font-bold text-[28px] text-ink mb-1">
            {step === 0 ? `Ciao, ${me.name}.` : step === 1 ? 'Cosa ti accende?' : 'Ultimi dettagli.'}
          </h1>
          <p className="text-[15px] text-ink-2">
            {step === 0
              ? 'Dimmi un po\' di te. Poi swipiamo.'
              : step === 1
                ? 'Dai un voto a ogni tema: guida il mazzo e il piano del gruppo.'
                : 'Gusto e paletti. Poi si parte.'}
          </p>
        </header>

        <main className="flex-1 flex flex-col gap-5">
          {step === 0 ? (
            <>
              <Slider label="Com'è il tuo ritmo di vacanza?" options={PACES} value={pace} onChange={setPace} />
              <Slider label="Come te la cavi con trekking e camminate?" options={FITNESS} value={fitness} onChange={setFitness} />
              <div className="flex flex-col gap-2.5">
                <label className="font-display font-semibold text-[15px] text-ink">Budget a testa per attività?</label>
                <div className="flex gap-2.5">
                  {BUDGETS.map((b) => (
                    <button
                      key={b}
                      onClick={() => setBudget(b)}
                      className={`flex-1 h-14 rounded-2xl text-[16px] font-semibold transition-all ${
                        budget === b ? 'bg-dark text-white shadow-card' : 'bg-surface border border-border text-ink-2'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : step === 1 ? (
            <div className="flex flex-col gap-2.5">
              {INTEREST_TOPICS.map((t) => (
                <InterestMeter
                  key={t.tag}
                  topic={t}
                  value={interests[t.tag] ?? 0}
                  onChange={(v) =>
                    setInterests((cur) => {
                      const next = { ...cur };
                      if (v === 0) delete next[t.tag];
                      else next[t.tag] = v;
                      return next;
                    })
                  }
                />
              ))}
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-2.5">
                <label className="font-display font-semibold text-[15px] text-ink">Preferenze alimentari</label>
                <div className="flex flex-wrap gap-2.5">
                  {FOODS.map((f) => (
                    <button
                      key={f.v}
                      onClick={() => setFood((cur) => (cur.includes(f.v) ? cur.filter((x) => x !== f.v) : [...cur, f.v]))}
                      className={`px-4 h-12 rounded-full text-[14px] font-semibold flex items-center gap-1.5 transition-all ${
                        food.includes(f.v) ? 'bg-dark text-white shadow-soft' : 'bg-surface border border-border text-ink-2'
                      }`}
                    >
                      <span>{f.i}</span> {f.v}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2.5">
                <label className="font-display font-semibold text-[15px] text-ink">Cosa vuoi assolutamente fare?</label>
                <textarea
                  value={mustDo}
                  onChange={(e) => setMustDo(e.target.value)}
                  rows={3}
                  placeholder="es. Voglio vedere il Pico do Arieiro all'alba"
                  className="w-full bg-surface border border-border shadow-soft rounded-2xl px-4 py-3 text-[14px] text-ink placeholder:text-ink-3 focus:outline-none focus:border-dark resize-none"
                />
                <p className="text-[12px] text-ink-3">Nel mazzo puoi anche fare super-like ⭐ — vale come must-do.</p>
              </div>
              <div className="flex flex-col gap-2.5">
                <label className="font-display font-semibold text-[15px] text-ink">Cosa assolutamente no?</label>
                <textarea
                  value={noGo}
                  onChange={(e) => setNoGo(e.target.value)}
                  rows={2}
                  placeholder="es. Vertigini, mal di mare, niente club"
                  className="w-full bg-surface border border-border shadow-soft rounded-2xl px-4 py-3 text-[14px] text-ink placeholder:text-ink-3 focus:outline-none focus:border-dark resize-none"
                />
              </div>
            </>
          )}
        </main>

        <footer className="pb-8 pt-6">
          <PrimaryButton onClick={() => (step < 2 ? setStep((s) => s + 1) : save())} disabled={busy}>
            {step < 2 ? 'Avanti' : 'Inizia a swipare'}
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </PrimaryButton>
        </footer>
      </div>
    </Page>
  );
}
