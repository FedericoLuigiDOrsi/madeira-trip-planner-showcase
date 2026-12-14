import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { store } from '../data/store';
import type { TripState } from '../data/store';
import type { PlanDay } from '../types';
import { ZONE_COLOR, ZONE_EMOJI } from '../ui/zone';

// ── helpers ───────────────────────────────────────────────────────────────────

function fmtRange(start: string, end: string): string {
  const s = new Date(start + 'T12:00:00Z');
  const e = new Date(end + 'T12:00:00Z');
  const d: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };
  return `${s.toLocaleDateString('it-IT', d)} – ${e.toLocaleDateString('it-IT', { ...d, year: 'numeric' })}`;
}

function weekday(iso: string): string {
  return new Date(iso + 'T12:00:00Z').toLocaleDateString('it-IT', { weekday: 'long' });
}

// ── sub-components ────────────────────────────────────────────────────────────

function Spinner() {
  return (
    <div className="bg-[#0a0a0a] min-h-dvh flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-2 border-white/20 border-t-white animate-spin" />
    </div>
  );
}

function Empty() {
  return (
    <div className="bg-[#0a0a0a] min-h-dvh flex flex-col items-center justify-center gap-4 text-white px-8 text-center">
      <span className="text-7xl">🌋</span>
      <h1 className="font-display font-bold text-[24px]">Piano non ancora pronto</h1>
      <p className="text-white/40 text-[14px]">Il gruppo sta ancora votando le attività.</p>
      <Link
        to="/"
        className="mt-4 px-6 py-3 bg-white text-black rounded-full font-semibold text-[14px] active:scale-95 transition-transform"
      >
        Partecipa al viaggio
      </Link>
    </div>
  );
}

