import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { store, getMe, type TripState } from '../data/store';
import { generatePlan } from '../engine/generatePlan';
import { Page, PrimaryButton } from '../ui/AppShell';

export default function Lobby() {
  const navigate = useNavigate();
  const [me] = useState(getMe);
  const [state, setState] = useState<TripState | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(() => {
    store.getTripState('demo').then(setState);
  }, []);

  useEffect(() => {
    if (!me) {
      navigate('/', { replace: true });
      return;
    }
    refresh();
    const id = setInterval(refresh, 4000);
    return () => clearInterval(id);
  }, [me, navigate, refresh]);

  if (!me) return null;
  if (!state) {
    return (
      <Page>
        <p className="text-center text-ink-2 pt-xl">Carico…</p>
      </Page>
    );
  }

  const { travelers } = state;
  const doneCount = travelers.filter((t) => t.doneVoting).length;
  const allDone = doneCount === travelers.length && travelers.length > 0;
  const hasPlan = Boolean(state.plan);

  async function generate() {
    if (busy) return;
    setBusy(true);
    try {
      const [s, catalog] = await Promise.all([store.getTripState('demo'), store.getCatalog()]);
      const numDays =
        Math.round((new Date(s.trip.endDate).getTime() - new Date(s.trip.startDate).getTime()) / 86_400_000) || 7;
      const plan = generatePlan({
        travelers: s.travelers,
        catalog,
        votes: s.votes,
        numDays,
        startDate: s.trip.startDate,
      });
      await store.savePlan('demo', plan);
      navigate('/plan');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page>
      <div className="px-screen-edge">
        <header className="pt-2 mb-6">
          <h1 className="font-display font-bold text-[26px] leading-tight text-ink mb-1">
            {hasPlan ? 'Il piano è pronto 🎉' : 'Il gruppo'}
          </h1>
          <p className="text-[14px] text-ink-2">
            {hasPlan ? 'Vedilo o rigeneralo quando entrano nuovi voti.' : 'Genera il piano quando tutti hanno swipato.'}
          </p>
        </header>

        {/* progress card */}
        <div className="bg-dark rounded-3xl p-5 mb-5 shadow-card">
          <div className="flex justify-between items-end mb-3">
            <div>
              <p className="text-white/60 text-[12px] font-medium uppercase tracking-wider">Hanno finito</p>
              <p className="font-display font-bold text-white text-[28px] leading-none mt-1">
                {doneCount}
                <span className="text-white/40 text-[20px]"> / {travelers.length}</span>
              </p>
            </div>
            <span className="material-symbols-outlined text-white/70 text-[28px]">{allDone ? 'check_circle' : 'hourglass_top'}</span>
          </div>
          <div className="w-full h-2 bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-funchal rounded-full transition-all duration-700"
              style={{ width: travelers.length ? `${(doneCount / travelers.length) * 100}%` : '0%' }}
            />
          </div>
        </div>

        {/* traveler grid */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {travelers.map((t) => (
            <div
              key={t.id}
              className={`bg-surface border border-border rounded-3xl p-4 flex flex-col items-center shadow-soft ${t.doneVoting ? '' : 'opacity-80'}`}
            >
              <div className="relative mb-3">
                <div
                  className={`w-14 h-14 rounded-full flex items-center justify-center font-display font-bold text-[18px] ${
                    t.doneVoting ? 'bg-funchal/15 text-funchal' : 'bg-bg text-ink-3 pulsing-avatar'
                  }`}
                >
                  {t.name.slice(0, 2).toUpperCase()}
                </div>
                {t.doneVoting && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-nord-ovest flex items-center justify-center border-2 border-surface">
                    <span className="material-symbols-outlined filled text-[13px] text-white">check</span>
                  </div>
                )}
              </div>
              <h3 className={`font-display font-semibold text-[15px] mb-0.5 ${t.doneVoting ? 'text-ink' : 'text-ink-2'}`}>
                {t.name}
              </h3>
              <span className={`text-[12px] font-medium ${t.doneVoting ? 'text-nord-ovest' : 'text-ink-3'}`}>
                {t.doneVoting ? 'Votato' : 'In attesa…'}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="px-screen-edge flex flex-col gap-3">
        {hasPlan ? (
          <>
            <PrimaryButton onClick={() => navigate('/plan')}>
              Vedi il piano
              <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </PrimaryButton>
            <button onClick={generate} disabled={busy} className="text-[13px] text-ink-2 font-medium">
              Rigenera con i voti attuali ↻
            </button>
          </>
        ) : (
          <PrimaryButton
            onClick={generate}
            disabled={busy || doneCount === 0}
            sub={allDone ? undefined : 'Puoi generare ora: chi manca entra alla prossima rigenerata.'}
          >
            {busy ? 'Genero…' : allDone ? 'Genera il piano' : `Genera ora (${travelers.length - doneCount} mancano)`}
            {!busy && <span className="material-symbols-outlined text-[20px]">auto_awesome</span>}
          </PrimaryButton>
        )}
      </div>
    </Page>
  );
}
