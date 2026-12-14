// Curated Madeira catalog — 10 vibes, ~55 POI/meal.
// Base: handcurated items with Unsplash photos.
// Enriched June 2026 with Wikimedia Commons real photos from Manus AI catalog.

import type { CatalogItem, VibeTag, Zone } from '../types';

const img = (keywords: string) =>
  `https://images.unsplash.com/${keywords}?auto=format&fit=crop&w=800&q=70`;

const PHOTOS = {
  cliff:    img('photo-1593105544559-ecb03bf76f82'),
  levada:   img('photo-1620073723718-92cf12b3f8a5'),
  pools:    img('photo-1599922570837-8a73d4986e1d'),
  forest:   img('photo-1448375240586-882707db888b'),
  ocean:    img('photo-1505118380757-91f5f5632de0'),
  mountain: img('photo-1464822759023-fed622ff2c3b'),
  village:  img('photo-1533105079780-92b9be482077'),
  market:   img('photo-1488459716781-31db52582fe9'),
  wine:     img('photo-1510812431401-41d2bd2722f3'),
  sunset:   img('photo-1495567720989-cebdbdd97913'),
  food:     img('photo-1559339352-11d035aa65de'),
  boat:     img('photo-1500514966906-fe245eea9344'),
  garden:   img('photo-1585320806297-9794b3e4eeae'),
  night:    img('photo-1514933651103-005eec06c04b'),
  beach:    img('photo-1507525428034-b723cf961d3e'),
};

