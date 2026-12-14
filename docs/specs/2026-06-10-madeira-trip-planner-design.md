# Madeira Trip Planner — Design Spec

**Data:** 2026-06-10
**Autore:** Federico D'Orsi (+ Claude)
**Stato:** approvato, pronto per implementation plan

## 1. Problema e obiettivo

Un gruppo di amici va a Madeira quest'estate. Vogliono uno strumento che:
1. raccolga preferenze, vincoli e aspettative di **tutti** i viaggiatori,
2. lo faccia in modo divertente, con un'interfaccia **swipe stile Tinder** su una ricerca approfondita di cosa fare a Madeira,
3. **incroci** i gusti di tutti e generi un **piano della settimana** equo e logisticamente sensato.

Successo = il gruppo apre l'app, ognuno swipa dal proprio telefono, e ottiene un itinerario settimanale che nessuno trova "imposto", organizzato per zona così non si vive in auto.

## 2. Decisioni di design (brainstorm 2026-06-10)

| # | Tema | Scelta |
|---|------|--------|
| 1 | Modello di raccolta | **Cloud** — ognuno swipa sul proprio telefono, voti raccolti su backend condiviso |
| 2 | Grana delle card | **Due stadi** — prima card "vibe"/interessi, poi POI filtrati per i vibe piaciuti. In **sessione unica** di swipe |
| 3 | Intake per-persona | 6 campi: **Ritmo/energia, Budget, Fitness, Must-do, No-assoluti/paure, Cibo/dieta** |
| 3b | Config a livello viaggio | Date (→ n. giorni), n. auto. Gruppo = **N variabile** |
| 4 | Catalogo | **Curato + aggiungibile** — ~60-80 POI + ~10 vibe, taggati per zona. Il gruppo può aggiungere card custom |
| 5 | Motore di matching | **Equo/bilanciato** — parte dai più votati ma garantisce a ognuno i suoi top |
| 6 | Output | **Blocchi morbidi + editabile** — mattina/pranzo/pomeriggio/sera, drag/sostituisci/blocca, mappa del giorno, trasparenza del match |
| 7 | Stack | **React + Airtable** + proxy serverless su Vercel per proteggere la API key |

## 3. Modello dati (Airtable, base "Madeira Trip")

### Tabella `Trips`
- `name` (text)
- `start_date`, `end_date` (date) → `num_days` derivato
- `num_cars` (number)
- `invite_code` (text, unico) — usato nel link
- `status` (single select: `collecting` / `planned`)

### Tabella `Travelers`
- `name` (text)
- `trip` (link → Trips)
- `pace` (single select: `chill` / `medio` / `pieno`)
- `budget_tier` (single select: `€` / `€€` / `€€€`)
- `fitness` (single select: `basso` / `medio` / `alto`)
- `must_do` (long text)
- `no_go` (long text / multi-tag)
- `food` (multi select: `pesce` / `veg` / `no-restr` / allergie note in long text)
- `done_voting` (checkbox)

### Tabella `Catalog`
- `title` (text)
- `kind` (single select: `vibe` / `poi`)
- `zone` (single select: `Funchal` / `Sud-Ovest` / `Nord-Ovest` / `Nord-Est` / `Est-Penisola` / `Montagna-Centrale`)
- `vibe_tags` (multi select: trekking, mare, gusto, cultura, relax, avventura, panorami, natura, vita-notturna, gastronomia) — per filtrare lo stadio 2
- `duration_h` (number)
- `cost_tier` (single select: `gratis` / `€` / `€€` / `€€€`)
- `difficulty` (single select: `facile` / `medio` / `duro`)
- `season` (multi select mesi / text)
- `lat`, `lng` (number) — per la mappa Leaflet
- `photo` (attachment / url)
- `added_by` (link → Travelers, nullable) — per le card custom

### Tabella `Votes`
- `traveler` (link → Travelers)
- `item` (link → Catalog)
- `value` (single select: `like` / `skip`)
- `stage` (single select: `1-vibe` / `2-poi`)

## 4. Flusso utente

1. **Setup** (organizzatore): crea Trip, imposta date + n. auto → ottiene link con `invite_code`.
2. **Join**: apri link → scrivi nome → crea Traveler (gestione nomi duplicati: scegli da lista esistente o crea nuovo).
3. **Profilo**: compila i 6 campi (~30s).
4. **Swipe** (sessione unica): pila di card → prima i ~10 vibe, poi i POI con `vibe_tags` che hai likato. Barra di avanzamento. Card `➕ aggiungi posto` scrive una nuova riga in `Catalog` taggata zona/vibe.
5. **Lobby**: dashboard live (polling) di chi ha `done_voting`. Bottone **Genera piano** per l'organizzatore.
6. **Piano**: vista giorni a blocchi, editabile, con mappa e provenienza. Bottone **Rigenera**.

## 5. Il motore di matching (`/api/generatePlan`)

Modulo TS puro, deterministico dati gli stessi voti. Tre fasi.

