import type { VercelRequest, VercelResponse } from '@vercel/node';
import { listAll, update } from './_airtable.js';
import type { Plan } from '../src/types';

const BASE_URL = process.env.APIYI_BASE_URL ?? 'https://vip.apiyi.com/v1';
const API_KEY = () => process.env.APIYI_API_KEY ?? '';

// DeepSeek often wraps JSON in markdown fences or prepends prose despite
// response_format: json_object. Extract the first balanced {...} block.
function extractJson(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : raw;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error(`no JSON in model output: ${raw.slice(0, 200)}`);
  return body.slice(start, end + 1);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  try {
    const { inviteCode, model = 'deepseek-v3', hikingPicks = [], userRequests = '' } = req.body as {
      inviteCode: string;
      model?: string;
      hikingPicks?: string[]; // trail ids selezionati dal gruppo
      userRequests?: string;  // richieste libere di modifica del piano
    };

    const trips = await listAll<Record<string, unknown>>('Trips');
    const trip = trips.find((t) => t.fields.invite_code === inviteCode) ?? trips[0];
    if (!trip) return res.status(404).json({ error: 'trip not found' });

    const plan = trip.fields.plan_json
      ? (JSON.parse(String(trip.fields.plan_json)) as Plan)
      : null;
    if (!plan) return res.status(404).json({ error: 'no plan' });

    const travelers = await listAll<Record<string, unknown>>('Travelers');
    const profiles = travelers
      .filter((t) => t.fields.profile_json)
      .map((t) => ({
        name: t.fields.name,
        ...(JSON.parse(String(t.fields.profile_json)) as Record<string, unknown>),
      }));

    const daysSummary = plan.days.map((d, i) => ({
      giorno: i + 1,
      zona: d.zone,
      attivita: d.blocks.map((b) => `${b.slot}: ${b.item.title}`),
    }));

    const hikingSection = hikingPicks.length > 0
      ? `\nTrekking selezionati dal gruppo: ${hikingPicks.join(', ')}. Includi nei consigli pratici informazioni su questi sentieri (quando farli durante il viaggio, come prepararsi, cosa portare per Madeira ad agosto). Se il gruppo ha pianificato trekking impegnativi, suggerisci giorni di recupero nel piano.`
      : '';

    const requestsSection = userRequests.trim()
      ? `\n⚑ RICHIESTE ESPLICITE DEL GRUPPO (massima priorità — i consigli e le narrative devono rifletterle direttamente):\n"${userRequests.trim()}"\nTieni conto di queste richieste in ogni parte della risposta. Se una richiesta è in conflitto con il piano attuale, spiega nei tips come adattarlo.`
      : '';

    const prompt = `Sei un esperto di viaggi a Madeira, Portogallo. Analizza questo piano di viaggio di gruppo e restituisci SOLO un oggetto JSON valido.

Viaggio: ${trip.fields.name} (${trip.fields.start_date} → ${trip.fields.end_date})

Profili viaggiatori:
${JSON.stringify(profiles, null, 2)}

Piano giornaliero:
${JSON.stringify(daysSummary, null, 2)}
${hikingSection}${requestsSection}
Restituisci esattamente questo JSON (tutto in italiano):
{
  "groupProfile": "una frase che cattura il vibe di questo gruppo specifico (es: 'Un mix perfetto di avventura e relax...')",
  "dayNarratives": ["2-3 frasi vivide per ogni giorno, specifiche alle attività e alla zona — array di ${plan.days.length} elementi"],
  "tips": ["4-5 consigli pratici personalizzati per questo gruppo, basati sui loro profili, la stagione e le attività pianificate"]
}`;

    const chatRes = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_KEY()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.8,
        max_tokens: 2000,
        response_format: { type: 'json_object' },
      }),
    });

    if (!chatRes.ok) {
      const err = await chatRes.text();
      return res.status(502).json({ error: `model error: ${err}` });
    }

    const { choices } = (await chatRes.json()) as {
      choices: Array<{ message: { content: string } }>;
    };

    const aiData = JSON.parse(extractJson(choices[0].message.content)) as {
      groupProfile: string;
      dayNarratives: string[];
      tips: string[];
    };

    const enhanced: Plan = {
      ...plan,
      ai: { ...aiData, model, enhancedAt: new Date().toISOString() },
    };

    await update('Trips', trip.id, { plan_json: JSON.stringify(enhanced) });

    res.status(200).json({ ai: enhanced.ai });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
}