// Verified Wikimedia Commons image URLs (HTTP 200, content-type image/*).
const WM = {
  portoMoniz:      'https://upload.wikimedia.org/wikipedia/commons/1/16/Porto_Moniz_%28Madeira%2C_Portugal%29%2C_Piscinas_Naturais_do_Porto_Moniz_--_2025_--_1779.jpg',
  seixal:          'https://upload.wikimedia.org/wikipedia/commons/b/b9/Panoramicas_de_Seixal_%281%29.jpg',
  picoArieiro:     'https://upload.wikimedia.org/wikipedia/commons/8/83/Vista_desde_el_pico_de_Arieiro%2C_Madeira%2C_Portugal%2C_2019-05-30%2C_DD_147-153_PAN.jpg',
  picoRuivo:       'https://upload.wikimedia.org/wikipedia/commons/7/71/2016._Pico_Ruivo._Madeira._Portugal_%2716.jpg',
  santanaHouses:   'https://upload.wikimedia.org/wikipedia/commons/b/bc/Traditional_farmhouse_-_Santana_06.jpg',
  machico:         'https://upload.wikimedia.org/wikipedia/commons/2/2d/Machico_Madeira_January_2014_-_panoramio.jpg',
  camaraLobos:     'https://upload.wikimedia.org/wikipedia/commons/c/c5/Ba%C3%ADa_de_C%C3%A2mara_de_Lobos_%2853327326530%29.jpg',
  paulDaSerra:     'https://upload.wikimedia.org/wikipedia/commons/2/22/Paul_da_Serra_-_from_Encumeada_to_Raba%C3%A7al.jpg',
  levadaMoinho:    'https://upload.wikimedia.org/wikipedia/commons/2/25/PR_7%2C_Levada_do_Moinho%2C_Madeira%2C_roots.jpg',
  calheta:         'https://upload.wikimedia.org/wikipedia/commons/3/39/Madeira-Calheta-harbour-Hotel_Savoy-05ASD.jpg',
  // New POIs from Manus
  portela:         'https://upload.wikimedia.org/wikipedia/commons/0/03/Madeira-Porto_Santo-Miradouro_%28view_point%29_da_Portela-sign-01ASD.jpg',
  encumeada:       'https://upload.wikimedia.org/wikipedia/commons/9/9c/View_from_Miradouro_da_Encumeada_01.jpg',
  santaCatarina:   'https://upload.wikimedia.org/wikipedia/commons/a/a8/Funchal_%28Madeira%2C_Portugal%29%2C_Parque_de_Santa_Catarina_--_2025_--_1272.jpg',
  fortalezaPico:   'https://upload.wikimedia.org/wikipedia/commons/b/b2/Fortaleza_de_S%C3%A3o_Jo%C3%A3o_Baptista_do_Pico%2C_Funchal%2C_Madeira_-_IMG_1293.jpg',
  levadaRei:       'https://upload.wikimedia.org/wikipedia/commons/0/05/Levada_do_Rei%2C_Madeira%2C_PR_10%2C_waterfall.jpg',
  picoGrande:      'https://upload.wikimedia.org/wikipedia/commons/b/be/Encumeada%2C_Madeira%2C_mist_in_front_of_Pico_Grande_from_PR_1.3.jpg',
  rally:           'https://upload.wikimedia.org/wikipedia/commons/6/62/Cersanitrallyteam02.JPG',
  // Meals with real photos
  poita:           'https://upload.wikimedia.org/wikipedia/commons/7/71/Restaurante_a_Poita%2C_Madalena_do_Mar_-_panoramio.jpg',
  arcoRestaurant:  'https://upload.wikimedia.org/wikipedia/commons/a/a8/Hotel_Restaurante_Engenho_Velho_-_Arco_da_Calheta_-_Ilha_da_Madeira_-_Portugal_%2851551820475%29.jpg',
  casaPalha:       'https://upload.wikimedia.org/wikipedia/commons/0/00/Casa_de_palha_da_antiga_Quinta_do_Conde_de_Torre_Bela_-_2016_-_Image_139416.jpg',
  abrigoPastor:    'https://upload.wikimedia.org/wikipedia/commons/a/a0/Fotoabrigodipastor.jpg',
  virgilioRest:    'https://upload.wikimedia.org/wikipedia/commons/a/a2/Restaurante_O_Cais_da_Ponta_do_Sol_-_2014-08-09_-_Image_120350.jpg',
  atlanticRest:    'https://upload.wikimedia.org/wikipedia/commons/d/d5/Chalet_Restaurant_Esplanade_-_DPLA_-_9cd444a87ce32837d696732b5748ba63.jpg',
  // POIs resolved via Wikimedia Commons search (real photo of each place)
  mercado:         'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fd/Funchal_%28Madeira%2C_Portugal%29%2C_Mercado_dos_Lavradores_--_2025_--_0999.jpg/1280px-Funchal_%28Madeira%2C_Portugal%29%2C_Mercado_dos_Lavradores_--_2025_--_0999.jpg',
  monteGarden:     'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/Monte_Palace_Tropical_Garden_-_Oriental_Gardens_03.jpg/1280px-Monte_Palace_Tropical_Garden_-_Oriental_Gardens_03.jpg',
  carrosCesto:     'https://upload.wikimedia.org/wikipedia/commons/thumb/3/39/Toboggan_Downhill._Monte%2C_Funchal.jpg/1280px-Toboggan_Downhill._Monte%2C_Funchal.jpg',
  zonaVelha:       'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/Funchal_%28Madeira%2C_Portugal%29%2C_Rua_de_Santa_Maria_163_--_2025_--_1166.jpg/1280px-Funchal_%28Madeira%2C_Portugal%29%2C_Rua_de_Santa_Maria_163_--_2025_--_1166.jpg',
  whaleWatch:      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Madeira-Atlantic-Margarita_Sunset-Whale_and_Dolphin_Watching_Tours-02ASD.jpg/1280px-Madeira-Atlantic-Margarita_Sunset-Whale_and_Dolphin_Watching_Tours-02ASD.jpg',
  jardimBotanico:  'https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/Jardim_Bot%C3%A2nico_Funchal_-_Madeira_-_01.jpg/1280px-Jardim_Bot%C3%A2nico_Funchal_-_Madeira_-_01.jpg',
  praiaFormosa:    'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/S%C3%A3o_Martinho_%28Madeira%2C_Portugal%29%2C_Praia_Formosa_--_2025_--_0736.jpg/1280px-S%C3%A3o_Martinho_%28Madeira%2C_Portugal%29%2C_Praia_Formosa_--_2025_--_0736.jpg',
  curralFreiras:   'https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/Vista_de_Curral_das_Freiras%2C_Madeira%2C_Portugal%2C_2019-05-30%2C_DD_100.jpg/1280px-Vista_de_Curral_das_Freiras%2C_Madeira%2C_Portugal%2C_2019-05-30%2C_DD_100.jpg',
  caboGirao:       'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/View_from_Miradouro_do_Cabo_Gir%C3%A3o_02.jpg/1280px-View_from_Miradouro_do_Cabo_Gir%C3%A3o_02.jpg',
  pontaDoSol:      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Ponta_do_Sol%2C_Madeira_-_Jan_2012_-_01.jpg/1280px-Ponta_do_Sol%2C_Madeira_-_Jan_2012_-_01.jpg',
  madalenaMar:     'https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/Madeira-Madalena_do_Mar-01ASD.jpg/1280px-Madeira-Madalena_do_Mar-01ASD.jpg',
  fontes25:        'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/On_the_way_to_25_Fontes_Falls_2.JPG/1280px-On_the_way_to_25_Fontes_Falls_2.JPG',
  paulDoMar:       'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Caminho_Real_do_Paul_do_Mar-001.JPG/1280px-Caminho_Real_do_Paul_do_Mar-001.JPG',
  paragliding:     'https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/Paragliding_at_Arco_da_Calheta_-_Madeira_2009.jpg/1280px-Paragliding_at_Arco_da_Calheta_-_Madeira_2009.jpg',
  fanal:           'https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/Fanal_%28Madeira%2C_Portugal%29%2C_Lorbeerwald_--_2025_--_1532.jpg/1280px-Fanal_%28Madeira%2C_Portugal%29%2C_Lorbeerwald_--_2025_--_1532.jpg',
  veuNoiva:        'https://upload.wikimedia.org/wikipedia/commons/thumb/2/27/Mirador_del_Velo_de_Novia%2C_Seixal%2C_Madeira%2C_Portugal%2C_2019-05-30%2C_DD_68.jpg/1280px-Mirador_del_Velo_de_Novia%2C_Seixal%2C_Madeira%2C_Portugal%2C_2019-05-30%2C_DD_68.jpg',
  saoVicenteCaves: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Grutas_Sao_Vicente.jpg/1280px-Grutas_Sao_Vicente.jpg',
  chaoRibeira:     'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/Ch%C3%A3o_da_Ribeira%2C_Seixal%2C_Madeira_-_2021-02-07_-_IMG_1746.jpg/1280px-Ch%C3%A3o_da_Ribeira%2C_Seixal%2C_Madeira_-_2021-02-07_-_IMG_1746.jpg',
  achadasTram:     'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c7/Madeira-Porto_Moniz-Achadas_da_Cruz_aerial_tramway_%28teleferico%29-Faja_da_Quebrada_Nova-lower_station-23ASD.jpg/1280px-Madeira-Porto_Moniz-Achadas_da_Cruz_aerial_tramway_%28teleferico%29-Faja_da_Quebrada_Nova-lower_station-23ASD.jpg',
  caldeiraoVerde:  'https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/Levada_do_Caldeir%C3%A3o_Verde%2C_Madeira_-_Aug_2012_-_05.jpg/1280px-Levada_do_Caldeir%C3%A3o_Verde%2C_Madeira_-_Aug_2012_-_05.jpg',
  portoCruz:       'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/View_of_the_eastern_part_of_Porto_da_Cruz._Madeira%2C_Portugal.jpg/1280px-View_of_the_eastern_part_of_Porto_da_Cruz._Madeira%2C_Portugal.jpg',
  ribeiroFrio:     'https://upload.wikimedia.org/wikipedia/commons/thumb/7/76/Madeira_levada_Ribeiro_Frio_Balc%C3%B5es_2016_8.jpg/1280px-Madeira_levada_Ribeiro_Frio_Balc%C3%B5es_2016_8.jpg',
  portoCruzBeach:  'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Beach_of_Porto_da_Cruz%2C_Madeira.jpg/1280px-Beach_of_Porto_da_Cruz%2C_Madeira.jpg',
  saoLourenco:     'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Ponta_de_S%C3%A3o_Louren%C3%A7o_north_north_east.jpg/1280px-Ponta_de_S%C3%A3o_Louren%C3%A7o_north_north_east.jpg',
  prainha:         'https://upload.wikimedia.org/wikipedia/commons/thumb/9/99/Prainha_Beach_%2842402305755%29.jpg/1280px-Prainha_Beach_%2842402305755%29.jpg',
  quintaLorde:     'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/Marina_of_Quinta_do_Lorde._Madeira%2C_Portugal.jpg/1280px-Marina_of_Quinta_do_Lorde._Madeira%2C_Portugal.jpg',
  blandysWine:     'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/Blandy%27s_Wine_Lodge_-_Funchal_02.jpg/1280px-Blandy%27s_Wine_Lodge_-_Funchal_02.jpg',
  penhaAguia:      'https://upload.wikimedia.org/wikipedia/commons/e/eb/Penha_de_%C3%81guia_vista_do_Faial_-_2015-05-23_-_Image_145814.jpg',
  guindasteCoast:  'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/Porto_da_Cruz%2C_Madeira_-_2013-01-11_-_86137657.jpg/1280px-Porto_da_Cruz%2C_Madeira_-_2013-01-11_-_86137657.jpg',
  rabacal:         'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Madeira-Levada_do_Risco_%28path_PR6.1%29-Casa_do_Rabacal-hiking_trail-12ASD.jpg/1280px-Madeira-Levada_do_Risco_%28path_PR6.1%29-Casa_do_Rabacal-hiking_trail-12ASD.jpg',
};

