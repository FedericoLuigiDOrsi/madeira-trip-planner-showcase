import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Reorder } from 'framer-motion';
import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { store, getMe, type TripState } from '../data/store';
import type { Plan as PlanType, PlanAI, PlanBlock, Slot } from '../types';

const LS_PICKS = 'mtp_hiking_picks_v1';
function loadHikingPicks(): string[] {
  try { return JSON.parse(localStorage.getItem(LS_PICKS) ?? '[]'); } catch { return []; }
}
import { Page } from '../ui/AppShell';
import { ZONE_COLOR, ZONE_EMOJI } from '../ui/zone';

const SLOT_ORDER: Slot[] = ['mattina', 'pranzo', 'pomeriggio', 'sera'];
const SLOT_LABEL: Record<Slot, string> = {
  mattina: 'Mattina',
  pranzo: 'Pranzo',
  pomeriggio: 'Pomeriggio',
  sera: 'Sera',
};

const INVITE_CODE = 'demo';

function BlockCard({ block }: { block: PlanBlock }) {
  const color = ZONE_COLOR[block.item.zone];
  return (
    <div className="bg-surface border border-border rounded-3xl p-3 shadow-soft flex gap-3 items-center block-in">
      <div className="relative w-[72px] h-[72px] rounded-2xl overflow-hidden shrink-0">
        <img src={block.item.photo} alt={block.item.title} className="w-full h-full object-cover" />
        {block.optional && (
          <div className="absolute inset-0 bg-black/30 flex items-end justify-center pb-1">
            <span className="text-white text-[9px] font-semibold">opzionale</span>
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
          <span className="text-ink-3 font-semibold text-[10px] uppercase tracking-wider">{SLOT_LABEL[block.slot]}</span>
        </div>
        <h4 className="font-display font-semibold text-[15.5px] text-ink leading-snug truncate">{block.item.title}</h4>
        <p className="text-[12px] text-ink-2 mb-1.5">
          {block.item.durationH}h · {block.item.costTier} · {block.item.difficulty}
        </p>
        {block.provenance.mustDoBy ? (
          <span className="inline-flex items-center gap-1 bg-funchal/12 text-funchal rounded-full px-2 py-0.5 text-[10.5px] font-semibold">
            ⭐ must-do di {block.provenance.mustDoBy}
          </span>
        ) : block.provenance.likedBy.length > 0 ? (
          <div className="flex items-center gap-1.5">
            <div className="flex -space-x-1.5">
              {block.provenance.likedBy.slice(0, 3).map((n) => (
                <div
                  key={n}
                  className="w-5 h-5 rounded-full bg-bg border border-border flex items-center justify-center text-[8px] font-bold text-ink"
                >
                  {n.slice(0, 1).toUpperCase()}
                </div>
              ))}
            </div>
            <span className="text-[11px] text-ink-3 truncate">amato da {block.provenance.likedBy.join(', ')}</span>
          </div>
        ) : (
          <span className="text-[11px] text-ink-3">scelto per il gruppo</span>
        )}
      </div>
      <span className="material-symbols-outlined text-ink-3 text-[20px] shrink-0">drag_indicator</span>
    </div>
  );
}

export default function Plan() {
  const navigate = useNavigate();
  const [me] = useState(getMe);
  const [state, setState] = useState<TripState | null>(null);
  const [dayIdx, setDayIdx] = useState(0);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const [requests, setRequests] = useState('');
  const hikingPicks = loadHikingPicks();

  useEffect(() => {
    if (!me) {
      navigate('/', { replace: true });
      return;
    }
    store.getTripState(INVITE_CODE).then(setState);
  }, [me, navigate]);

  const plan = state?.plan ?? null;
  const day = plan?.days[dayIdx];

  const stats = useMemo(() => {
    if (!plan) return null;
    const zones = new Set(plan.days.filter((d) => d.blocks.length > 0).map((d) => d.zone));
    const acts = plan.days.flatMap((d) => d.blocks).filter((b) => b.item.kind === 'poi').length;
    return { days: plan.days.length, zones: zones.size, acts };
  }, [plan]);

  function reorderDay(newBlocks: PlanBlock[]) {
    if (!state?.plan || !day) return;
    const updated: PlanType = {
      ...state.plan,
      days: state.plan.days.map((d) => (d.dayIndex === day.dayIndex ? { ...d, blocks: newBlocks } : d)),
    };
    setState({ ...state, plan: updated });
    void store.savePlan(INVITE_CODE, updated);
  }

  function copyShareLink() {
    const url = `${window.location.origin}${window.location.pathname}#/share/${INVITE_CODE}`;
    navigator.clipboard.writeText(url).then(() => {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    });
  }

  async function handleEnhance() {
    setAiLoading(true);
    setAiError('');
    try {
      const res = await fetch('/api/enhancePlan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inviteCode: INVITE_CODE,
          model: 'deepseek-v3',
          hikingPicks: loadHikingPicks(),
          userRequests: requests.trim(),
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const { ai } = (await res.json()) as { ai: PlanAI };
      if (state?.plan) {
        const updated: PlanType = { ...state.plan, ai };
        setState({ ...state, plan: updated });
        void store.savePlan(INVITE_CODE, updated);
      }
    } catch (e) {
      setAiError('Errore AI. Controlla APIYI_API_KEY e riprova.');
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  }

  if (!me) return null;

  if (!plan) {
    return (
      <Page>
        <div className="text-center pt-xl px-xl">
          <div className="text-[48px] mb-4">🗺️</div>
          <p className="font-display font-bold text-[22px] text-ink">Nessun piano ancora.</p>
          <p className="text-[14px] text-ink-2 mt-2">Passa dal gruppo e generalo quando avete votato.</p>
          <button onClick={() => navigate('/lobby')} className="mt-6 inline-flex items-center gap-1 text-funchal font-semibold text-[14px]">
            Vai al gruppo <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </button>
        </div>
      </Page>
    );
  }

  const sortedBlocks = day
    ? [...day.blocks].sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot))
    : [];
  const mapPoints = sortedBlocks.filter((b) => b.item.lat && b.item.lng);

  return (
    <Page>
      <div className="px-screen-edge">
        {/* header */}
        <div className="flex justify-between items-start mb-4 pt-1">
          <div>
            <h2 className="font-display font-bold text-[26px] leading-tight text-ink">Il vostro piano</h2>
            {stats && (
              <p className="text-[13px] text-ink-2 mt-0.5">
                {stats.days} giorni · {stats.zones} zone · {stats.acts} attività
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={copyShareLink}
              className="flex items-center gap-1 bg-surface border border-border shadow-soft rounded-full px-3 py-2 text-ink font-semibold text-[12px] active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined text-[16px]">
                {shareCopied ? 'check' : 'share'}
              </span>
              {shareCopied ? 'Copiato!' : 'Condividi'}
            </button>
            <button
              onClick={() => navigate('/lobby')}
              className="flex items-center gap-1 bg-surface border border-border shadow-soft rounded-full px-3 py-2 text-ink font-semibold text-[12px] active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span> Rigenera
            </button>
          </div>
        </div>

        {/* Hiking picks banner */}
        {hikingPicks.length > 0 && (
          <div
            onClick={() => navigate('/hiking')}
            className="flex items-center gap-3 bg-surface border border-border rounded-2xl px-4 py-3 mb-4 shadow-soft cursor-pointer active:scale-[0.99] transition-transform"
          >
            <span className="text-[22px]">🥾</span>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-[13px] text-ink">
                {hikingPicks.length} trekking nel piano
              </p>
              <p className="text-[11.5px] text-ink-3 truncate">
                L'AI li include nei consigli · tocca per modificare
              </p>
            </div>
            <span className="material-symbols-outlined text-[18px] text-ink-3">chevron_right</span>
          </div>
        )}

        {/* day tabs */}
        <div className="flex gap-2 overflow-x-auto hide-scrollbar mb-5 -mx-screen-edge px-screen-edge">
          {plan.days.map((d, i) => {
            const date = new Date(d.date + 'T12:00:00');
            const wd = date.toLocaleDateString('it-IT', { weekday: 'short' });
            return (
              <button
                key={d.dayIndex}
                onClick={() => setDayIdx(i)}
                className={`shrink-0 flex flex-col items-center justify-center w-14 h-16 rounded-2xl transition-all ${
                  i === dayIdx ? 'bg-dark text-white shadow-card' : 'bg-surface border border-border text-ink-2'
                }`}
              >
                <span className="text-[11px] font-medium uppercase">{wd}</span>
                <span className="font-display font-bold text-[18px] leading-none mt-0.5">{date.getDate()}</span>
              </button>
            );
          })}
        </div>

        {day && (
          <>
            {/* zone header */}
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-display font-bold text-[19px] text-ink flex items-center gap-2">
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[16px]"
                  style={{ backgroundColor: `${ZONE_COLOR[day.zone]}22` }}
                >
                  {ZONE_EMOJI[day.zone]}
                </span>
                {day.zone}
              </h3>
              <span className="text-[12px] text-ink-3 font-medium">
                {day.blocks.filter((b) => b.item.kind === 'poi').length} attività
                {day.blocks.some((b) => b.slot === 'pranzo') ? ' + pranzo' : ''}
              </span>
            </div>

            {/* AI day narrative */}
            {plan.ai?.dayNarratives?.[dayIdx] && (
              <div className="mb-4 bg-surface border border-border rounded-3xl px-4 py-3 shadow-soft flex gap-2.5 items-start">
                <span className="text-[15px] shrink-0 mt-0.5">✨</span>
                <p className="text-[13px] text-ink-2 leading-relaxed italic">
                  {plan.ai.dayNarratives[dayIdx]}
                </p>
              </div>
            )}

            {/* blocks */}
            {sortedBlocks.length === 0 ? (
              <div className="bg-surface border border-border rounded-3xl p-6 text-center mb-6 shadow-soft">
                <div className="text-[32px] mb-2">🛋️</div>
                <p className="font-display font-bold text-[17px] text-ink mb-1">Giorno libero</p>
                <p className="text-[13px] text-ink-2">Relax, Funchal senza meta, o pesca dal bonus qui sotto.</p>
              </div>
            ) : (
              <Reorder.Group axis="y" values={sortedBlocks} onReorder={reorderDay} className="flex flex-col gap-2.5 mb-6">
                {sortedBlocks.map((block) => (
                  <Reorder.Item key={block.item.id} value={block} className="cursor-grab active:cursor-grabbing">
                    <BlockCard block={block} />
                  </Reorder.Item>
                ))}
              </Reorder.Group>
            )}

            {/* day map */}
            {mapPoints.length > 0 && (
              <div className="w-full h-[170px] rounded-3xl overflow-hidden mb-6 border border-border shadow-soft">
                <MapContainer
                  key={day.dayIndex}
                  center={[mapPoints[0].item.lat, mapPoints[0].item.lng]}
                  zoom={11}
                  style={{ height: '100%', width: '100%' }}
                  zoomControl={false}
                  attributionControl={false}
                >
                  <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
                  {mapPoints.map((b) => (
                    <CircleMarker
                      key={b.item.id}
                      center={[b.item.lat, b.item.lng]}
                      radius={9}
                      pathOptions={{ color: '#fff', weight: 2, fillColor: ZONE_COLOR[b.item.zone], fillOpacity: 1 }}
                    >
                      <Tooltip>{b.item.title}</Tooltip>
                    </CircleMarker>
                  ))}
                </MapContainer>
              </div>
            )}
          </>
        )}

        {/* Consigli AI già generati */}
        {plan.ai && plan.ai.tips.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h5 className="font-display font-bold text-[17px] text-ink flex items-center gap-2">
                <span>✨</span> Consigli AI
              </h5>
              <span className="text-[11px] text-ink-3">{plan.ai.model}</span>
            </div>
            <div className="space-y-2">
              {plan.ai.tips.map((tip, i) => (
                <div key={i} className="bg-surface border border-border rounded-2xl px-4 py-3 shadow-soft flex gap-2.5">
                  <span className="text-ink-3 text-[11px] font-mono shrink-0 mt-0.5">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <p className="text-[13px] text-ink-2 leading-relaxed">{tip}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Richieste per l'AI + enhance */}
        <div className="mb-6">
          <label className="text-[11px] font-semibold text-ink-3 uppercase tracking-wider mb-2 block">
            {plan.ai ? 'Affina il piano' : 'Richieste per l\'AI'} <span className="text-ink-3/60 normal-case">(opzionale)</span>
          </label>
          <textarea
            value={requests}
            onChange={(e) => setRequests(e.target.value)}
            rows={3}
            placeholder="Es: più tempo libero il primo giorno · evitate ristoranti turistici · una serata di pesce a Câmara de Lobos · ritmo più lento per chi non cammina molto..."
            className="w-full rounded-2xl border border-border bg-surface text-[13px] text-ink p-3 leading-relaxed resize-none focus:outline-none focus:border-dark placeholder:text-ink-3/70 mb-2.5"
          />
          <button
            onClick={handleEnhance}
            disabled={aiLoading}
            className={`w-full h-12 rounded-full bg-dark text-white font-semibold text-[14px] flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${aiLoading ? 'opacity-60' : 'hover:opacity-90'}`}
          >
            {aiLoading ? (
              <>
                <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                DeepSeek sta ragionando...
              </>
            ) : (
              <>
                <span className="text-[15px]">✨</span>
                {plan.ai ? 'Aggiorna consigli con le richieste' : 'Migliora con AI'}
              </>
            )}
          </button>
          {requests.trim() && !aiLoading && (
            <p className="mt-2 text-center text-[11.5px] text-ink-3">
              L'AI terrà conto delle tue richieste come priorità
            </p>
          )}
          {aiError && (
            <p className="mt-2 text-center text-[12px] text-red-500">{aiError}</p>
          )}
        </div>

        {/* bonus */}
        {plan.bonus.length > 0 && (
          <>
            <div className="flex items-center justify-between mb-3">
              <h5 className="font-display font-bold text-[17px] text-ink">Se avanza tempo</h5>
              <span className="text-[12px] text-ink-3 font-medium">{plan.bonus.length} idee</span>
            </div>
            <div className="flex gap-3 overflow-x-auto hide-scrollbar -mx-screen-edge px-screen-edge pb-2">
              {plan.bonus.map((item) => (
                <div key={item.id} className="min-w-[160px] w-[160px] bg-surface border border-border rounded-3xl overflow-hidden shadow-soft">
                  <div className="relative h-24">
                    <img src={item.photo} alt={item.title} className="w-full h-full object-cover" />
                    <span
                      className="absolute top-2 left-2 text-white text-[9px] font-semibold uppercase px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: ZONE_COLOR[item.zone] }}
                    >
                      {item.zone}
                    </span>
                  </div>
                  <div className="p-3">
                    <h6 className="font-display font-semibold text-[14px] text-ink mb-0.5 leading-tight line-clamp-2">{item.title}</h6>
                    <p className="text-[11px] text-ink-3">{item.durationH}h · {item.costTier}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Page>
  );
}
