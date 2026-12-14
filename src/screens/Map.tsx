import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, Marker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { store } from '../data/store';
import type { CatalogItem, Zone } from '../types';
import { Page } from '../ui/AppShell';
import { ZONE_COLOR, ZONE_EMOJI, ZONES } from '../ui/zone';

const MADEIRA_CENTER: [number, number] = [32.75, -16.97];
// Default: Funchal centre. Trascinabile dall'utente → salvato in localStorage.
const HOUSE_DEFAULT: [number, number] = [32.6496, -16.9086];
const HOUSE_KEY = 'mtp_house_v1';

const houseIcon = L.divIcon({
  className: '',
  html: `<div style="font-size:30px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,.45))">🏠</div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 26],
});

function loadHouse(): [number, number] {
  try {
    const raw = localStorage.getItem(HOUSE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p) && p.length === 2) return [Number(p[0]), Number(p[1])];
    }
  } catch {
    /* ignore */
  }
  return HOUSE_DEFAULT;
}

function Chip({
  label,
  emoji,
  color,
  count,
  active,
  onClick,
}: {
  label: string;
  emoji?: string;
  color?: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 h-9 pl-3 pr-2.5 rounded-full text-[12.5px] font-semibold flex items-center gap-1.5 transition-all ${
        active ? 'bg-dark text-white shadow-soft' : 'bg-surface border border-border text-ink-2'
      }`}
    >
      {color && <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />}
      {emoji && !color && <span>{emoji}</span>}
      {label}
      <span className={`tabular-nums text-[11px] ${active ? 'text-white/70' : 'text-ink-3'}`}>{count}</span>
    </button>
  );
}

export default function MapScreen() {
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [active, setActive] = useState<Zone | 'all'>('all');
  const [house, setHouse] = useState<[number, number]>(loadHouse);
  const [customized, setCustomized] = useState(() => !!localStorage.getItem(HOUSE_KEY));

  useEffect(() => {
    store.getCatalog().then(setCatalog);
  }, []);

  const pois = useMemo(() => catalog.filter((c) => c.kind === 'poi'), [catalog]);
  const shown = useMemo(
    () => (active === 'all' ? pois : pois.filter((p) => p.zone === active)),
    [pois, active],
  );

  function saveHouse(lat: number, lng: number) {
    const next: [number, number] = [lat, lng];
    setHouse(next);
    setCustomized(true);
    localStorage.setItem(HOUSE_KEY, JSON.stringify(next));
  }

  const gmaps = `https://www.google.com/maps/search/?api=1&query=${house[0]},${house[1]}`;

  return (
    <Page title="Isola">
      <div className="px-screen-edge pt-2">
        <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-3">
          <Chip label="Tutto" count={pois.length} active={active === 'all'} onClick={() => setActive('all')} />
          {ZONES.map((z) => (
            <Chip
              key={z}
              label={z}
              emoji={ZONE_EMOJI[z]}
              color={ZONE_COLOR[z]}
              count={pois.filter((p) => p.zone === z).length}
              active={active === z}
              onClick={() => setActive(z)}
            />
          ))}
        </div>
      </div>

      <div className="px-screen-edge">
        <div className="w-full h-[60dvh] rounded-3xl overflow-hidden border border-border shadow-soft">
          <MapContainer
            center={MADEIRA_CENTER}
            zoom={10}
            style={{ height: '100%', width: '100%' }}
            zoomControl={false}
            attributionControl={false}
          >
            <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
            {shown.map((p) => (
              <CircleMarker
                key={p.id}
                center={[p.lat, p.lng]}
                radius={7}
                pathOptions={{ color: '#fff', weight: 1.5, fillColor: ZONE_COLOR[p.zone], fillOpacity: 1 }}
              >
                <Tooltip>{p.title}</Tooltip>
              </CircleMarker>
            ))}
            <Marker
              position={house}
              icon={houseIcon}
              draggable
              eventHandlers={{
                dragend: (e) => {
                  const ll = (e.target as L.Marker).getLatLng();
                  saveHouse(ll.lat, ll.lng);
                },
              }}
            >
              <Tooltip permanent direction="top" offset={[0, -22]}>
                La nostra casa
              </Tooltip>
            </Marker>
          </MapContainer>
        </div>

        <div className="mt-3 mb-4 bg-surface border border-border shadow-soft rounded-2xl p-4 flex items-center gap-3">
          <span className="text-[22px]">🏠</span>
          <div className="flex-1 min-w-0">
            <p className="font-display font-semibold text-[14px] text-ink">La nostra casa</p>
            <p className="text-[12px] text-ink-3 leading-snug">
              {customized
                ? 'Posizione salvata · trascina il marker per correggere'
                : 'Funchal · trascina il 🏠 per affinare il punto esatto'}
            </p>
          </div>
          <a
            href={gmaps}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 h-9 px-3 rounded-full border border-border flex items-center gap-1.5 text-[12.5px] font-semibold text-ink active:bg-bg transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">open_in_new</span> Maps
          </a>
        </div>
      </div>
    </Page>
  );
}