function vibe(id: string, title: string, tag: VibeTag, description: string, emoji: string, photo: string): CatalogItem {
  return { id: `vibe-${id}`, title, kind: 'vibe', zone: 'Funchal', vibeTags: [tag], description, durationH: 0, costTier: 'gratis', difficulty: 'facile', lat: 0, lng: 0, photo, emoji };
}

function poi(
  id: string, title: string, zone: Zone, vibeTags: VibeTag[], description: string,
  durationH: number, costTier: CatalogItem['costTier'], difficulty: CatalogItem['difficulty'],
  lat: number, lng: number, photo: string, emoji?: string,
): CatalogItem {
  return { id, title, kind: 'poi', zone, vibeTags, description, durationH, costTier, difficulty, lat, lng, photo, ...(emoji ? { emoji } : {}) };
}

function meal(
  id: string, title: string, zone: Zone, description: string,
  costTier: CatalogItem['costTier'], lat: number, lng: number, photo?: string, emoji?: string,
): CatalogItem {
  return {
    id, title, kind: 'meal', zone, vibeTags: ['gastronomia'], description,
    durationH: 1.5, costTier, difficulty: 'facile', lat, lng,
    photo: photo ?? PHOTOS.food,
    ...(emoji ? { emoji } : {}),
  };
}

