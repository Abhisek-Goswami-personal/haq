// What the person means, not only the words they typed: typed words -> intent -> situation -> feature.
// A small model (search-model.js) scores pieces of words, so typos, Hinglish and 12 languages all work.
// A second one (search-meaning.js) knows what whole sentences mean and tells industries and schemes apart. It is bigger, so it
// follows in the background, once; until then the small one answers alone.
// Both run on this device, work offline, and nothing typed is sent or stored. If they cannot load, search works by words alone.
// Pure functions with no page access; tested in tests/test_search_intent.mjs.

let models = null;
export const ready = () => !!models;
export async function load(source = "./search-model.js") {
  if (models) return true;
  try { const { default: m } = await import(source); models = { intents: unpack(m.intents), types: unpack(m.types) }; } catch { models = null; }
  return !!models;
}

let more = null, coming = null;
export const whole = () => !!more; // are whole sentences understood yet?
// Resolves when whole sentences are understood too. Safe to call again and again: it loads once.
export const loadMeaning = (source = "./search-meaning.js") => coming ||= Promise.all([import(source), load()]).then(([{ default: m }]) => {
  const cost = bytes(m.cost), size = bytes(m.size), at = new Map(m.pieces.split(" ").map((p, i) => [p, i]));
  more = { ...m, cost, size, at, place: halves(m.place), weights: bytes(m.weights), letters: unpack(m.letters) };
  return true;
}).catch(() => { coming = null; return false; });

const bytes = (s) => { const b = atob(s), out = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i); return out; };
// Two 4-bit weights (0 to 14, meaning -7 to 7) in each byte.
function halves(s) {
  const b = bytes(s), w = new Int8Array(b.length * 2);
  for (let i = 0; i < b.length; i++) { w[2 * i] = (b[i] >> 4) - 7; w[2 * i + 1] = (b[i] & 15) - 7; }
  return w;
}
const unpack = (m) => ({ ...m, w: halves(m.w), size: 2 ** m.bits });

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
  return shares(m.labels, s);
}

