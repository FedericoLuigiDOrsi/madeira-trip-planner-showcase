<h1 align="center">🌋 Madeira Trip Planner</h1>

<p align="center"><b>A group trip decided by swiping: everyone votes on their own phone, and a fair engine turns the votes into a week-long plan that nobody feels was imposed on them.</b></p>

<p align="center">
  <img src="docs/img/madeira-flow.gif" alt="A traveller swipes through activity cards, then the generated day-by-day plan appears, then the shareable trip page" width="360">
</p>

## The idea

Planning a week with a group of friends usually ends one of two ways: one person decides for everyone, or the group chat goes in circles. I built this for a real trip to Madeira in August 2026. Each person spends two minutes on their phone, and the plan comes out of everybody's votes, with every item saying *who* wanted it.

## How it works

1. **Join** from a link and pick your name. No accounts, no passwords.
2. **Profile** in 30 seconds: pace, fitness, budget, food, interests from 1 to 5.
3. **Swipe** the places that fit your interests: ❤️ like · ✕ skip · ⭐ must-do (always in) · 🚫 veto (never in).
4. **Lobby**: see who has finished; the organiser generates the plan.
5. **Plan**: days in soft blocks (morning, lunch, afternoon, evening), one area of the island per day so nobody lives in the car, drag to reorder, share as a single page.

## The fair engine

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

## Design choices

- **The engine decides, the model only writes.** An optional AI step adds a short narrative for each day and practical tips; it never picks or removes activities.
- **Zero setup demo.** Without configuration the app keeps everything in `localStorage`, so it runs on a laptop in one command. With `VITE_DATA_MODE=api` the same screens talk to Vercel functions backed by Airtable, and the keys never leave the server.
- **Hiking with live context.** Trail status from the regional parks service, summit forecast from Open-Meteo (with a seasonal fallback when the date is too far out), nearby facilities from OpenStreetMap, and a reminder of when to book the permit.
- **A curated catalogue in code** (51 places and 10 restaurants across six areas of the island), plus places the group adds itself.

The interface is in Italian, the language of the group. The design spec written before building is in [`docs/specs/`](docs/specs) and the design system in [`DESIGN.md`](DESIGN.md).

## Built with

React, Vite and TypeScript · Tailwind · framer-motion for the swipe · Leaflet for maps · Vercel serverless functions → Airtable. Written with **Claude Code** under my direction, from the spec.

```bash
npm install
npm run dev   # http://localhost:3000, demo data in localStorage
npm test      # engine tests
```

For the shared version: an Airtable base with `Trips`, `Travelers`, `Votes` and `Catalog`, then `AIRTABLE_API_KEY`, `AIRTABLE_BASE_ID` and `VITE_DATA_MODE=api` on Vercel.

<p align="center"><sub>Personal project by Federico Luigi D'Orsi · the names in the screenshots are made up</sub></p>
