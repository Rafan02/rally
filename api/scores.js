// Club leaderboard for the daily challenge, stored in Upstash Redis (Vercel Marketplace).
// Scores come from the browser, so a determined player can fake one.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const DAY = 864e5;

const redis = async (...cmd) => {
  const r = await fetch(URL_, { method: 'POST', headers: { authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('store ' + r.status);
  return (await r.json()).result;
};
// players' local dates can be a day either side of the server's
const validDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && Math.abs(Date.parse(d) - Date.now()) < 2 * DAY;

module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(501).json({ error: 'no store' });
  const post = req.method === 'POST';
  if (!post && req.method !== 'GET') return res.status(405).json({ error: 'method' });
  const { day, name, score } = (post ? req.body : req.query) || {};
  if (typeof day !== 'string' || !validDay(day)) return res.status(400).json({ error: 'day' });
  const key = 'rally:daily:' + day;
  try {
    if (post) {
      if (typeof name !== 'string' || !/^[\p{L}\p{N} _-]{1,16}$/u.test(name.trim()) || !Number.isInteger(score) || score < 0 || score > 150)
        return res.status(400).json({ error: 'score' });
      const who = 'rally:hits:' + day + ':' + String(req.headers['x-forwarded-for'] || '').split(',')[0];
      const hits = await redis('INCR', who);
      if (hits === 1) await redis('EXPIRE', who, 172800);
      if (hits > 50) return res.status(429).json({ error: 'slow down' });
      await redis('ZADD', key, 'GT', score, name.trim());
      await redis('EXPIRE', key, 691200);
    }
    const flat = await redis('ZREVRANGE', key, 0, 9, 'WITHSCORES');
    const top = [];
    for (let i = 0; i < flat.length; i += 2) top.push({ name: flat[i], score: +flat[i + 1] });
    res.status(200).json(top);
  } catch (e) {
    res.status(502).json({ error: 'store unavailable' });
  }
};
