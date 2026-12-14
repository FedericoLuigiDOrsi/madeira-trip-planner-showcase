import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { store, getMe } from '../data/store';
import type { CatalogItem, VibeTag, Vote, VoteValue, Zone } from '../types';
import { Page } from '../ui/AppShell';
import { ZONE_COLOR, ZONES } from '../ui/zone';

const SWIPE_THRESHOLD = 100;

/** Full-bleed photo card content, shared by the top draggable card and the ones behind. */
function CardContent({ item, onInfo }: { item: CatalogItem; onInfo?: () => void }) {
  const isVibe = item.kind === 'vibe';
  return (
    <>
      <img src={item.photo} alt={item.title} className="absolute inset-0 w-full h-full object-cover" draggable={false} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10" />

      {/* top chips */}
      <div className="absolute top-4 inset-x-4 flex justify-between items-start">
        {isVibe ? (
          <span className="inline-flex items-center gap-1.5 bg-white/95 rounded-full pl-2 pr-3 py-1 text-[12px] font-semibold text-ink shadow-soft">
            <span className="text-[15px]">{item.emoji}</span> Interesse
          </span>
        ) : (
          <span
            className="text-white font-semibold text-[11px] px-3 py-1 rounded-full uppercase tracking-wider shadow-md"
            style={{ backgroundColor: ZONE_COLOR[item.zone] }}
          >
            {item.zone}
          </span>
        )}
        {onInfo && !isVibe && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onInfo();
            }}
            aria-label="Dettagli"
            className="w-9 h-9 rounded-full bg-white/95 shadow-soft flex items-center justify-center active:scale-90 transition-transform"
          >
            <span className="material-symbols-outlined text-[18px] text-ink">info</span>
          </button>
        )}
      </div>

      {/* bottom content */}
      <div className="absolute inset-x-0 bottom-0 p-5 pb-6">
        {isVibe && <span className="text-white/70 text-[12px] font-medium uppercase tracking-wider">Ti piace?</span>}
        <h3 className="font-display font-bold text-white text-[28px] leading-[1.05] mb-1.5 drop-shadow">{item.title}</h3>
        <p className="text-white/85 text-[13.5px] leading-snug mb-3 max-w-[90%]">{item.description}</p>
        {!isVibe && (
          <div className="flex items-center gap-2 text-white/90 text-[12.5px] font-medium">
            <span className="material-symbols-outlined text-[15px]">schedule</span>
            {item.durationH}h
            <span className="opacity-50">·</span>
            <span>{item.costTier}</span>
            <span className="opacity-50">·</span>
            <span className="capitalize">{item.difficulty}</span>
          </div>
        )}
      </div>
    </>
  );
}

function TopCard({
  item,
  onVote,
  onInfo,
}: {
  item: CatalogItem;
  onVote: (value: VoteValue) => void;
  onInfo: () => void;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-14, 14]);
  const likeOpacity = useTransform(x, [40, SWIPE_THRESHOLD], [0, 1]);
  const skipOpacity = useTransform(x, [-SWIPE_THRESHOLD, -40], [1, 0]);
  const superOpacity = useTransform(y, [-SWIPE_THRESHOLD, -40], [1, 0]);

  function flyOut(value: VoteValue) {
    const targetX = value === 'like' ? 520 : value === 'skip' ? -520 : 0;
    const targetY = value === 'superlike' ? -720 : 0;
    animate(x, targetX, { duration: 0.3, ease: [0.22, 1, 0.36, 1] });
    animate(y, targetY, { duration: 0.3, ease: [0.22, 1, 0.36, 1] }).then(() => onVote(value));
  }

  return (
    <motion.div
      className="absolute w-[330px] h-[460px] bg-surface rounded-swipe overflow-hidden shadow-card z-10 cursor-grab active:cursor-grabbing"
      style={{ x, y, rotate }}
      drag
      dragSnapToOrigin
      dragElastic={0.6}
      whileTap={{ scale: 1.01 }}
      onDragEnd={(_, info) => {
        if (info.offset.x > SWIPE_THRESHOLD) flyOut('like');
        else if (info.offset.x < -SWIPE_THRESHOLD) flyOut('skip');
        else if (info.offset.y < -SWIPE_THRESHOLD) flyOut('superlike');
      }}
    >
      <CardContent item={item} onInfo={onInfo} />
      <motion.div className="absolute inset-0 bg-nord-ovest/30 z-20 pointer-events-none" style={{ opacity: likeOpacity }} />
      <motion.div className="absolute inset-0 bg-black/35 z-20 pointer-events-none" style={{ opacity: skipOpacity }} />
      <motion.div
        className="absolute top-5 right-5 w-16 h-16 bg-white rounded-full z-30 flex items-center justify-center text-[30px] shadow-float pointer-events-none"
        style={{ opacity: likeOpacity }}
      >
        ❤️
      </motion.div>
      <motion.div
        className="absolute top-5 left-5 w-16 h-16 bg-white rounded-full z-30 flex items-center justify-center pointer-events-none shadow-float"
        style={{ opacity: skipOpacity }}
      >
        <span className="material-symbols-outlined text-[30px] text-ink">close</span>
      </motion.div>
      <motion.div
        className="absolute top-5 left-1/2 -translate-x-1/2 w-16 h-16 bg-white rounded-full z-30 flex items-center justify-center text-[28px] shadow-float pointer-events-none"
        style={{ opacity: superOpacity }}
      >
        ⭐
      </motion.div>
    </motion.div>
  );
}