export const VIBES: CatalogItem[] = [
  vibe('trekking',     'Trekking',       'trekking',     'Levadas, sentieri, altopiani vulcanici',   '🥾', PHOTOS.levada),
  vibe('mare',         'Mare',           'mare',         'Piscine naturali, snorkeling, costa',       '🌊', PHOTOS.pools),
  vibe('gusto',        'Gusto',          'gusto',        'Vino Madeira, poncha, mercati',             '🍷', PHOTOS.wine),
  vibe('cultura',      'Cultura',        'cultura',      'Storia, musei, architettura',               '🏛️', PHOTOS.village),
  vibe('relax',        'Relax',          'relax',        'Giardini, terme, pomeriggi lenti',          '🛋️', PHOTOS.garden),
  vibe('avventura',    'Avventura',      'avventura',    'Canyoning, parapendio, adrenalina',         '🪂', PHOTOS.cliff),
  vibe('panorami',     'Panorami',       'panorami',     'Miradouros, scogliere, albe',               '🌄', PHOTOS.sunset),
  vibe('natura',       'Natura',         'natura',       'Foreste, balene, biodiversità',             '🌿', PHOTOS.forest),
  vibe('vita-notturna','Vita notturna',  'vita-notturna','Bar, musica, Funchal by night',             '🌙', PHOTOS.night),
  vibe('gastronomia',  'Gastronomia',    'gastronomia',  'Espetada, pesce fresco, bolo do caco',     '🍽️', PHOTOS.food),
];

/** I 10 topic di interesse, derivati dai vibe — usati nel profilo (rating 1-5). */
export const INTEREST_TOPICS = VIBES.map((v) => ({
  tag: v.vibeTags[0],
  label: v.title,
  emoji: v.emoji ?? '✨',
  hint: v.description,
}));

