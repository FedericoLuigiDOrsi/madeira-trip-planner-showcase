<p align="center">
  <picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg">
  <img src="assets/hero-light.svg" alt="Four sources (Open-Meteo, trail status, permit slots, OpenStreetMap) feed a 0 to 100 feasibility score, which feeds a Claude itinerary." width="100%">
</picture>
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-0D0D0D?style=flat-square">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-0D0D0D?style=flat-square">
  <img alt="Tailwind" src="https://img.shields.io/badge/Tailwind-3-0D0D0D?style=flat-square">
  <img alt="Claude API" src="https://img.shields.io/badge/Claude_API-server_side-CC0000?style=flat-square">
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-functions-0D0D0D?style=flat-square">
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/stats-dark.svg">
  <img src="assets/stats-light.svg" alt="Eight trails, four data sources, a zero to one hundred score, two screens." width="100%">
</picture>

## 🧭 Abstract

Hiking in Madeira is a logistics problem: the best trails need a permit that sells out days ahead, closures follow fire season, and the weather at the summit is not the weather on the coast. This app answers one question: **can I do this trail on this day, and by when must I book?**

For each trail and date it gathers the summit forecast, the trail status, the permit situation and what is open near the trailhead, turns them into a 0 to 100 feasibility score with the blockers spelled out, and can ask Claude to lay out a multi-day itinerary from that context. Every number that is an estimate says so on screen.

## 📱 The app

<p align="center">
  <img src="docs/screens/01-explore.png" alt="Explore: trail cards with status, summit temperature, permit price and a booking deadline message." width="23%">
  <img src="docs/screens/02-trail-detail.png" alt="Trail detail: distance, duration, climb, status, summit forecast and nearby places." width="23%">
  <img src="docs/screens/03-planner.png" alt="Planner form: dates, fitness level, regions, hours per day, base." width="23%">
  <img src="docs/screens/04-itinerary.png" alt="Generated itinerary, one card per day with a timeline." width="23%">
</p>

1. **Explore.** Pick a date; every trail card shows status, summit temperature, permit price and a deadline such as "too late, this trail sells out 3 days before".
2. **Trail detail.** Numbers, summit forecast, status and where to park or eat near the start.
3. **Planner.** Dates, fitness, regions, hours per day, base.
4. **Itinerary.** One card per day, rest days included, with a timeline and the list of what could not be verified.

> The screenshots are taken with data stubbed for the sandbox: flat-colour images instead of photos, a synthetic forecast, and example itinerary text. The layout and the flow are the real ones; the weather and the narrative are not. They are regenerated with a Playwright script, not drawn by hand.

## 🗺️ The engine

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/fig-engine-dark.svg">
  <img src="assets/fig-engine-light.svg" alt="The browser gathers weather and nearby places, two server functions provide status and permit slots, a feasibility score is computed, then generateItinerary asks Claude." width="100%">
</picture>

The feasibility score starts at 100 and loses points: a closed trail or no permits left removes everything, unsafe weather removes 60, poor weather 30, fewer than 10 permits left 20, unknown status 10. Each penalty adds a plain-language blocker, and every estimate adds a line to an "unverified" list that is shown to the user and passed to the model.

## 🧩 Five design choices

1. **Say what is estimated.** Each source returns where its data came from (`ifcn`, `heuristic`, `mock`, `osm`), and the interface shows it. A fallback is never presented as a measurement.
2. **Fallback instead of failure.** If Open-Meteo, Overpass or a function is down, the card still renders with a marked estimate.
3. **The key stays on the server.** The browser never sees the Claude key; only `api/generateItinerary.ts` does.
4. **The model gets facts, not a blank page.** The itinerary prompt receives the assembled context (forecast, status, slots, deadline, score, unverified list), so it plans on data instead of inventing conditions.
5. **A deadline, not just a status.** The most useful output is "book by this date": the permit sell-out lead time subtracted from the hike date.

## ⚠️ Honest limits

- **Permit slots are an estimate.** SIMplifica has no public availability API, so `api/permitSlots.ts` computes a seasonal fill rate. The app links to the official booking page.
- **Trail status is crude.** `api/trailStatus.ts` reads the IFCN page and looks for the Portuguese words for "closed" anywhere in it; it does not parse the trail table, so a closure of another trail can mark every trail closed. It needs a proper parser before anyone relies on it.
- **Amenities fall back to invented entries** when Overpass returns nothing, labelled as estimated.
- **No tests yet.** The engine is plain functions and easy to test; that is the next step.

## 🗂️ Repository map

| Folder | What |
|---|---|
| `src/screens/` | Explore, trail card and detail, planner |
| `src/engine/` | weather, status, amenities, urgency, context assembly and score |
| `src/data/trails.ts` | the 8 curated trails and their permit data |
| `api/` | three Vercel functions: status, permit slots, itinerary (Claude) |
| `assets/` | generators of the pictures in this README (`make_assets.py`, `kit.py`) |
| `docs/screens/` | the screenshots |

Run it: `npm install && npm run dev`. The itinerary needs `ANTHROPIC_API_KEY` in the environment of the function (never in the repo). Redraw the pictures: `python3 assets/make_assets.py`.

## About this repository

A personal project built to plan a trip and to learn how to combine live data with a language model without letting the model make up the conditions. It is a prototype, not a product.