function DayCard({
  day,
  index,
  narrative,
}: {
  day: PlanDay;
  index: number;
  narrative?: string;
}) {
  const color = ZONE_COLOR[day.zone];
  const emoji = ZONE_EMOJI[day.zone];
  const photos = day.blocks.map((b) => b.item).filter((i) => i.photo).slice(0, 3);

  return (
    <div>
      {/* Zone header */}
      <div
        className="flex items-center gap-3 px-5 py-4"
        style={{ backgroundColor: `${color}18` }}
      >
        <span className="text-[22px]">{emoji}</span>
        <div className="flex-1 min-w-0">
          <div className="text-white/40 text-[10px] uppercase tracking-widest font-semibold">
            Giorno {index + 1} · {weekday(day.date)}
          </div>
          <div className="font-display font-bold text-[18px] text-white leading-tight">{day.zone}</div>
        </div>
        <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: color }} />
      </div>

      {/* Photo strip */}
      {photos.length > 0 && (
        <div className="flex h-[112px] gap-px">
          {photos.map((item, i) => (
            <div key={item.id} className={`overflow-hidden ${i === 0 ? 'flex-[2]' : 'flex-1'}`}>
              <img src={item.photo} alt={item.title} className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      )}

      {/* AI narrative */}
      {narrative && (
        <div className="px-5 pt-3.5 pb-1">
          <p className="text-[13px] text-white/50 leading-relaxed italic">{narrative}</p>
        </div>
      )}

      {/* Activity list */}
      <div className="px-5 py-3.5 space-y-2">
        {day.blocks.map((block, i) => (
          <div key={i} className="flex items-center gap-2.5">
            <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
            <span className="text-white/75 text-[13.5px] flex-1 leading-snug">{block.item.title}</span>
            {block.provenance.mustDoBy && (
              <span className="shrink-0 text-[9px] px-1.5 py-0.5 rounded-full bg-white/8 text-white/50 font-medium">
                ⭐ {block.provenance.mustDoBy}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── main ──────────────────────────────────────────────────────────────────────

export default function Share() {
  const { inviteCode } = useParams<{ inviteCode: string }>();
  const [state, setState] = useState<TripState | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    store
      .getTripState(inviteCode ?? 'demo')
      .then(setState)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [inviteCode]);

  if (loading) return <Spinner />;
  if (!state?.plan) return <Empty />;

  const { trip, travelers, plan } = state;
  const allPois = plan.days.flatMap((d) => d.blocks).filter((b) => b.item.kind === 'poi');
  const zones = [...new Set(plan.days.filter((d) => d.blocks.length > 0).map((d) => d.zone))];
  const heroPhotos = allPois.slice(0, 4).map((b) => b.item);
  const activeDays = plan.days.filter((d) => d.blocks.length > 0);

  function copyLink() {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }

  return (
    <div className="bg-[#0a0a0a] min-h-dvh text-white max-w-[430px] mx-auto">
      {/* ─── Hero ──────────────────────────────────────────────────────────── */}
      <div className="relative h-[58vh] overflow-hidden">
        {heroPhotos.length > 0 ? (
          <div className="absolute inset-0 grid grid-cols-2 gap-px">
            {heroPhotos.map((item, i) => (
              <div key={i} className="overflow-hidden">
                <img src={item.photo} alt="" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#2ec8cc] to-[#6eb5a8]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/50 to-[#0a0a0a]/10" />

        {/* Share button */}
        <button
          onClick={copyLink}
          className="absolute top-5 right-5 flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-3 py-2 rounded-full text-[12px] font-semibold border border-white/10 active:scale-95 transition-transform"
        >
          <span className="material-symbols-outlined text-[14px]">
            {copied ? 'check' : 'share'}
          </span>
          {copied ? 'Copiato!' : 'Condividi'}
        </button>

        {/* Trip info */}
        <div className="absolute bottom-0 inset-x-0 px-5 pb-7">
          <div className="text-white/40 text-[11px] uppercase tracking-widest font-semibold mb-2">
            Piano di viaggio
          </div>
          <h1 className="font-display font-black text-[44px] leading-[0.95] tracking-tight mb-2.5">
            {trip.name}
          </h1>
          <p className="text-white/55 text-[14px]">{fmtRange(trip.startDate, trip.endDate)}</p>
        </div>
      </div>

      {/* ─── Stats ─────────────────────────────────────────────────────────── */}
      <div className="px-5 pt-6 pb-4 grid grid-cols-3 gap-3">
        {[
          { value: activeDays.length, label: 'giorni' },
          { value: zones.length, label: 'zone' },
          { value: allPois.length, label: 'attività' },
        ].map(({ value, label }) => (
          <div key={label} className="bg-white/[0.06] rounded-2xl py-4 text-center">
            <div className="font-display font-black text-[38px] leading-none mb-1">{value}</div>
            <div className="text-white/35 text-[10px] uppercase tracking-widest">{label}</div>
          </div>
        ))}
      </div>

      {/* ─── Travelers ─────────────────────────────────────────────────────── */}
      {travelers.length > 0 && (
        <div className="px-5 pb-5">
          <div className="bg-white/[0.06] rounded-2xl px-4 py-3 flex items-center gap-3">
            <div className="flex -space-x-2 shrink-0">
              {travelers.slice(0, 5).map((t, i) => (
                <div
                  key={i}
                  className="w-8 h-8 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-[11px] font-bold"
                >
                  {t.name.slice(0, 1).toUpperCase()}
                </div>
              ))}
            </div>
            <span className="text-white/50 text-[12.5px] truncate">
              {travelers.map((t) => t.name).join(' · ')}
            </span>
          </div>
        </div>
      )}

      {/* ─── AI group profile ──────────────────────────────────────────────── */}
      {plan.ai?.groupProfile && (
        <div className="px-5 pb-5">
          <div className="bg-white/[0.06] rounded-2xl px-4 py-4 flex gap-3 items-start">
            <span className="text-[20px] shrink-0 mt-0.5">✨</span>
            <p className="text-white/60 text-[13.5px] leading-relaxed italic">{plan.ai.groupProfile}</p>
          </div>
        </div>
      )}

      {/* ─── Section label ─────────────────────────────────────────────────── */}
      <div className="px-5 pb-3">
        <span className="text-white/25 text-[10px] uppercase tracking-widest font-semibold">
          Il programma
        </span>
      </div>

      {/* ─── Day cards ─────────────────────────────────────────────────────── */}
      <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
        {activeDays.map((day, i) => (
          <DayCard
            key={day.dayIndex}
            day={day}
            index={i}
            narrative={plan.ai?.dayNarratives?.[i]}
          />
        ))}
      </div>

      {/* ─── AI tips ───────────────────────────────────────────────────────── */}
      {plan.ai?.tips && plan.ai.tips.length > 0 && (
        <div className="px-5 py-6">
          <div className="text-white/25 text-[10px] uppercase tracking-widest font-semibold mb-3">
            Consigli del viaggio
          </div>
          <div className="space-y-2">
            {plan.ai.tips.map((tip, i) => (
              <div key={i} className="bg-white/[0.06] rounded-2xl px-4 py-3.5 flex gap-3">
                <span className="text-white/20 text-[11px] font-mono shrink-0 mt-0.5">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <p className="text-white/65 text-[13px] leading-relaxed">{tip}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Bonus ─────────────────────────────────────────────────────────── */}
      {plan.bonus.length > 0 && (
        <div className="px-5 py-4">
          <div className="text-white/25 text-[10px] uppercase tracking-widest font-semibold mb-3">
            Bonus — se avanza tempo
          </div>
          <div className="flex flex-wrap gap-2">
            {plan.bonus.map((item) => (
              <span
                key={item.id}
                className="bg-white/[0.06] px-3 py-1.5 rounded-full text-[12px] text-white/50"
              >
                {item.emoji ? `${item.emoji} ` : ''}
                {item.title}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ─── Footer CTA ────────────────────────────────────────────────────── */}
      <div className="px-5 pt-4 pb-12 text-center">
        <div className="text-white/15 text-[10px] uppercase tracking-widest mb-6">
          🌋 Madeira Trip Planner
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-white text-black font-display font-bold text-[15px] px-8 py-4 rounded-full active:scale-95 transition-transform"
        >
          Pianifica il tuo viaggio
        </Link>
      </div>
    </div>
  );
}