// The likeliest way to cut a word into known pieces ("_" marks its start), the same steps as split() in scripts/train_meaning.py.
function pieces(text) {
  const out = [];
  for (const word of String(text || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim().split(" ").filter(Boolean)) {
    const w = ["_", ...[...word].slice(0, 40)], best = [[0, 0, -1]];
    for (let j = 1; j <= w.length; j++) for (let i = Math.max(0, j - 15), p = w.slice(i, j).join(""); i < j; p = p.slice(w[i].length), i++) {
      const k = more.at.get(p), c = k !== undefined ? more.cost[k] : j - i === 1 ? 255 : 0;
      if (c && best[i] && (!best[j] || best[i][0] + c < best[j][0])) best[j] = [best[i][0] + c, i, k ?? -1];
    }
    const cut = [];
    for (let j = w.length; j; j = best[j][1]) if (best[j][2] >= 0) cut.push(best[j][2]);
    out.push(...cut.reverse());
  }
  return out;
}

// How likely each situation is, from what the sentence means and from its letters together.
let last = ["", null];
function situations(text) {
  if (!more) return [];
  if (last[0] === text && last[1]) return last[1];
  const d = more.dims, sum = new Float64Array(d); let len = 0;
  for (const k of pieces(text)) { len += more.size[k] * more.sizeStep; for (let i = 0; i < d; i++) sum[i] += more.place[k * d + i]; }
  const letters = new Map(score(more.letters, text).map((x) => [x.id, x.p]));
  const s = more.labels.map((id, n) => { let t = 0; for (let i = 0; i < d; i++) t += (more.weights[n * d + i] - 128) * sum[i]; return more.bias[n] + (len ? t * more.step / Math.sqrt(len) : 0) + Math.log((letters.get(id) || 0) + 1e-9); });
  const out = shares(more.labels, s);
  last = [text, letters.size ? out : []];
  return last[1];
}
function shares(ids, s) {
  const top = Math.max(...s), e = s.map((x) => Math.exp(x - top)), sum = e.reduce((a, b) => a + b, 0);
  return ids.map((id, k) => ({ id, p: e[k] / sum })).sort((a, b) => b.p - a.p);
}
// Only the situations of one kind, compared with each other: industries of packs/map/world.json, schemes of packs/benefits/india.json.
function among(text, kind, skip) {
  const all = situations(text), l = all.filter((x) => x.id.startsWith(`${kind}.`) && !skip.includes(x.id)), sum = l.reduce((a, x) => a + x.p, 0);
  // "What is gdpr" asks about a law: an industry is named only when it is plain ("which laws apply to my online store").
  if (l.length && all.some((x) => skip.includes(x.id) && x.p > 4 * sum) && l[0].p < 0.8 * sum) return [];
  return l.map((x) => ({ id: x.id.slice(kind.length + 1), p: x.p / sum }));
}
export const industriesOf = (text) => among(text, "business", ["business.map", "business.notice"]);
export const schemesOf = (text) => among(text, "schemes", []); // "none": Haq has no scheme for it
export const rightsOf = (text) => among(text, "rights", []).filter((x) => x.id !== "legal"); // "consumer" or "work"
// The clear answer alone, or the few close ones when it is not clear, so the person picks. Never a guess shown as an answer.
export const likely = (list, sure = 0.8, some = 0.07) => (list[0]?.p >= sure ? list.slice(0, 1) : list.filter((x) => x.p >= some).slice(0, 3)).map((x) => x.id);

// For the boxes where people describe a business or themselves: [] when the words are about something else.
const about = (text, kind) => intentsOf(text).some((x) => x.id === kind && x.p >= 0.15);
export const industryFor = (text) => (about(text, "business") ? likely(industriesOf(text)) : []);
export const schemeFor = (text) => (about(text, "schemes") ? likely(schemesOf(text)).filter((x) => x !== "none") : []);

// [{ id: "danger", p: 0.91 }, ...], most likely first: danger, harass, money, scam, breach, schemes, business, rights (an everyday dispute),
// or other (nothing Haq can help with).
// "What to do" at the end says nothing about what happened, but it can tip a sentence the wrong way, so both models read it without that.
const ASKS = new RegExp(`[\\s,.?!।؟]+(?:${["(?:what|now what)(?: should i| can i| do i| to)? do(?: now)?", "kya (?:karu|karun|karoon|kare|karein|karna chahiye)", "(?:अब )?क्या (?:करूं|करूँ|करु|करू|करें|करे|करना चाहिए)", "(?:এখন )?কী কর(?:ব|বো|তে পারি|া উচিত)", "(?:এখন )?কি করব", "(?:आता )?काय कर(?:ू|ावे|ायचे|ायचं)", "(?:இப்போது )?என்ன செய்(?:வது|ய வேண்டும்|யலாம்)", "(?:ఇప్పుడు )?ఏం? ?(?:చేయాలి|చెయ్యాలి)", "ఏమి చేయాలి", "(?:ಈಗ )?ಏನು ಮಾಡ(?:ಬೇಕು|ಲಿ)", "(?:ഇനി )?എന്ത്? ?ചെയ്യ(?:ണം|ാം|ും)", "(?:اب )?کیا کر(?:وں|یں|نا چاہیے)", "qu[eé] (?:hago|hacer|debo hacer|puedo hacer)", "que (?:faire|dois je faire|puis je faire)", "was (?:tun|soll ich tun|kann ich tun|mache ich)(?: jetzt)?"].join("|")})[\\s?.!।؟]*$`, "iu");
const plain = (text) => { const t = String(text || ""), p = t.replace(ASKS, ""); return p.trim() ? p : t; };
// What the letters alone say. An emergency they see is never talked down by the bigger model (search.js).
export const firstLook = (text) => (models ? score(models.intents, plain(text)) : []);
const CALM = 0.6; // two opinions multiplied sound too sure of themselves
export function intentsOf(text) {
  if (!models) return [];
  text = plain(text);
  const small = score(models.intents, text), all = situations(text);
  if (!all.length) return small;
  const sum = {}; for (const x of all) { const k = x.id.split(".")[0]; sum[k] = (sum[k] || 0) + x.p; }
  return shares(small.map((x) => x.id), small.map((x) => CALM * (Math.log(x.p + 1e-9) + Math.log((sum[x.id] || 0) + 1e-9))));
}
// The kind of scam (an id of packs/scam/world.json), or "" when it is not clear.
export const scamKind = (text) => { const [a] = models ? score(models.types, text) : []; return a && a.p >= 0.5 ? a.id : ""; };
