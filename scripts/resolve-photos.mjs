// Resolve REAL photos for each Madeira place via Wikimedia Commons API.
// Throttled + retry-on-429. Ranks candidates by place-name match in the file
// title and rejects species macros / maps. Verifies the final pick is image/*.

const ITEMS = [
  { id: 'mercado-lavradores', q: 'Mercado dos Lavradores Funchal', key: ['mercado', 'lavradores'] },
  { id: 'monte-cable-car', q: 'Monte Palace Madeira teleférico', key: ['monte', 'teleférico', 'cable', 'palace'] },
  { id: 'carros-de-cesto', q: 'Carros de Cesto Monte Madeira toboggan', key: ['toboggan', 'cesto', 'carro'] },
  { id: 'zona-velha', q: 'Rua Santa Maria Funchal Zona Velha', key: ['santa maria', 'zona velha', 'rua'] },
  { id: 'poncha-bar', q: 'Poncha Madeira', key: ['poncha'] },
  { id: 'whale-watching', q: 'Dolphins Madeira ocean boat', key: ['dolphin', 'whale', 'golfinho', 'baleia'] },
  { id: 'jardim-botanico', q: 'Jardim Botânico Madeira garden view', key: ['jardim', 'botânico', 'botanico', 'garden'] },
  { id: 'praia-formosa', q: 'Praia Formosa Funchal beach', key: ['formosa', 'praia'] },
  { id: 'nuns-valley', q: 'Curral das Freiras Madeira', key: ['curral', 'freiras'] },
  { id: 'vespas-club', q: 'Funchal Madeira night avenida', key: ['funchal', 'night', 'avenida', 'noite'] },
  { id: 'cabo-girao', q: 'Cabo Girão Madeira', key: ['cabo', 'girão', 'girao'] },
  { id: 'ponta-do-sol', q: 'Ponta do Sol Madeira village', key: ['ponta do sol'] },
  { id: 'madalena-mar', q: 'Madalena do Mar Madeira', key: ['madalena'] },
  { id: 'levada-25-fontes', q: '25 Fontes Rabaçal Madeira waterfall', key: ['25 fontes', 'fontes', 'rabaçal', 'rabacal'] },
  { id: 'paul-do-mar', q: 'Paul do Mar Madeira', key: ['paul do mar', 'jardim do mar'] },
  { id: 'paragliding-arco', q: 'Paragliding Madeira', key: ['paraglid', 'parapente'] },
  { id: 'fanal', q: 'Fanal Madeira laurel forest', key: ['fanal'] },
  { id: 'veu-da-noiva', q: 'Véu da Noiva Madeira waterfall Seixal', key: ['véu', 'veu', 'noiva'] },
  { id: 'sao-vicente-caves', q: 'Grutas São Vicente Madeira caves', key: ['grutas', 'gruta', 'cave', 'são vicente', 'sao vicente'] },
  { id: 'chao-da-ribeira', q: 'Chão da Ribeira Seixal Madeira', key: ['chão da ribeira', 'chao da ribeira'] },
  { id: 'achadas-cable-car', q: 'Achadas da Cruz teleférico Madeira', key: ['achadas', 'achada'] },
  { id: 'caldeirao-verde', q: 'Caldeirão Verde Madeira levada', key: ['caldeirão', 'caldeirao', 'verde'] },
  { id: 'porto-da-cruz', q: 'Porto da Cruz Madeira', key: ['porto da cruz'] },
  { id: 'ribeiro-frio', q: 'Ribeiro Frio Balcões Madeira', key: ['ribeiro frio', 'balcões', 'balcoes'] },
  { id: 'guindaste', q: 'Miradouro Guindaste Madeira', key: ['guindaste'] },
  { id: 'porto-da-cruz-surf', q: 'Porto da Cruz Madeira beach', key: ['porto da cruz'] },
  { id: 'sao-lourenco', q: 'Ponta de São Lourenço Madeira', key: ['são lourenço', 'sao lourenco', 'lourenço', 'lourenco'] },
  { id: 'canical-whale', q: 'Caniçal Madeira', key: ['caniçal', 'canical'] },
  { id: 'prainha', q: 'Prainha Caniçal Madeira beach', key: ['prainha'] },
  { id: 'quinta-lorde', q: 'Quinta do Lorde Madeira marina', key: ['quinta do lorde', 'lorde'] },
  { id: 'levada-rabacas', q: 'Lagoa do Vento Rabaçal Madeira', key: ['lagoa do vento', 'rabaçal', 'rabacal', 'alecrim'] },
];

