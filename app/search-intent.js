// What the person means, not only the words they typed: typed words -> intent -> situation -> feature.
// A small model (search-model.js) scores pieces of words, so typos, Hinglish and 12 languages all work.
// It runs on this device, works offline, and nothing typed is sent or stored. If it cannot load, search works by words alone.
// Pure functions with no page access; tested in tests/test_search_intent.mjs.

let models = null;
export const ready = () => !!models;
export async function load(source = "./search-model.js") {
  if (models) return true;
  try { const { default: m } = await import(source); models = { intents: unpack(m.intents), types: unpack(m.types) }; } catch { models = null; }
  return !!models;
}

// Two 4-bit weights (0 to 14, meaning -7 to 7) in each byte.
function unpack(m) {
  const bytes = atob(m.w), w = new Int8Array(bytes.length * 2);
  for (let i = 0; i < bytes.length; i++) { const b = bytes.charCodeAt(i); w[2 * i] = (b >> 4) - 7; w[2 * i + 1] = (b & 15) - 7; }
  return { ...m, w, size: 2 ** m.bits };
}

// The same steps as clean() in scripts/train_search.py.
const clean = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();

// MurmurHash3 (32 bit, seed 0): which weight each piece of a word uses.
const utf8 = new TextEncoder();
function hash(text) {
  const d = utf8.encode(text), n = d.length & ~3; let h = 0, k;
  for (let i = 0; i < n; i += 4) {
    k = Math.imul(d[i] | d[i + 1] << 8 | d[i + 2] << 16 | d[i + 3] << 24, 0xcc9e2d51); k = Math.imul(k << 15 | k >>> 17, 0x1b873593);
    h ^= k; h = Math.imul(h << 13 | h >>> 19, 5) + 0xe6546b64 | 0;
  }
  const r = d.length & 3;
  if (r) { k = d[n]; if (r > 1) k |= d[n + 1] << 8; if (r > 2) k |= d[n + 2] << 16; k = Math.imul(k, 0xcc9e2d51); h ^= Math.imul(k << 15 | k >>> 17, 0x1b873593); }
  h ^= d.length; h = Math.imul(h ^ h >>> 16, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35);
  return (h ^ h >>> 16) | 0;
}

function score(m, text) {
  const count = new Map();
  for (const word of clean(text).split(" ").filter(Boolean)) {
    const c = [" ", ...word, " "];
    for (let n = 2; n <= 5; n++) {
      for (let i = 0; i === 0 || i + n <= c.length; i++) { const b = Math.abs(hash(c.slice(i, i + n).join(""))) % m.size; count.set(b, (count.get(b) || 0) + 1); }
      if (c.length <= n) break;
    }
  }
  if (!count.size) return [];
  let len = 0; for (const v of count.values()) len += v * v; len = Math.sqrt(len);
  const s = m.labels.map((_, k) => { let t = m.bias[k]; for (const [b, v] of count) t += m.w[k * m.size + b] * m.step * v / len; return t; });
  const top = Math.max(...s), e = s.map((x) => Math.exp(x - top)), sum = e.reduce((a, b) => a + b, 0);
  return m.labels.map((id, k) => ({ id, p: e[k] / sum })).sort((a, b) => b.p - a.p);
}

// [{ id: "danger", p: 0.91 }, ...], most likely first: danger, harass, money, scam, breach, schemes, business,
// or other (nothing Haq can help with).
export const intentsOf = (text) => (models ? score(models.intents, text) : []);
// The kind of scam (an id of packs/scam/world.json), or "" when it is not clear.
export const scamKind = (text) => { const [a] = models ? score(models.types, text) : []; return a && a.p >= 0.5 ? a.id : ""; };
