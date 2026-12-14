<h1 align="center">Madeira, two trip tools</h1>

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/hero-dark.svg">
  <img src="docs/img/hero-light.svg" alt="Six people, one fair plan: a group trip decided by swiping, plus a hiking planner that says if a trail works today." width="100%">
</picture>
</p>

<p align="center"><b>A group trip decided by swiping, and a hiking planner that says whether a trail is doable on a given day. Both built for a real week in Madeira in August 2026.</b></p>

<p align="center">
  <img src="docs/img/madeira-flow.gif" alt="A traveller swipes through activity cards, then the generated day-by-day plan appears, then the shareable trip page" width="360">
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/stats-dark.svg">
  <img src="docs/img/stats-light.svg" alt="51 places in the catalogue, 11 engine unit tests, 6 areas of the island, 8 hiking trails." width="100%">
</picture>

| App | The question it answers | Where |
|---|---|---|
| **Group trip planner** | Six people want different things: what does a plan look like that none of them feels was imposed? | this folder (repository root) |
| **Hiking planner** | Can I do this trail on this day, and by when must I book the permit? | [`hiking-planner/`](hiking-planner) |

## 1. Group trip planner

### The idea

Planning a week with a group of friends usually ends one of two ways: one person decides for everyone, or the group chat goes in circles. I built this for a real trip to Madeira in August 2026. Each person spends two minutes on their phone, and the plan comes out of everybody's votes, with every item saying *who* wanted it.

### How it works

1. **Join** from a link and pick your name. No accounts, no passwords.
2. **Profile** in 30 seconds: pace, fitness, budget, food, interests from 1 to 5.
3. **Swipe** the places that fit your interests: ❤️ like · ✕ skip · ⭐ must-do (always in) · 🚫 veto (never in).
4. **Lobby**: see who has finished; the organiser generates the plan.
5. **Plan**: days in soft blocks (morning, lunch, afternoon, evening), one area of the island per day so nobody lives in the car, drag to reorder, share as a single page.

### The fair engine

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/how-it-works-dark.svg">
  <img src="docs/img/how-it-works-light.svg" alt="Votes (like, must-do, veto) go through a pure deterministic engine into a plan where each item says who wanted it; the model only writes the day narrative. Data in localStorage by default, Airtable with VITE_DATA_MODE=api." width="100%">
</picture>

A pure, deterministic TypeScript module (`src/engine/generatePlan.ts`), with 11 unit tests:

- **One veto is enough** to keep a place out.
- **Must-dos always go in.**
- **Fairness pass**: everyone finds at least one of their top three in the plan (two when there are enough days).
- **Daily load** follows the group's median pace (relaxed ≈ 2 activities, balanced ≈ 3, full ≈ 4).
- **Fitness**: a hard hike with a low-fitness traveller becomes "optional" instead of disappearing.

<table>
  <tr>
    <td width="33%"><img src="docs/img/madeira-lobby.png" alt="Lobby: five of six travellers have voted"></td>
    <td width="33%"><img src="docs/img/madeira-plan.png" alt="Plan: the first day in Funchal, each block showing who liked it"></td>
    <td width="33%"><img src="docs/img/madeira-hiking.png" alt="Hiking: trails ranked by fit for the group, with status, summit weather and permits"></td>
  </tr>
</table>

### Design choices

- **The engine decides, the model only writes.** An optional AI step adds a short narrative for each day and practical tips; it never picks or removes activities.
- **Zero setup demo.** Without configuration the app keeps everything in `localStorage`, so it runs on a laptop in one command. With `VITE_DATA_MODE=api` the same screens talk to Vercel functions backed by Airtable, and the keys never leave the server.
- **Hiking inside the group app.** A trail tab ranks trails by fit for the group, with live status, summit forecast and a booking reminder. The standalone version, with the full feasibility score and a Claude itinerary, is the second app below.
- **A curated catalogue in code** (51 places and 10 restaurants across six areas of the island), plus places the group adds itself.

The interface is in Italian, the language of the group. The design spec written before building is in [`docs/specs/`](docs/specs) and the design system in [`DESIGN.md`](DESIGN.md).

## 2. Hiking planner