const BAD = /\.(pdf|svg|webm|ogv|wav|mp3|tif|tiff|xcf|djvu)$/i;
const MAPISH = /(\bmap\b|karte|mapa|locator|diagram|coat[_ ]of[_ ]arms|\bflag\b|logo|\bseal\b|topograph|location_map|orthophoto)/i;
// species macro: starts with "Genus species" (two latin-looking capitalized words)
const SPECIES = /^File:[A-Z][a-z]+ [a-z]{4,}( [a-z]+)? -/;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchRetry(url, tries = 5) {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': 'madeira-trip-planner/1.0' } });
    if (res.status === 429) { await sleep(3000 * (i + 1)); continue; }
    return res;
  }
  throw new Error('429 exhausted');
}

async function searchCommons(item) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search` +
    `&gsrsearch=${encodeURIComponent(item.q)}&gsrnamespace=6&gsrlimit=20` +
    `&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1024`;
  const res = await fetchRetry(url);
  if (!res.ok) throw new Error(`search ${res.status}`);
  const data = await res.json();
  const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
  pages.sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
  const cands = [];
  for (const p of pages) {
    const ii = p.imageinfo?.[0];
    if (!ii) continue;
    const title = p.title || '';
    if (BAD.test(ii.url) || BAD.test(title) || MAPISH.test(title)) continue;
    if (!/^image\//.test(ii.mime || '')) continue;
    if ((ii.width ?? 0) < 700) continue;
    const ratio = (ii.width ?? 1) / (ii.height ?? 1);
    if (ratio < 0.9) continue; // drop strong portrait
    const lc = title.toLowerCase();
    const keyHit = item.key.some((k) => lc.includes(k));
    const species = SPECIES.test(title) && !keyHit;
    let score = 0;
    score += keyHit ? 100 : 0;
    score += item.key.reduce((s, k) => s + (lc.includes(k) ? 5 : 0), 0);
    score += ratio >= 1.2 ? 15 : 0;
    score += Math.min((ii.width ?? 0) / 1000, 6);
    score -= species ? 80 : 0;
    score -= p.index ?? 0; // search rank tiebreak
    cands.push({ title, url: ii.thumburl || ii.url, width: ii.width, height: ii.height, ratio, score });
  }
  cands.sort((a, b) => b.score - a.score);
  return cands;
}

async function verify(u) {
  try {
    const r = await fetchRetry(u, 3);
    return r.ok && /^image\//.test(r.headers.get('content-type') || '');
  } catch {
    return false;
  }
}

const results = {};
for (const item of ITEMS) {
  try {
    const cands = await searchCommons(item);
    // Trust the Commons thumburl (search already confirmed the file exists).
    // Keep top-3 so a human can pick if the best is off.
    const top = cands.slice(0, 3);
    const picked = top[0] || null;
    results[item.id] = picked
      ? {
          url: picked.url,
          title: picked.title,
          dim: `${picked.width}x${picked.height}`,
          score: Math.round(picked.score),
          keyHit: item.key.some((k) => picked.title.toLowerCase().includes(k)),
          alts: top.slice(1).map((c) => ({ url: c.url, title: c.title })),
        }
      : null;
    const flag = !picked ? '✗' : picked.title.toLowerCase().match(new RegExp(item.key.map((k) => k.replace(/[^a-zà-ú ]/gi, '')).join('|'))) ? '✓' : '?';
    console.error(`${flag} ${item.id.padEnd(20)} :: ${picked?.title || 'NO MATCH'}`);
  } catch (e) {
    results[item.id] = null;
    console.error(`✗ ${item.id.padEnd(20)} :: ERROR ${e.message}`);
  }
  await sleep(900); // throttle between places
}

console.log(JSON.stringify(results, null, 2));