export default function Swipe() {
  const navigate = useNavigate();
  const [me] = useState(getMe);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [interests, setInterests] = useState<Partial<Record<VibeTag, number>>>({});
  const [index, setIndex] = useState(0);
  const pendingVotes = useRef<Vote[]>([]);
  const orderRef = useRef(0);
  const [showAdd, setShowAdd] = useState(false);
  const [detail, setDetail] = useState<CatalogItem | null>(null);

  useEffect(() => {
    if (!me) {
      navigate('/', { replace: true });
      return;
    }
    store.getCatalog().then(setCatalog);
    store
      .getTripState('demo')
      .then((s) => setInterests(s.travelers.find((t) => t.id === me.id)?.profile?.interests ?? {}))
      .catch(() => {});
  }, [me, navigate]);

  // Deck = sole attività reali, ordinate per interesse dichiarato nel profilo (5→1).
  const deck = useMemo(() => {
    const pois = catalog.filter((c) => c.kind === 'poi');
    const relevance = (p: CatalogItem) => Math.max(0, ...p.vibeTags.map((t) => interests[t] ?? 0));
    return [...pois].sort((a, b) => relevance(b) - relevance(a) || a.id.localeCompare(b.id));
  }, [catalog, interests]);
  const current = deck[index];
  const done = catalog.length > 0 && index >= deck.length;

  async function flush() {
    if (!me || pendingVotes.current.length === 0) return;
    const batch = pendingVotes.current;
    pendingVotes.current = [];
    await store.saveVotes(me.id, batch);
  }

  function vote(value: VoteValue) {
    if (!me || !current) return;
    pendingVotes.current.push({ travelerId: me.id, itemId: current.id, value, stage: '2-poi', order: orderRef.current++ });
    if (pendingVotes.current.length >= 5) void flush();
    setIndex((i) => i + 1);
  }

  function undo() {
    if (index === 0) return;
    pendingVotes.current.pop();
    if (orderRef.current > 0) orderRef.current--;
    setIndex((i) => Math.max(0, i - 1));
  }

  async function finish() {
    if (!me) return;
    await flush();
    await store.setDoneVoting(me.id);
    navigate('/lobby');
  }

  useEffect(() => {
    if (done) void finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  if (!me) return null;

  return (
    <Page>
      {/* header row */}
      <div className="px-screen-edge pt-1 pb-3">
        <div className="flex justify-between items-center mb-2">
          <div>
            <h2 className="font-display font-bold text-[22px] leading-tight text-ink">Cosa ti ispira?</h2>
            <p className="text-[13px] text-ink-2">Swipa le attività. Decidiamo insieme.</p>
          </div>
          <span className="bg-dark text-white text-[12px] font-semibold rounded-full px-3 py-1.5">Attività</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
            <div
              className="h-full bg-funchal rounded-full transition-all duration-300"
              style={{ width: deck.length ? `${(index / deck.length) * 100}%` : '0%' }}
            />
          </div>
          <span className="font-display text-[12px] font-semibold text-ink-2 tabular-nums">
            {Math.min(index + 1, deck.length)}/{deck.length || '…'}
          </span>
        </div>
      </div>

      {/* card stack */}
      <div className="relative h-[480px] flex items-center justify-center overflow-hidden">
        {deck[index + 2] && (
          <div className="absolute w-[330px] h-[460px] bg-surface rounded-swipe shadow-soft opacity-60 translate-y-6 scale-[0.92]" />
        )}
        {deck[index + 1] && (
          <div className="absolute w-[330px] h-[460px] bg-surface rounded-swipe shadow-soft translate-y-3 scale-[0.96] overflow-hidden pointer-events-none">
            <CardContent item={deck[index + 1]} />
          </div>
        )}
        {current && <TopCard key={current.id} item={current} onVote={vote} onInfo={() => setDetail(current)} />}
        {done && (
          <div className="text-center px-xl">
            <div className="text-[48px] mb-4">🌋</div>
            <p className="font-display font-bold text-[24px] text-ink">Mazzo finito.</p>
            <p className="text-[14px] text-ink-2 mt-2">Ti porto nel gruppo…</p>
          </div>
        )}
      </div>

      {/* action row */}
      {current && (
        <div className="flex flex-col items-center pt-3">
          <div className="flex items-center justify-center gap-3.5">
            <button
              aria-label="Indietro"
              onClick={undo}
              disabled={index === 0}
              className="w-11 h-11 rounded-full bg-surface shadow-soft flex items-center justify-center text-ink-3 active:scale-90 transition-transform disabled:opacity-30"
            >
              <span className="material-symbols-outlined text-[22px]">undo</span>
            </button>
            <button
              aria-label="Salta"
              onClick={() => vote('skip')}
              className="w-[58px] h-[58px] rounded-full bg-surface shadow-card flex items-center justify-center text-ink active:scale-90 transition-transform"
            >
              <span className="material-symbols-outlined text-[28px]">close</span>
            </button>
            <button
              aria-label="Super-like (must-do)"
              onClick={() => vote('superlike')}
              className="w-12 h-12 rounded-full bg-funchal shadow-card flex items-center justify-center text-white active:scale-90 transition-transform"
            >
              <span className="material-symbols-outlined filled text-[24px]">star</span>
            </button>
            <button
              aria-label="Mi piace"
              onClick={() => vote('like')}
              className="w-[58px] h-[58px] rounded-full bg-sud-ovest shadow-card flex items-center justify-center text-white active:scale-90 transition-transform"
            >
              <span className="material-symbols-outlined filled text-[28px]">favorite</span>
            </button>
            {current.kind === 'poi' && (
              <button
                aria-label="Mai (veto)"
                onClick={() => vote('veto')}
                className="w-11 h-11 rounded-full bg-surface shadow-soft flex items-center justify-center text-ink-3 active:scale-90 transition-transform"
                title="Veto: non entra mai nel piano"
              >
                <span className="material-symbols-outlined text-[20px]">block</span>
              </button>
            )}
          </div>
          <button onClick={() => setShowAdd(true)} className="mt-3 text-[13px] text-ink-2 font-medium flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">add_location_alt</span> aggiungi un posto
          </button>
        </div>
      )}

      {detail && <DetailSheet item={detail} onClose={() => setDetail(null)} />}
      {showAdd && <AddPlaceSheet onClose={() => setShowAdd(false)} onAdded={(item) => setCatalog((c) => [...c, item])} />}
    </Page>
  );
}

type AiInfo = { tips: string[]; bestFor: string };

function DetailSheet({ item, onClose }: { item: CatalogItem; onClose: () => void }) {
  const [ai, setAi] = useState<AiInfo | null>(null);
  const [aiLoading, setAiLoading] = useState(true);

  useEffect(() => {
    setAi(null);
    setAiLoading(true);
    fetch('/api/placeInfo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: item.title, description: item.description, zone: item.zone }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { setAi(d); setAiLoading(false); })
      .catch(() => setAiLoading(false));
  }, [item.id]);

  const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(item.title + ' Madeira')}`;

  return (
    <div className="fixed inset-0 z-[60] bg-black/40 flex items-end justify-center" onClick={onClose}>
      <div
        className="w-full max-w-[430px] bg-surface rounded-t-swipe overflow-hidden animate-[block-in_280ms_ease-out] max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-48 shrink-0">
          <img src={item.photo} alt={item.title} className="w-full h-full object-cover" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white shadow-soft flex items-center justify-center"
            aria-label="Chiudi"
          >
            <span className="material-symbols-outlined text-[20px] text-ink">close</span>
          </button>
          <span
            className="absolute bottom-4 left-4 text-white font-semibold text-[11px] px-3 py-1 rounded-full uppercase tracking-wider"
            style={{ backgroundColor: ZONE_COLOR[item.zone] }}
          >
            {item.zone}
          </span>
        </div>
        <div className="p-5 pb-8">
          <h3 className="font-display font-bold text-[24px] text-ink mb-1">{item.title}</h3>
          <p className="text-[14px] text-ink-2 leading-relaxed mb-4">{item.description}</p>
          <div className="flex gap-2 mb-5">
            {[
              { i: 'schedule', t: `${item.durationH}h` },
              { i: 'payments', t: item.costTier },
              { i: 'hiking', t: item.difficulty },
            ].map((m) => (
              <div key={m.i} className="flex-1 bg-bg rounded-2xl py-3 flex flex-col items-center gap-1">
                <span className="material-symbols-outlined text-[20px] text-ink">{m.i}</span>
                <span className="text-[12px] font-semibold text-ink capitalize">{m.t}</span>
              </div>
            ))}
          </div>

          {/* AI insight section */}
          <div className="border-t border-border pt-4">
            <div className="flex items-center gap-1.5 mb-3">
              <span className={`material-symbols-outlined text-[16px] text-funchal ${aiLoading ? 'ai-sparkle' : ''}`}>
                auto_awesome
              </span>
              <span className="text-[12px] font-semibold text-funchal uppercase tracking-wider">
                {aiLoading ? 'Genero i consigli…' : 'Insight AI'}
              </span>
            </div>

            {aiLoading ? (
              <div className="space-y-2.5">
                {[92, 74, 84].map((w, i) => (
                  <div key={w} className="flex gap-2.5 items-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-funchal/40 ai-sparkle shrink-0" style={{ animationDelay: `${i * 0.18}s` }} />
                    <div className="ai-shimmer h-3.5 rounded-full" style={{ width: `${w}%` }} />
                  </div>
                ))}
                <p className="text-[12px] text-ink-3 pl-4 pt-0.5">L'AI sta studiando {item.title}…</p>
              </div>
            ) : ai ? (
              <div className="space-y-2.5">
                {ai.tips.map((tip, i) => (
                  <div key={i} className="flex gap-2.5 items-start">
                    <span className="material-symbols-outlined text-[15px] text-funchal mt-0.5 shrink-0">lightbulb</span>
                    <p className="text-[13.5px] text-ink-2 leading-snug">{tip}</p>
                  </div>
                ))}
                {ai.bestFor && (
                  <p className="text-[12.5px] text-ink-3 italic mt-1 pl-6">{ai.bestFor}</p>
                )}
              </div>
            ) : null}

            <a
              href={searchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 w-full h-11 rounded-full border border-border flex items-center justify-center gap-2 text-[13.5px] font-semibold text-ink active:bg-bg transition-colors"
            >
              <span className="material-symbols-outlined text-[17px]">open_in_new</span>
              Scopri di più
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function AddPlaceSheet({ onClose, onAdded }: { onClose: () => void; onAdded: (item: CatalogItem) => void }) {
  const [title, setTitle] = useState('');
  const [zone, setZone] = useState<Zone>('Funchal');
  const [busy, setBusy] = useState(false);

  async function add() {
    if (!title.trim() || busy) return;
    setBusy(true);
    const created = await store.addPlace({
      title: title.trim(),
      kind: 'poi',
      zone,
      vibeTags: ['natura'],
      description: 'Aggiunto dal gruppo',
      durationH: 2,
      costTier: '€',
      difficulty: 'facile',
      lat: 32.74,
      lng: -16.97,
      photo: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=800&q=70',
    });
    onAdded(created);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[60] bg-black/40 flex items-end justify-center" onClick={onClose}>
      <div
        className="w-full max-w-[430px] bg-surface rounded-t-swipe p-5 pb-8 flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-border rounded-full mx-auto" />
        <h3 className="font-display font-bold text-[22px] text-ink">Aggiungi un posto</h3>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nome del posto"
          className="w-full bg-bg border border-border rounded-2xl h-12 px-4 text-[15px] text-ink placeholder:text-ink-3 focus:outline-none focus:border-dark"
        />
        <div className="flex flex-wrap gap-2">
          {ZONES.map((z) => (
            <button
              key={z}
              onClick={() => setZone(z)}
              className={`px-3 h-9 rounded-full text-[12px] font-medium transition-colors ${
                zone === z ? 'text-white' : 'bg-bg border border-border text-ink-2'
              }`}
              style={zone === z ? { backgroundColor: ZONE_COLOR[z] } : undefined}
            >
              {z}
            </button>
          ))}
        </div>
        <button
          onClick={add}
          disabled={!title.trim() || busy}
          className="w-full h-12 rounded-full bg-dark text-white font-semibold text-[15px] disabled:opacity-40"
        >
          Aggiungi al mazzo
        </button>
      </div>
    </div>
  );
}