<p align="center">
  <img src="hiking-planner/docs/screens/01-explore.png" alt="Explore: trail cards with status, summit temperature, permit price and a booking deadline message." width="23%">
  <img src="hiking-planner/docs/screens/02-trail-detail.png" alt="Trail detail: distance, duration, climb, status, summit forecast and nearby places." width="23%">
  <img src="hiking-planner/docs/screens/03-planner.png" alt="Planner form: dates, fitness level, regions, hours per day, base." width="23%">
  <img src="hiking-planner/docs/screens/04-itinerary.png" alt="Generated itinerary, one card per day with a timeline." width="23%">
</p>

Hiking in Madeira is a logistics problem: the best trails need a permit that sells out days ahead, closures follow fire season, and the weather at the summit is not the weather on the coast. For each trail and date the app gathers the summit forecast, the trail status, the permit situation and what is open near the trailhead, turns them into a 0 to 100 feasibility score with the blockers spelled out, and can ask Claude for a multi-day itinerary from that context. Every number that is an estimate says so on screen.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="hiking-planner/assets/stats-dark.svg">
  <img src="hiking-planner/assets/stats-light.svg" alt="Eight trails, four data sources, a zero to one hundred score, two screens." width="100%">
</picture>

The full write-up, with the engine diagram, the five design choices and the honest limits, is in [`hiking-planner/README.md`](hiking-planner/README.md). The screenshots use stubbed data (flat-colour images, a synthetic forecast); the layout and the flow are the real ones.

## Architecture and technology

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/zoom-dark.svg">
  <img src="docs/img/zoom-light.svg" alt="Three zoom levels: context (traveller, trip planner, open data), containers (browser, engine, functions, data), components (veto and must-do, fairness pass, daily load, fitness check)." width="100%">
</picture>

<img src="docs/img/architecture.svg" alt="Both apps: a React browser app, a pure engine, and Vercel functions that reach Airtable, a language model or the park service." width="100%">

| Layer | Group trip planner | Hiking planner |
|---|---|---|
| Front end | React 18, Vite, TypeScript, Tailwind, framer-motion (swipe), Leaflet | React 19, Vite, TypeScript, Tailwind, framer-motion, Leaflet |
| Decision logic | `src/engine/generatePlan.ts`: pure, deterministic, 11 unit tests (Vitest) | `src/engine/`: feasibility score from weather, status, permits and amenities |
| Back end | Vercel serverless functions in `api/` | Three Vercel functions in `hiking-planner/api/` |
| Data | `localStorage` by default; Airtable (`Trips`, `Travelers`, `Votes`, `Catalog`) with `VITE_DATA_MODE=api` | no database; open data read live, curated trails in code |
| AI | optional day narrative through a chat-completions endpoint; it never picks or removes activities | itinerary from Claude, server side, from an assembled fact sheet |
| External data | Open-Meteo, OpenStreetMap, regional parks service | Open-Meteo, OpenStreetMap, parks service page, a seasonal permit estimate |

Two rules hold in both apps. The deterministic code decides and the model only writes, and keys stay on the server. Written with **Claude Code** under my direction: a spec first, then the code.

### Repository map

| Path | What |
|---|---|
| `src/screens/`, `src/ui/` | the group app's screens: join, profile, swipe, lobby, plan, map, share, hiking |
| `src/engine/` | the plan engine and its tests, plus the hiking helpers used inside the group app |
| `src/data/` | the curated catalogue (51 places, 10 restaurants), the trails and the local store |
| `api/` | Vercel functions behind `VITE_DATA_MODE=api` |
| `docs/specs/`, `DESIGN.md` | the design spec written before building and the design system |
| `hiking-planner/` | the second app, with its own `package.json`, `api/` and README |

### Run it

```bash
npm install
npm run dev   # group planner, http://localhost:3000, demo data in localStorage
npm test      # engine tests

cd hiking-planner
npm install
npm run dev   # hiking planner; the itinerary needs ANTHROPIC_API_KEY in the function environment
```

For the shared version of the group app: an Airtable base with `Trips`, `Travelers`, `Votes` and `Catalog`, then `AIRTABLE_API_KEY`, `AIRTABLE_BASE_ID` and `VITE_DATA_MODE=api` on Vercel. The interface is in Italian, the language of the group.

<p align="center"><sub>Personal project by Federico Luigi D'Orsi · the names in the screenshots are made up · no live demo is linked on purpose</sub></p>
