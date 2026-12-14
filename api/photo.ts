import type { VercelRequest, VercelResponse } from '@vercel/node';

// GET /api/photo?q=<query>
// Resolves a random photo from Unsplash for a given search query.
// Used for custom places added by travelers. Requires UNSPLASH_ACCESS_KEY.

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const q = String(req.query.q ?? '').trim();
  if (!q) return res.status(400).json({ error: 'q required' });

  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) return res.status(503).json({ error: 'UNSPLASH_ACCESS_KEY not configured' });

  const search = await fetch(
    `https://api.unsplash.com/photos/random?query=${encodeURIComponent(q)}&orientation=landscape`,
    { headers: { Authorization: `Client-ID ${key}` } },
  );

  if (!search.ok) return res.status(502).json({ error: 'unsplash unavailable' });

  const photo = (await search.json()) as {
    urls: { regular: string };
    user: { name: string; links: { html: string } };
  };

  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.status(200).json({
    url: photo.urls.regular,
    credit: { name: photo.user.name, link: photo.user.links.html },
  });
}
