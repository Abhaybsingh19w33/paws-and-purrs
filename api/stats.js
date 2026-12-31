// Optional Vercel Serverless Function for live shared cross-friend counts!
// Works out of the box when you connect Upstash Redis / Vercel KV in your Vercel project
// (which sets KV_REST_API_URL and KV_REST_API_TOKEN automatically) and set VITE_STATS_ENDPOINT=/api/stats.

const STATS_KEY = 'paws_and_purrs:stats:v1';

const DEFAULT_STATS = {
  visits: 0,
  uniqueVisitors: 0,
  totalInteractions: 0,
  interactions: {
    pet: 0,
    boop: 0,
    treat: 0,
    heart: 0,
    shuffle: 0,
    breath: 0,
    purrUnlock: 0,
  },
  speciesLove: { cat: 0, dog: 0 },
  activity: [],
  lastUpdated: new Date().toISOString(),
};

const ACTION_LABELS = {
  pet: 'petted',
  boop: 'booped',
  treat: 'tossed a treat to',
  heart: 'sent love to',
  shuffle: 'discovered',
  breath: 'completed a calm breath with',
  purrUnlock: 'made happy purrs with',
};

async function kvCommand(url, token, path) {
  const res = await fetch(`${url}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('KV error');
  return res.json();
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const kvUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const kvToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!kvUrl || !kvToken) {
    return res.status(503).json({ error: 'Cloud KV not configured yet. Falling back to local stats.' });
  }

  try {
    const raw = await kvCommand(kvUrl, kvToken, `/get/${encodeURIComponent(STATS_KEY)}`);
    let stats = raw?.result ? JSON.parse(raw.result) : structuredClone(DEFAULT_STATS);

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};

      if (body.eventKind === 'visit') {
        stats.visits += 1;
        if (body.isNew) stats.uniqueVisitors += 1;
        stats.activity.unshift({
          id: Math.random().toString(36).slice(2, 9),
          type: 'visit',
          species: 'both',
          text: '✨ A friend wandered into the sanctuary',
          ts: new Date().toISOString(),
        });
      } else if (body.eventKind === 'interaction' && body.type) {
        stats.interactions[body.type] = (stats.interactions[body.type] || 0) + 1;
        stats.totalInteractions += 1;
        if (body.species === 'cat' || body.species === 'dog') {
          stats.speciesLove[body.species] = (stats.speciesLove[body.species] || 0) + 1;
        }
        const emoji = body.species === 'cat' ? '🐱' : body.species === 'dog' ? '🐶' : '🐾';
        const verb = ACTION_LABELS[body.type] || 'interacted with';
        const name = body.petName || (body.species === 'cat' ? 'a cozy cat' : 'a sweet dog');
        if (!(body.type === 'pet' && stats.activity[0]?.type === 'pet')) {
          stats.activity.unshift({
            id: Math.random().toString(36).slice(2, 9),
            type: body.type,
            species: body.species || 'both',
            text: `${emoji} Someone ${verb} ${name}`,
            ts: new Date().toISOString(),
          });
        }
      }

      stats.activity = stats.activity.slice(0, 24);
      stats.lastUpdated = new Date().toISOString();

      await fetch(`${kvUrl}/set/${encodeURIComponent(STATS_KEY)}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${kvToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(JSON.stringify(stats)),
      });
    }

    return res.status(200).json(stats);
  } catch {
    return res.status(500).json({ error: 'Unable to update cloud stats.' });
  }
}
