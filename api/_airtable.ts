// Shared Airtable helper for Vercel functions. The API key never leaves the server.
// Env vars (Vercel project settings): AIRTABLE_API_KEY, AIRTABLE_BASE_ID.

const BASE = () => `https://api.airtable.com/v0/${process.env.AIRTABLE_BASE_ID}`;

async function at<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE()}/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.AIRTABLE_API_KEY}`,
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });
  if (!res.ok) throw new Error(`Airtable ${path}: ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}

export interface AtRecord<F> {
  id: string;
  fields: F;
}

export async function listAll<F>(table: string, params = ''): Promise<AtRecord<F>[]> {
  const records: AtRecord<F>[] = [];
  let offset: string | undefined;
  do {
    const q = new URLSearchParams();
    if (offset) q.set('offset', offset);
    const url = `${encodeURIComponent(table)}?${q}${params ? `&${params}` : ''}`;
    const page = await at<{ records: AtRecord<F>[]; offset?: string }>(url);
    records.push(...page.records);
    offset = page.offset;
  } while (offset);
  return records;
}

export function create<F>(table: string, fields: F) {
  return at<{ records: AtRecord<F>[] }>(encodeURIComponent(table), {
    method: 'POST',
    body: JSON.stringify({ records: [{ fields }] }),
  }).then((r) => r.records[0]);
}

export function createMany<F>(table: string, fieldsList: F[]) {
  // Airtable caps batch writes at 10 records.
  const chunks: F[][] = [];
  for (let i = 0; i < fieldsList.length; i += 10) chunks.push(fieldsList.slice(i, i + 10));
  return Promise.all(
    chunks.map((chunk) =>
      at(encodeURIComponent(table), {
        method: 'POST',
        body: JSON.stringify({ records: chunk.map((fields) => ({ fields })) }),
      }),
    ),
  );
}

export function update<F>(table: string, id: string, fields: Partial<F>) {
  return at(`${encodeURIComponent(table)}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ fields }),
  });
}

export function json(res: { status: (n: number) => { json: (b: unknown) => void } }, code: number, body: unknown) {
  res.status(code).json(body);
}