export const POIS: CatalogItem[] = [
  // ——— FUNCHAL ———
  poi('mercado-lavradores', 'Mercado dos Lavradores', 'Funchal', ['gusto', 'cultura', 'gastronomia'], 'Il mercato storico: frutta esotica, pesce, fiori.', 1.5, '€', 'facile', 32.6478, -16.9035, WM.mercado),
  poi('monte-cable-car', 'Teleferica + Giardini di Monte', 'Funchal', ['panorami', 'relax', 'natura'], 'Salita panoramica e giardino tropicale sopra la città.', 3, '€€€', 'facile', 32.6754, -16.9006, WM.monteGarden),
  poi('carros-de-cesto', 'Carros de Cesto (slittini di vimini)', 'Funchal', ['avventura', 'cultura'], 'La discesa in slittino di vimini, tradizione dal 1850.', 0.5, '€€€', 'facile', 32.6716, -16.9009, WM.carrosCesto),
  poi('zona-velha', 'Zona Velha & Rua de Santa Maria', 'Funchal', ['cultura', 'vita-notturna'], 'Porte dipinte, ristorantini, il cuore vecchio di Funchal.', 2, 'gratis', 'facile', 32.6488, -16.9009, WM.zonaVelha),
  poi('blandys-wine', "Blandy's Wine Lodge", 'Funchal', ['gusto', 'cultura', 'gastronomia'], 'Degustazione di vino Madeira nella cantina storica.', 1.5, '€€', 'facile', 32.6486, -16.9097, WM.blandysWine),
  poi('poncha-bar', 'Giro di poncha in Rua da Carreira', 'Funchal', ['vita-notturna', 'gusto'], "La bevanda dell'isola nei bar storici del centro.", 2, '€', 'facile', 32.6495, -16.9115, 'https://cdn.getyourguide.com/image/format=auto,fit=crop,gravity=auto,quality=60,width=375,height=375,dpr=2/tour_img/ed82f85098a4668318703e09a5dc3114e229d72d2ba16a023a5dabfd55b83bca.jpeg'),
  poi('whale-watching', 'Whale watching in catamarano', 'Funchal', ['natura', 'mare', 'avventura'], "Balene e delfini al largo, avvistamenti tutto l'anno.", 3, '€€€', 'facile', 32.6446, -16.9119, WM.whaleWatch),
  poi('jardim-botanico', 'Giardino Botanico', 'Funchal', ['natura', 'relax'], 'Collezione botanica con vista sulla baia.', 2, '€€', 'facile', 32.6622, -16.8961, WM.jardimBotanico),
  poi('praia-formosa', 'Praia Formosa', 'Funchal', ['mare', 'relax'], 'La spiaggia urbana di Funchal, sassi e oceano vero.', 2.5, 'gratis', 'facile', 32.6359, -16.9498, WM.praiaFormosa),
  poi('nuns-valley', 'Curral das Freiras (Valle delle Monache)', 'Funchal', ['panorami', 'cultura'], 'Il villaggio nel cratere, vista dal Miradouro Eira do Serrado.', 3, '€', 'facile', 32.7206, -16.9703, WM.curralFreiras),
  poi('parque-de-santa-catarina', 'Parque de Santa Catarina', 'Funchal', ['relax', 'panorami'], 'Grande parco cittadino con laghetto e vista splendida sul porto.', 1, 'gratis', 'facile', 32.6458, -16.9158, WM.santaCatarina, '🌳'),
  poi('fortaleza-do-pico', 'Fortaleza do Pico', 'Funchal', ['cultura', 'panorami'], 'Antica fortezza con vista panoramica sulla baia di Funchal.', 1, 'gratis', 'facile', 32.6511, -16.9153, WM.fortalezaPico, '🏰'),
  poi('vespas-club', 'Vespas Club', 'Funchal', ['vita-notturna'], 'Uno dei club più iconici e longevi di Funchal per la vita notturna.', 4, '€€', 'facile', 32.644, -16.915, 'https://visit.funchal.pt/wp-content/uploads/2021/04/vespas3-1.jpg', '🕺'),

  // ——— SUD-OVEST ———
  poi('cabo-girao', 'Cabo Girão Skywalk', 'Sud-Ovest', ['panorami', 'avventura'], "La piattaforma di vetro sulla scogliera più alta d'Europa.", 1, 'gratis', 'facile', 32.6557, -17.0053, WM.caboGirao),
  poi('camara-lobos', 'Câmara de Lobos', 'Sud-Ovest', ['cultura', 'gusto'], 'Il villaggio di pescatori dipinto da Churchill.', 1.5, 'gratis', 'facile', 32.6502, -16.9777, WM.camaraLobos),
  poi('ponta-do-sol', 'Ponta do Sol al tramonto', 'Sud-Ovest', ['relax', 'panorami', 'mare'], "Il punto più soleggiato dell'isola, tramonto dal molo.", 2, 'gratis', 'facile', 32.6789, -17.1009, WM.pontaDoSol),
  poi('madalena-mar', 'Madalena do Mar — banane e mare', 'Sud-Ovest', ['mare', 'relax'], 'Spiaggia tranquilla tra le piantagioni di banane.', 2, 'gratis', 'facile', 32.7022, -17.1303, WM.madalenaMar),
  poi('calheta-beach', 'Spiaggia di Calheta', 'Sud-Ovest', ['mare', 'relax'], 'Sabbia dorata, mare calmo, beach bar.', 3, 'gratis', 'facile', 32.7176, -17.1717, WM.calheta),
  poi('levada-25-fontes', 'Levada das 25 Fontes', 'Sud-Ovest', ['trekking', 'natura'], 'Cascate, foresta laurisilva, riflessioni nell\'acqua.', 4, 'gratis', 'medio', 32.7626, -17.1289, WM.fontes25),
  poi('paul-do-mar', 'Paul do Mar & Jardim do Mar', 'Sud-Ovest', ['mare', 'avventura'], 'Spot surf leggendari e villaggi fuori dal tempo.', 2, 'gratis', 'facile', 32.7589, -17.2308, WM.paulDoMar),
  poi('paragliding-arco', 'Parapendio ad Arco da Calheta', 'Sud-Ovest', ['avventura', 'panorami'], 'Volo in tandem sopra la costa sud-ovest.', 2, '€€€', 'medio', 32.7281, -17.1497, WM.paragliding, '🪂'),

  // ——— NORD-OVEST ———
  poi('porto-moniz', 'Piscine naturali di Porto Moniz', 'Nord-Ovest', ['mare', 'natura'], 'Piscine vulcaniche scavate nella lava, oceano che entra.', 2, '€', 'facile', 32.8668, -17.1665, WM.portoMoniz, '🏊'),
  poi('fanal', 'Foresta di Fanal', 'Nord-Ovest', ['natura', 'panorami', 'relax'], 'Alberi di alloro centenari nella nebbia. Surreale.', 1.5, 'gratis', 'facile', 32.8088, -17.1469, WM.fanal),
  poi('seixal-beach', 'Spiaggia nera di Seixal', 'Nord-Ovest', ['mare', 'panorami'], 'Sabbia vulcanica nera, palme e scogliere verdi.', 2, 'gratis', 'facile', 32.8252, -17.1078, WM.seixal),
  poi('veu-da-noiva', 'Miradouro Véu da Noiva', 'Nord-Ovest', ['panorami'], 'La cascata "velo da sposa" che cade in mare.', 0.5, 'gratis', 'facile', 32.8312, -17.0834, WM.veuNoiva),
  poi('sao-vicente-caves', 'Grotte di São Vicente', 'Nord-Ovest', ['natura', 'cultura'], 'Tunnel lavici percorribili, 890.000 anni di storia.', 1.5, '€€', 'facile', 32.7967, -17.0443, WM.saoVicenteCaves, '🦇'),
  poi('levada-moinho', 'Levada do Moinho', 'Nord-Ovest', ['trekking', 'natura'], 'Sentiero pianeggiante tra cascate e boschi a Ponta do Sol.', 3, 'gratis', 'facile', 32.6953, -17.0867, WM.levadaMoinho),
  poi('chao-da-ribeira', 'Chão da Ribeira', 'Nord-Ovest', ['natura', 'relax'], 'La valle segreta di Seixal, picnic tra i boschi.', 2, 'gratis', 'facile', 32.8086, -17.1106, WM.chaoRibeira),
  poi('achadas-cable-car', 'Teleférico das Achadas da Cruz', 'Nord-Ovest', ['avventura', 'panorami'], 'Funivia ripidissima verso un isolato villaggio agricolo sul mare.', 1, '€', 'facile', 32.8519, -17.2103, WM.achadasTram, '🚡'),

  // ——— NORD-EST ———
  poi('santana-houses', 'Case tradizionali di Santana', 'Nord-Est', ['cultura'], 'Le casette triangolari col tetto di paglia.', 1, '€', 'facile', 32.8073, -16.8853, WM.santanaHouses),
  poi('caldeirao-verde', 'Levada do Caldeirão Verde', 'Nord-Est', ['trekking', 'natura', 'avventura'], 'Tunnel scavati a mano e cascata finale in un anfiteatro verde.', 5, 'gratis', 'duro', 32.7916, -16.9011, WM.caldeiraoVerde),
  poi('faial-penha', 'Penha de Águia (Rocca dell\'Aquila)', 'Nord-Est', ['panorami', 'trekking'], 'Il monolite che domina Faial, salita ripida e vista totale.', 4, 'gratis', 'duro', 32.7917, -16.8569, WM.penhaAguia),
  poi('porto-da-cruz', 'Porto da Cruz & distilleria di rum', 'Nord-Est', ['gusto', 'mare', 'cultura'], 'Engenhos do Norte: rum agricolo e onde atlantiche.', 2, '€', 'facile', 32.7728, -16.8264, WM.portoCruz),
  poi('ribeiro-frio', 'Ribeiro Frio → Balcões', 'Nord-Est', ['trekking', 'panorami', 'natura'], 'Passeggiata facile al balcone naturale sulla valle.', 1.5, 'gratis', 'facile', 32.7353, -16.8869, WM.ribeiroFrio),
  poi('guindaste', 'Miradouro do Guindaste', 'Nord-Est', ['panorami', 'mare'], 'Piattaforma sull\'oceano per foto al livello delle onde.', 0.5, 'gratis', 'facile', 32.7864, -16.8242, WM.guindasteCoast),
  poi('miradouro-da-portela', 'Miradouro da Portela', 'Nord-Est', ['panorami'], 'Vista iconica sulla Penha de Águia e sul villaggio di Porto da Cruz.', 0.5, 'gratis', 'facile', 32.7475, -16.8253, WM.portela, '🦅'),
  poi('levada-do-rei', 'Levada do Rei', 'Nord-Est', ['trekking', 'natura'], 'Sentiero nella foresta laurissilva primaria perfettamente conservata.', 4, 'gratis', 'medio', 32.8333, -16.9, WM.levadaRei, '👑'),
  poi('porto-da-cruz-surf', 'Surf em Porto da Cruz', 'Nord-Est', ['avventura', 'mare'], 'Uno dei migliori spot per imparare a fare surf in uno scenario mozzafiato.', 3, '€€', 'medio', 32.7725, -16.8289, WM.portoCruzBeach, '🏄'),

  // ——— EST-PENISOLA ———
  poi('sao-lourenco', 'Ponta de São Lourenço', 'Est-Penisola', ['trekking', 'panorami', 'natura'], 'Il trekking sulla penisola lunare: rocce rosse e oceano.', 3.5, 'gratis', 'medio', 32.7444, -16.7081, WM.saoLourenco),
  poi('canical-whale', 'Museo della Balena a Caniçal', 'Est-Penisola', ['cultura', 'natura'], "La storia baleniera dell'isola, museo moderno.", 1.5, '€€', 'facile', 32.7383, -16.7367, 'https://madeiralovers.com/wp-content/uploads/2026/04/visitare-museo-balena-canical.jpg'),
  poi('prainha', 'Prainha do Caniçal', 'Est-Penisola', ['mare', 'relax'], "L'unica spiaggia di sabbia naturale nera dell'isola.", 2, 'gratis', 'facile', 32.7406, -16.7194, WM.prainha),
  poi('machico', 'Machico — la prima città', 'Est-Penisola', ['cultura', 'mare'], 'Dove sbarcarono gli scopritori nel 1419. Spiaggia dorata.', 2, 'gratis', 'facile', 32.7158, -16.7672, WM.machico),
  poi('quinta-lorde', 'Marina Quinta do Lorde', 'Est-Penisola', ['relax', 'mare'], 'Aperitivo in marina ai piedi della penisola.', 1.5, '€€', 'facile', 32.7414, -16.7128, WM.quintaLorde),

  // ——— MONTAGNA-CENTRALE ———
  poi('pico-arieiro-alba', 'Alba al Pico do Arieiro', 'Montagna-Centrale', ['panorami', 'avventura'], 'Sopra le nuvole alle 6 del mattino. Indimenticabile.', 3, 'gratis', 'facile', 32.7357, -16.9286, WM.picoArieiro),
  poi('arieiro-ruivo', 'Traversata Arieiro → Pico Ruivo', 'Montagna-Centrale', ['trekking', 'avventura', 'panorami'], 'IL trekking di Madeira: creste, tunnel, scale nel cielo.', 6, 'gratis', 'duro', 32.7457, -16.9419, WM.picoRuivo),
  poi('pico-ruivo-achada', 'Pico Ruivo da Achada do Teixeira', 'Montagna-Centrale', ['trekking', 'panorami'], 'La via breve alla vetta più alta (1862m).', 2.5, 'gratis', 'medio', 32.7592, -16.9292, WM.picoRuivo),
  poi('paul-serra', 'Paul da Serra & Bica da Cana', 'Montagna-Centrale', ['panorami', 'natura'], "L'altopiano sopra le nuvole, mucche e silenzio.", 1.5, 'gratis', 'facile', 32.7553, -17.0531, WM.paulDaSerra),
  poi('levada-rabacas', 'Levada do Alecrim — Lagoa do Vento', 'Montagna-Centrale', ['trekking', 'natura'], 'Cascata nascosta in una conca di felci.', 4, 'gratis', 'medio', 32.7531, -17.1297, WM.rabacal),
  poi('miradouro-da-encumeada', 'Miradouro da Encumeada', 'Montagna-Centrale', ['panorami'], 'Passo che offre viste simultanee sulle coste nord e sud dell\'isola.', 0.5, 'gratis', 'facile', 32.7533, -17.0189, WM.encumeada, '⛰️'),
  poi('pico-grande-hike', 'Pico Grande', 'Montagna-Centrale', ['trekking', 'panorami'], 'Impegnativa escursione verso una vetta isolata con vista a 360° sull\'isola.', 6, 'gratis', 'duro', 32.7167, -16.9833, WM.picoGrande, '🧗'),
  poi('rally-vinho-madeira', 'Rally Vinho da Madeira', 'Montagna-Centrale', ['avventura', 'cultura'], 'Celebre gara automobilistica sulle strade tortuose dell\'isola.', 4, 'gratis', 'facile', 32.73, -16.95, WM.rally, '🏎️'),

  // ——— MEALS ———
  // Funchal
  meal('lunch-funchal', 'Pranzo al Mercado — pesce alla griglia', 'Funchal', 'Banco del pesce: scelta al mattino, griglia a pranzo.', '€€', 32.6478, -16.9035),
  meal('restaurante-atlantic-funchal', 'Restaurante Atlantic', 'Funchal', 'Cucina di mare raffinata con vista sulla baia di Funchal.', '€€€', 32.645, -16.915, WM.atlanticRest, '🌊'),
  // Sud-Ovest
  meal('lunch-sud-ovest', 'Espetada a Câmara de Lobos', 'Sud-Ovest', 'Spiedone di manzo all\'alloro + bolo do caco.', '€€', 32.6502, -16.9777),
  meal('restaurante-poita-main', 'Restaurante Poita', 'Sud-Ovest', 'Cucina di mare autentica a pochi metri dall\'oceano a Madalena do Mar.', '€€', 32.6931, -17.1333, WM.poita, '🐟'),
  meal('restaurante-arco-da-calheta', 'Restaurante Arco da Calheta', 'Sud-Ovest', 'Splendida vista sulla valle di Calheta, piatti regionali ben curati.', '€€', 32.7111, -17.15, WM.arcoRestaurant, '🍷'),
  // Nord-Ovest
  meal('restaurante-virgilio', 'Restaurante Virgilio', 'Nord-Ovest', 'Ottimo picadinho e piatti tradizionali in un ambiente accogliente a São Vicente.', '€€', 32.8, -17.04, WM.virgilioRest, '🥘'),
  // Nord-Est
  meal('lunch-nord-est', 'Quinta do Furão — vista e sapori', 'Nord-Est', 'Cucina madeirense con vigna sull\'oceano.', '€€€', 32.8158, -16.8908),
  meal('casa-de-palha-restaurant', 'Casa de Palha', 'Nord-Est', 'Ristorante in una casa tradizionale di Santana, atmosfera unica e cibo genuino.', '€€', 32.805, -16.8833, WM.casaPalha, '🌾'),
  // Est-Penisola
  meal('lunch-est', 'Pesce a Machico', 'Est-Penisola', 'Lapas (patelle) grigliate e vino verde.', '€€', 32.7158, -16.7672),
  // Montagna-Centrale
  meal('restaurante-abrigo-do-pastor', 'Abrigo do Pastor', 'Montagna-Centrale', 'Rifugio di montagna celebre per cacciagione e carni alla brace.', '€€', 32.715, -16.8667, WM.abrigoPastor, '🦌'),
];

export const CATALOG: CatalogItem[] = [...VIBES, ...POIS];
