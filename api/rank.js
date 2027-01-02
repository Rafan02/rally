// Ranked online matches (Elo). A result counts only when both players report opposite outcomes for the same
// server-issued match ticket. shortcut: there are no accounts, so someone with two browsers can feed themselves
// wins (capped per pair per day), and quitting a losing match avoids the loss.
const crypto = require('crypto');
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const MIN = 60e3, MAX = 72e5, START = 1000, K = 32, PAIR_CAP = 3; // no real match ends within MIN
const sign = s => crypto.createHmac('sha256', TOKEN).update('rank.' + s).digest('hex');
const redis = async (...cmd) => {
  const r = await fetch(URL_, { method: 'POST', headers: { authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('store ' + r.status);
  return (await r.json()).result;
};
const idOf = key => /^[0-9a-f]{32}$/.test(key) ? crypto.createHash('sha256').update(key).digest('hex').slice(0, 16) : null;
const matchOf = t => {
  const [at, id, mac] = String(t).split('.');
  const age = Date.now() - at;
  return mac === sign(at + '.' + id) && age >= MIN && age <= MAX ? id : null;
};
const rating = async id => +(await redis('ZSCORE', 'rally:rank', id) || START);

async function settle(match) {
  const flat = await redis('HGETALL', 'rally:m:' + match);
  if (flat.length !== 4) return; // both players, and only them
  const [a, ra, b, rb] = flat, wa = ra === '1';
  if (wa === (rb === '1')) return; // the reports disagree
  if (!await redis('SET', 'rally:done:' + match, 1, 'NX', 'EX', MAX / 1000)) return;
  const pair = 'rally:pair:' + new Date().toISOString().slice(0, 10) + ':' + [a, b].sort().join(':');
  const n = await redis('INCR', pair);
  if (n === 1) await redis('EXPIRE', pair, 172800);
  if (n > PAIR_CAP) return;
  const [x, y] = [await rating(a), await rating(b)];
  const d = Math.round(K * ((wa ? 1 : 0) - 1 / (1 + 10 ** ((y - x) / 400))));
  await redis('ZADD', 'rally:rank', x + d, a);
  await redis('ZADD', 'rally:rank', y - d, b);
}

module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(501).json({ error: 'no store' });
  try {
    if (req.method === 'POST') {
      const { ticket, key, name, won } = req.body || {};
      const match = matchOf(ticket), id = idOf(key);
      if (!match || !id || typeof won !== 'boolean') return res.status(400).json({ error: 'report' });
      const nick = typeof name === 'string' && /^[\p{L}\p{N} _-]{1,16}$/u.test(name.trim()) ? name.trim() : 'Player-' + id.slice(0, 4);
      await redis('HSET', 'rally:names', id, nick);
      await redis('HSETNX', 'rally:m:' + match, id, won ? 1 : 0);
      await redis('EXPIRE', 'rally:m:' + match, MAX / 1000);
      await settle(match);
      return res.status(200).json({ ok: true });
    }
    if (req.method !== 'GET') return res.status(405).json({ error: 'method' });
    const q = req.query || {};
    if (q.start) {
      const s = Date.now() + '.' + crypto.randomBytes(8).toString('hex');
      return res.status(200).json({ ticket: s + '.' + sign(s) });
    }
    const flat = await redis('ZREVRANGE', 'rally:rank', 0, 9, 'WITHSCORES');
    const top = [];
    for (let i = 0; i < flat.length; i += 2) top.push({ name: await redis('HGET', 'rally:names', flat[i]) || 'Player', rating: +flat[i + 1] });
    const id = idOf(q.key);
    const mine = id && await redis('ZSCORE', 'rally:rank', id);
    res.status(200).json({ top, me: mine ? +mine : null });
  } catch (e) {
    res.status(502).json({ error: 'store unavailable' });
  }
};
