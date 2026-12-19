// Pattern matching for reports. Three tools, each used where it fits:
//   KMP           short words and streaming over long text (never backs up in the text)
//   Boyer-Moore   longer phrases and domains (skips ahead, fastest on long patterns)
//   Fuzzy         near matches, for typos and for text read from a screenshot
// A match is a GUESS from the text you gave Haq. Every result carries the label "reported as per your device's data".

export const AS_REPORTED = "Reported as per your device's data. A match is a reason to ask, not proof.";

// Lower case, drop accents, collapse spaces. Optional OCR clean-up: letters a reader often swaps.
export function normalize(s = "", { ocr = false } = {}) {
  let t = String(s).normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  if (ocr) t = t.replace(/rn/g, "m").replace(/[|!]/g, "l").replace(/0/g, "o").replace(/\b1(?=[a-z])/g, "l");
  return t;
}

// Knuth-Morris-Pratt. Returns every start index.
export function kmp(text, pat) {
  const out = [], n = text.length, m = pat.length;
  if (!m || m > n) return out;
  const f = new Array(m).fill(0);
  for (let i = 1, k = 0; i < m; i++) { while (k && pat[i] !== pat[k]) k = f[k - 1]; if (pat[i] === pat[k]) k++; f[i] = k; }
  for (let i = 0, k = 0; i < n; i++) {
    while (k && text[i] !== pat[k]) k = f[k - 1];
    if (text[i] === pat[k]) k++;
    if (k === m) { out.push(i - m + 1); k = f[k - 1]; }
  }
  return out;
}

// Boyer-Moore with both the bad-character and the good-suffix rule. Returns every start index.
export function boyerMoore(text, pat) {
  const out = [], n = text.length, m = pat.length;
  if (!m || m > n) return out;
  const bad = new Map(); for (let i = 0; i < m; i++) bad.set(pat[i], i);
  const suff = new Array(m).fill(0); suff[m - 1] = m;
  for (let i = m - 2, g = m - 1, f = 0; i >= 0; i--) {
    if (i > g && suff[i + m - 1 - f] < i - g) suff[i] = suff[i + m - 1 - f];
    else { if (i < g) g = i; f = i; while (g >= 0 && pat[g] === pat[g + m - 1 - f]) g--; suff[i] = f - g; }
  }
  const shift = new Array(m).fill(m);
  for (let i = m - 1, j = 0; i >= 0; i--) if (suff[i] === i + 1) for (; j < m - 1 - i; j++) if (shift[j] === m) shift[j] = m - 1 - i;
  for (let i = 0; i <= m - 2; i++) shift[m - 1 - suff[i]] = m - 1 - i;
  for (let s = 0; s <= n - m;) {
    let j = m - 1; while (j >= 0 && pat[j] === text[s + j]) j--;
    if (j < 0) { out.push(s); s += shift[0]; }
    else s += Math.max(shift[j], j - (bad.has(text[s + j]) ? bad.get(text[s + j]) : -1));
  }
  return out;
}

// Approximate substring search (Sellers): best place where `pat` appears with at most k edits.
// Returns { at, end, dist } or null. Cost grows with text x pattern, so use it only after the exact tools miss.
export function fuzzy(text, pat, k) {
  const m = pat.length; if (!m) return null;
  if (k == null) k = m <= 4 ? 0 : m <= 8 ? 1 : 2;
  let prev = Array.from({ length: m + 1 }, (_, i) => i), best = null;
  for (let j = 1; j <= text.length; j++) {
    const cur = [0];
    for (let i = 1; i <= m; i++) cur[i] = Math.min(prev[i - 1] + (pat[i - 1] === text[j - 1] ? 0 : 1), prev[i] + 1, cur[i - 1] + 1);
    // The match must be a whole word: "contacted" is not a near match for "contacts".
    if (cur[m] <= k && (!best || cur[m] < best.dist) && !/[a-z0-9]/.test(text[j] || "") && [-1, 0, 1].some((d) => { const st = j - m + d; return st <= 0 || !/[a-z0-9]/.test(text[st - 1] || ""); })) best = { end: j, dist: cur[m] };
    prev = cur;
  }
  return best && { ...best, at: Math.max(0, best.end - m) };
}

// Find one term in a text with the right tool. method says which one hit, so the report can show it.
export function find(text, term, { ocr = false, fuzzy: useFuzzy = true } = {}) {
  const t = normalize(text, { ocr }), p = normalize(term, { ocr });
  if (!p) return null;
  const ok = (i) => { const a = t[i - 1], b = t[i + p.length]; return (!a || !/[a-z0-9]/.test(a) || /[^a-z0-9]/.test(p[0])) && (!b || !/[a-z0-9]/.test(b) || /[^a-z0-9]/.test(p[p.length - 1])); };
  const hits = (p.length >= 8 ? boyerMoore(t, p) : kmp(t, p)).filter(ok);
  if (hits.length) return { method: p.length >= 8 ? "boyer-moore" : "kmp", term, at: hits[0], count: hits.length, exact: true, note: AS_REPORTED };
  if (useFuzzy && p.length >= 5) { const f = fuzzy(t, p); if (f && f.dist > 0) return { method: "fuzzy", term, at: f.at, count: 1, exact: false, dist: f.dist, note: AS_REPORTED }; }
  return null;
}

// Many terms at once. Each entry is { id, term | terms[], ... }; extra fields are passed through.
export function scan(text, entries, opts = {}) {
  const out = [];
  for (const e of entries) {
    for (const term of e.terms || [e.term]) {
      const r = find(text, term, opts);
      if (r) { out.push({ ...e, ...r }); break; }
    }
  }
  return out;
}

// Which line of the original text a match sits on, so the person can confirm it by eye.
export function lineAt(text, normAt) {
  const lines = String(text).split(/\r?\n/); let n = 0;
  for (const l of lines) { n += normalize(l).length + 1; if (normAt < n) return l.trim().slice(0, 200); }
  return "";
}