### Fase A — Punteggio di gruppo
Per ogni POI:
- `score = conteggio dei like` tra tutti i Travelers.
- **Veto**: se ≥1 Traveler ha quel posto nei `no_go` → escluso, sempre.
- **Must-do**: i posti nei `must_do` di qualcuno → forzati dentro (flag `must_do_by`).
- **Fitness**: POI con `difficulty = duro` e ≥1 Traveler `fitness = basso` → resta ma marchiato `optional = true` ("salta se stanchi").
- **Budget**: `cost_tier` mostrato sempre; se supera il budget mediano del gruppo → piccola penalità al punteggio (soft, non taglia).

### Fase B — Passata di equità
- Per ogni Traveler calcola i suoi **top-3 POI** (quelli che ha likato, ordinati per `score` di gruppo decrescente come tie-break, poi per ordine di swipe).
- **Garanzia**: ogni Traveler ottiene **almeno 1** dei suoi top-3 nel piano (target 2 se i giorni lo permettono). Se mancano, il motore inserisce il preferito mancante a più alto punteggio scambiandolo col riempitivo a punteggio più basso non bloccato.

### Fase C — Montaggio in giorni
- Raggruppa i POI selezionati per `zone`.
- **Carico/giorno** dal `pace` mediano: `chill`≈2 · `medio`≈3 · `pieno`≈4 attività (+ slot pasti).
- Assegna ~1 zona per giorno; ordina i giorni per minimizzare gli spostamenti tra zone adiacenti.
- **Pasti**: inserisce un pranzo (e cena dove sensato) coerente con `food` del gruppo, vicino alle attività del giorno.
- Ogni voce porta `provenance`: chi l'ha votata + eventuale `must_do_by`.

### Output (shape)
```ts
type Plan = {
  days: Array<{
    dayIndex: number;
    zone: Zone;
    blocks: Array<{
      slot: 'mattina' | 'pranzo' | 'pomeriggio' | 'sera';
      item: CatalogItem;
      provenance: { likedBy: string[]; mustDoBy?: string };
      optional?: boolean;
    }>;
  }>;
  bonus: CatalogItem[]; // vincitori non incastrati, "se avanza tempo"
};
```

### Casi limite
- **Troppi vincitori / pochi giorni** → tieni i migliori per score+equità, il resto va in `bonus`.
- **Troppi giorni / poca roba in zona** → giorno relax/esplora Funchal libero.
- **Gruppo da 1** → fairness banale, solo le sue preferenze.

## 6. Architettura tecnica

- **Frontend**: React + Vite, mobile-first PWA. Swipe via `framer-motion`. Routing `react-router`. Mappa **Leaflet + OpenStreetMap** (gratis, no key) → usa `lat`/`lng` del catalogo.
- **Serverless** (Vercel `/api/*`) come **proxy verso Airtable** (la API key resta server-side):
  - `POST /api/join` — crea/seleziona Traveler.
  - `POST /api/saveProfile` — salva i 6 campi.
  - `POST /api/saveVote` — scrive un voto (batch + debounce lato client per il rate-limit 5 req/s).
  - `GET /api/getTripState` — trip + travelers + stato voti (per lobby polling).
  - `GET /api/catalog` — catalogo del trip.
  - `POST /api/addPlace` — card custom.
  - `POST /api/generatePlan` — esegue il motore, ritorna `Plan`.
  - `POST /api/savePlan` — persiste il piano editato.
- **DB**: Airtable (4 tabelle sopra).
- **Deploy**: Vercel via `git push`.

### Gestione errori
- Nomi duplicati al join → scegli da lista o crea nuovo.
- Join dopo il piano generato → consenti **Rigenera**.
- Swipe offline → coda locale (localStorage) + retry on reconnect.
- Rate-limit Airtable (5 req/s) → batch dei voti + debounce.
- Zona senza POI selezionati → saltata nel montaggio.

## 7. Strategia di test
- **Unit test sul motore** (deterministico) con un viaggio-fixture: 4 Travelers finti + voti noti. Asserzioni:
  - un POI vetato non compare mai;
  - ogni `must_do` compare;
  - ogni Traveler ha ≥1 dei suoi top-3;
  - nessun giorno supera il carico del `pace` mediano;
  - i POI di un giorno appartengono tutti alla stessa `zone` (salvo bonus).
- **Manuale**: flusso swipe sul telefono reale, deploy preview Vercel.

## 8. Contenuto (catalogo Madeira)
Durante il build: ricerca approfondita su Madeira → JSON curato di ~60-80 POI + ~10 vibe, ogni record con zona, durata, costo, difficoltà, stagione, lat/lng, foto. Import in Airtable. Card custom estendono la stessa tabella.

## 9. Fuori scope (v1, YAGNI)
- Account/password reali (basta link + nome).
- Realtime vero (basta polling).
- API live di terze parti (catalogo curato).
- Campi intake mattiniero/nottambulo e "giorni di stacco" (il `pace` li copre).
- Booking/prenotazioni, costi reali, meteo live.
