import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { store, setMe, getMe } from '../data/store';
import type { Traveler, Trip } from '../types';
import { PrimaryButton } from '../ui/AppShell';

const HERO =
  'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=1000&q=75';

const MAX_TRAVELERS = 10;

const AVATAR_COLORS = [
  '#13b7bc', '#e8714a', '#2faa6e', '#3f9b8c',
  '#c9853f', '#7c6fd0', '#d4527a', '#4a90d9',
  '#e6a817', '#212529',
];

export default function Join() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [trip, setTrip] = useState<Trip | null>(null);
  const [travelers, setTravelers] = useState<Traveler[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!localStorage.getItem('mtp_onboarding_done')) {
      navigate('/onboarding', { replace: true });
      return;
    }
    const me = getMe();
    store.getTripState('demo')
      .then((s) => {
        setTrip(s.trip);
        setTravelers(s.travelers);
        setLoading(false);
        if (me) {
          const t = s.travelers.find((x) => x.id === me.id);
          if (t) navigate(t.profile ? (t.doneVoting ? '/lobby' : '/swipe') : '/profile');
        }
      })
      .catch(() => setLoading(false));
  }, [navigate]);

  async function join(pickedName: string) {
    if (!pickedName.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const traveler = await store.join('demo', pickedName.trim());
      setMe({ id: traveler.id, name: traveler.name });
      navigate(traveler.profile ? '/swipe' : '/profile');
    } catch (e) {
      setError('Errore di connessione. Riprova tra qualche secondo.');
    } finally {
      setBusy(false);
    }
  }

  const dates = trip
    ? `${new Date(trip.startDate).getDate()}–${new Date(trip.endDate).getDate()} ${new Date(trip.endDate).toLocaleDateString('it-IT', { month: 'long' })}`
    : '';

  const isFull = travelers.length >= MAX_TRAVELERS;
  const nameExists = travelers.some(
    (t) => t.name.toLowerCase() === name.trim().toLowerCase()
  );

  return (
    <div className="max-w-[430px] mx-auto min-h-dvh flex flex-col bg-bg">
      {/* Hero */}
      <header className="relative w-full h-[260px] shrink-0 p-3">
        <div className="relative w-full h-full rounded-3xl overflow-hidden shadow-card">
          <img src={HERO} alt="Madeira" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />
          <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 bg-white/95 rounded-full px-3 py-1.5 text-[12px] font-semibold text-ink shadow-soft">
            🌋 Madeira
          </div>
          <div className="absolute bottom-0 inset-x-0 px-5 pb-5">
            <h1 className="font-display font-bold text-[30px] leading-[1.05] text-white drop-shadow mb-1">
              {trip?.name ?? 'Madeira 2026'}
            </h1>
            <p className="text-[13px] text-white/85 flex items-center gap-2">
              <span className="material-symbols-outlined text-[15px]">calendar_today</span>
              {dates}
              <span className="w-[3px] h-[3px] rounded-full bg-white/50" />
              <span className="material-symbols-outlined text-[15px]">directions_car</span>
              {trip ? `${trip.numCars} auto` : ''}
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 px-screen-edge pt-4 flex flex-col gap-6 overflow-y-auto pb-4">

        {/* Existing travelers — re-login */}
        {!loading && travelers.length > 0 && (
          <section>
            <p className="text-[12px] text-ink-3 font-semibold uppercase tracking-wider mb-3">
              Sei già nel gruppo? Tocca il tuo nome
            </p>
            <div className="grid grid-cols-2 gap-2">
              {travelers.map((t, i) => (
                <button
                  key={t.id}
                  onClick={() => join(t.name)}
                  disabled={busy}
                  className="h-14 rounded-2xl bg-surface border border-border shadow-soft flex items-center gap-3 px-3 active:scale-95 transition-transform disabled:opacity-50"
                >
                  <span
                    className="w-8 h-8 rounded-full text-white text-[12px] font-bold flex items-center justify-center shrink-0"
                    style={{ backgroundColor: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
                  >
                    {t.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="text-[14px] font-semibold text-ink truncate">{t.name}</span>
                  {t.doneVoting && (
                    <span className="material-symbols-outlined text-[14px] text-nord-est ml-auto shrink-0">check_circle</span>
                  )}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Divider */}
        {travelers.length > 0 && (
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-[12px] text-ink-3 font-medium">sei nuovo?</span>
            <div className="flex-1 h-px bg-border" />
          </div>
        )}

        {/* New user input */}
        {isFull ? (
          <div className="bg-surface border border-border rounded-2xl p-4 flex items-center gap-3">
            <span className="material-symbols-outlined text-[22px] text-ink-3">group_off</span>
            <p className="text-[14px] text-ink-2">
              Il gruppo è al completo ({MAX_TRAVELERS}/{MAX_TRAVELERS}). Contatta chi ha creato il viaggio.
            </p>
          </div>
        ) : (
          <section>
            <p className="text-[12px] text-ink-3 font-semibold uppercase tracking-wider mb-3">
              Entra con il tuo nome
            </p>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-ink-3 text-[20px]">person</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !nameExists && join(name)}
                placeholder="Il tuo nome"
                className="w-full bg-surface border border-border rounded-2xl h-14 pl-12 pr-4 text-[16px] text-ink placeholder:text-ink-3 shadow-soft focus:outline-none focus:border-dark transition-colors"
              />
            </div>
            {nameExists && (
              <p className="text-[12px] text-funchal mt-2 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">info</span>
                Questo nome è già nel gruppo — tocca il suo avatar sopra per rientrare.
              </p>
            )}
            <p className="text-[12px] text-ink-3 mt-2">
              {MAX_TRAVELERS - travelers.length} {MAX_TRAVELERS - travelers.length === 1 ? 'posto rimasto' : 'posti rimasti'} su {MAX_TRAVELERS}
            </p>
          </section>
        )}
      </main>

      {error && (
        <div className="px-screen-edge pb-2">
          <p className="text-[13px] text-red-500 flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[15px]">error</span>
            {error}
          </p>
        </div>
      )}

      {!isFull && (
        <footer className="px-screen-edge pb-8 pt-4 shrink-0">
          <PrimaryButton
            onClick={() => join(name)}
            disabled={!name.trim() || busy || nameExists}
            sub="Il tuo nome è visibile solo al tuo gruppo."
          >
            Unisciti al viaggio
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </PrimaryButton>
        </footer>
      )}
    </div>
  );
}
