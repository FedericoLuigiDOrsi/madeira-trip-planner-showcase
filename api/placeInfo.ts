import type { VercelRequest, VercelResponse } from '@vercel/node';

const BASE_URL = process.env.APIYI_BASE_URL ?? 'https://vip.apiyi.com/v1';
const API_KEY = () => process.env.APIYI_API_KEY ?? '';

function extractJson(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : raw;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error(`no JSON: ${raw.slice(0, 200)}`);
  return body.slice(start, end + 1);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const { title, description, zone } = req.body as {
    title: string;
    description: string;
    zone: string;
  };

  const prompt = `Sei una guida turistica esperta di Madeira, Portogallo. Fornisci informazioni utili e pratiche su "${title}" (zona: ${zone}).

Descrizione: ${description}

Rispondi SOLO con questo JSON (tutto in italiano):
{
  "tips": ["consiglio pratico 1 — breve, specifico, utile", "consiglio pratico 2", "consiglio pratico 3"],
  "bestFor": "una frase su chi è perfetto per questo posto (es: 'Ideale per chi ama escursioni panoramiche e fotografia')"
}`;

  const chatRes = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${API_KEY()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'deepseek-v3',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 400,
      response_format: { type: 'json_object' },
    }),
  });

  if (!chatRes.ok) return res.status(502).json({ error: await chatRes.text() });

  const { choices } = (await chatRes.json()) as {
    choices: Array<{ message: { content: string } }>;
  };

  const data = JSON.parse(extractJson(choices[0].message.content)) as {
    tips: string[];
    bestFor: string;
  };

  res.status(200).json(data);
}
