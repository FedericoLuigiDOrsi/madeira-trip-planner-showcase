import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { AIItinerary, ItineraryDay, PlannerInput, Trail, TrailContext } from '../src/types.js';

const BASE_URL = process.env.ANTHROPIC_BASE_URL ?? 'https://api.anthropic.com';
const API_KEY = () => process.env.ANTHROPIC_API_KEY ?? '';

function extractJson(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : raw;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('no JSON in response');
  return body.slice(start, end + 1);
}

function buildContextSummary(ctx: TrailContext, trail: Trail): string {
  const lines: string[] = [];
  lines.push(`Sentiero: ${trail.code} ${trail.name} (${trail.difficulty}, ${trail.distanceKm}km, ${trail.durationH}h)`);

  if (ctx.status) {
    lines.push(`Stato: ${ctx.status.status} [${ctx.status.source}]${ctx.status.reason ? ` — ${ctx.status.reason}` : ''}`);
  }
  if (ctx.weather) {
    lines.push(`Meteo vetta (${trail.summitElevationM}m): ${ctx.weather.summaryEmoji} max ${ctx.weather.maxTempC}°C, vento ${ctx.weather.maxWindKph}km/h, ${ctx.weather.precipMm}mm pioggia, fogRisk=${ctx.weather.fogRisk}, suitability=${ctx.weather.suitability}`);
    if (ctx.weather.blockers.length) lines.push(`  Blockers meteo: ${ctx.weather.blockers.join('; ')}`);
  }
  if (ctx.slots) {
    lines.push(`Permessi: ${ctx.slots.available}/${ctx.slots.total} disponibili [${ctx.slots.source}]`);
  }
  if (ctx.urgency) {
    lines.push(`Urgenza: ${ctx.urgency.message}`);
  }
  if (ctx.nearbyAmenities.length) {
    const open = ctx.nearbyAmenities.filter(a => a.openNow !== false);
    lines.push(`Amenities vicine: ${open.map(a => `${a.name} (${a.distanceM}m, ${a.openNow === true ? 'aperto' : 'orari n/d'})`).join(', ')}`);
  }
  lines.push(`Score fattibilità: ${ctx.feasibilityScore}/100`);
  if (ctx.blockers.length) lines.push(`BLOCCANTI: ${ctx.blockers.join('; ')}`);
  if (ctx.unverified.length) lines.push(`Non verificato: ${ctx.unverified.join('; ')}`);
  return lines.join('\n');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  try {
    const { input, trails, contexts } = req.body as {
      input: PlannerInput;
      trails: Trail[];
      contexts: Record<string, Record<string, TrailContext>>;
    };

    const trailMap = Object.fromEntries(trails.map(t => [t.id, t]));
    const dates = Object.keys(contexts[Object.keys(contexts)[0]] ?? {}).sort();

    // Build context summary for each feasible day
    const dayContexts = dates.map(date => {
      const feasibleTrails = trails
        .filter(t => (contexts[t.id]?.[date]?.feasibilityScore ?? 0) >= 30)
        .sort((a, b) => (contexts[b.id][date]?.feasibilityScore ?? 0) - (contexts[a.id][date]?.feasibilityScore ?? 0));

      return {
        date,
        trails: feasibleTrails.map(t => ({
          trail: t,
          context: contexts[t.id][date],
          summary: buildContextSummary(contexts[t.id][date], t),
        })),
      };
    });

    const prompt = `Sei una guida esperta di trekking a Madeira, Portogallo. Crea un itinerario personalizzato basato sui dati reali forniti.

PROFILO ESCURSIONISTA:
- Livello fitness: ${input.fitnessLevel}
- Date: ${input.startDate} → ${input.endDate}
- Base: ${input.baseLocation}
- Ore max al giorno: ${input.maxDailyHours}h
- Regioni preferite: ${input.preferredRegions.join(', ') || 'tutte'}

DATI REALI PER OGNI GIORNO:
${dayContexts.map(dc => `
--- ${dc.date} ---
Sentieri fattibili (score ≥30):
${dc.trails.length ? dc.trails.slice(0, 3).map(x => x.summary).join('\n\n') : 'NESSUN sentiero fattibile — pianifica giornata libera/alternativa'}`).join('\n')}

REGOLE:
1. Pianifica SOLO combinazioni fattibili (score ≥ 30, nessun blocker critico)
2. Non sovraccaricare: rispetta maxDailyHours e livello fitness
3. Inserisci giorni di riposo/escursioni leggere dove necessario
4. Per ogni sentiero con permesso richiesto, includi il bookByDate nell'output
5. Honesty layer: elenca in unverified[] tutto ciò che non è stato verificato in tempo reale

Rispondi SOLO con questo JSON:
{
  "days": [
    {
      "date": "YYYY-MM-DD",
      "trailId": "pr6" oppure null se giorno riposo,
      "narrative": "2-3 frasi vivide sulla giornata",
      "tips": ["consiglio pratico 1", "consiglio pratico 2"],
      "timelineSlots": [
        {"time": "06:30", "activity": "Partenza da ${input.baseLocation}"},
        {"time": "09:00", "activity": "Inizio sentiero"},
        {"time": "14:00", "activity": "Rientro + pranzo"}
      ]
    }
  ],
  "groupProfile": "una frase sul tipo di escursionista e cosa si aspetta",
  "generalTips": ["3-5 consigli generali per il viaggio"],
  "unverified": ["lista di info non verificabili in tempo reale"]
}`;

    const claudeRes = await fetch(`${BASE_URL}/v1/messages`, {
      method: 'POST',
      headers: {
        'x-api-key': API_KEY(),
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 4096,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!claudeRes.ok) {
      const err = await claudeRes.text();
      return res.status(502).json({ error: `Claude error: ${err}` });
    }

    const claudeData = await claudeRes.json() as { content: Array<{ text: string }> };
    const raw = claudeData.content[0].text;
    const parsed = JSON.parse(extractJson(raw)) as {
      days: Array<{ date: string; trailId: string | null; narrative: string; tips: string[]; timelineSlots: { time: string; activity: string }[] }>;
      groupProfile: string;
      generalTips: string[];
      unverified: string[];
    };

    const itinerary: AIItinerary = {
      days: parsed.days.map(d => ({
        date: d.date,
        trail: d.trailId ? (trailMap[d.trailId] ?? null) : null,
        context: d.trailId ? (contexts[d.trailId]?.[d.date] ?? null) : null,
        narrative: d.narrative,
        tips: d.tips,
        timelineSlots: d.timelineSlots,
      })),
      groupProfile: parsed.groupProfile,
      generalTips: parsed.generalTips,
      unverified: parsed.unverified,
      model: 'claude-sonnet-4-6',
      generatedAt: new Date().toISOString(),
    };

    res.status(200).json(itinerary);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
}
