// Reads text out of a PDF on the device, with no library. It inflates each compressed stream with the browser's own
// DecompressionStream, finds each page's fonts and their character maps (ToUnicode), and turns the glyph codes back
// into letters. PDFs whose pages are pictures, or whose fonts have no map, give nothing; then the person should add
// screenshots or paste the text instead. Nothing is sent anywhere.

const latin = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return s; };
async function inflate(u8) {
  try {
    const ds = new DecompressionStream("deflate"), w = ds.writable.getWriter(); w.write(u8).catch(() => {}); w.close().catch(() => {});
    const parts = []; const r = ds.readable.getReader();
    for (;;) { const { value, done } = await r.read(); if (done) break; parts.push(value); }
    const n = parts.reduce((a, p) => a + p.length, 0), out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  } catch { return null; }
}
// Some makers (reportlab and older tools) wrap the compressed stream in ASCII85 or hex text first.
function ascii85(u8) {
  const t = latin(u8).replace(/\s+/g, "").replace(/^<~/, "").replace(/~>[\s\S]*$/, ""), out = []; let g = [];
  for (const ch of t) {
    if (ch === "z" && !g.length) { out.push(0, 0, 0, 0); continue; }
    const c = ch.charCodeAt(0) - 33; if (c < 0 || c > 84) return null; g.push(c);
    if (g.length === 5) { let v = 0; for (const x of g) v = v * 85 + x; out.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); g = []; }
  }
  if (g.length > 1) { const n = g.length; while (g.length < 5) g.push(84); let v = 0; for (const x of g) v = v * 85 + x; const b = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]; out.push(...b.slice(0, n - 1)); }
  return new Uint8Array(out);
}
const asciiHex = (u8) => { const t = latin(u8).replace(/>[\s\S]*$/, "").replace(/[^0-9A-Fa-f]/g, ""); return Uint8Array.from(hexBytes(t)); };
const unescape = (s) => s.replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, (_, c) => ({ n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", "(": "(", ")": ")", "\\": "\\" }[c] ?? String.fromCharCode(parseInt(c, 8))));
export function textOps(content) {
  const out = [];
  for (const m of content.matchAll(/\[((?:\\.|[^\]])*)\]\s*TJ|\(((?:\\.|[^)\\])*)\)\s*(Tj|'|")|T\*|ET/g)) {
    if (m[1] != null) out.push(unescape([...m[1].matchAll(/\(((?:\\.|[^)\\])*)\)/g)].map((x) => x[1]).join("")));
    else if (m[2] != null) out.push(m[3] === "Tj" ? unescape(m[2]) : "\n" + unescape(m[2])); // ' and " also start a new line
    else out.push("\n");
  }
  return out.join(" ").replace(/ ?\n ?/g, "\n").replace(/[ \t]+/g, " ").trim();
}


// ---- fonts with a ToUnicode map (resumes, Word, Chrome and Qt exports use these) ----
const hexBytes = (h) => { const t = h.replace(/\s+/g, ""), o = []; for (let i = 0; i < t.length; i += 2) o.push(parseInt(t.slice(i, i + 2).padEnd(2, "0"), 16)); return o; };
const utf16 = (hex) => { let s = ""; const b = hexBytes(hex); for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode((b[i] << 8) | b[i + 1]); return s; };
export function parseCMap(txt) {
  const map = new Map(); let w = 1;
  for (const blk of txt.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) for (const m of blk[1].matchAll(/<([0-9A-Fa-f\s]+)>\s*<([0-9A-Fa-f\s]*)>/g)) { w = Math.max(w, m[1].replace(/\s+/g, "").length / 2); map.set(parseInt(m[1], 16), utf16(m[2])); }
  for (const blk of txt.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const m of blk[1].matchAll(/<([0-9A-Fa-f\s]+)>\s*<([0-9A-Fa-f\s]+)>\s*(?:<([0-9A-Fa-f\s]*)>|\[([^\]]*)\])/g)) {
      const lo = parseInt(m[1], 16), hi = Math.min(parseInt(m[2], 16), lo + 65535); w = Math.max(w, m[1].replace(/\s+/g, "").length / 2);
      if (m[3] != null) { const d = utf16(m[3]), last = d.length ? d.charCodeAt(d.length - 1) : 0; for (let c = lo; c <= hi; c++) map.set(c, d.slice(0, -1) + String.fromCharCode(last + (c - lo))); }
      else { const list = [...m[4].matchAll(/<([0-9A-Fa-f\s]*)>/g)].map((x) => utf16(x[1])); for (let c = lo; c <= hi && c - lo < list.length; c++) map.set(c, list[c - lo]); }
    }
  }
  return { map, w };
}
const refs = (s) => [...String(s || "").matchAll(/(\d+)\s+\d+\s+R/g)].map((x) => +x[1]);
// Every object in the file: its dictionary text and, if it has one, its (inflated) stream. Objects packed inside object streams are added too.
async function readObjects(u8, raw) {
  const objs = new Map(), starts = [...raw.matchAll(/(?:^|[\r\n\s])(\d+)\s+\d+\s+obj\b/g)];
  for (let i = 0; i < starts.length; i++) {
    const m = starts[i], at = m.index + m[0].length, endObj = raw.indexOf("endobj", at), stop = endObj < 0 ? raw.length : endObj;
    const body = raw.slice(at, stop), sm = body.match(/>>\s*stream\r?\n/);
    if (!sm) { objs.set(+m[1], { dict: body, data: null }); continue; }
    const dict = body.slice(0, sm.index + 2), ds = at + sm.index + sm[0].length, de = raw.indexOf("endstream", ds); if (de < 0) { objs.set(+m[1], { dict, data: null }); continue; }
    let data = u8.subarray(ds, de);
    if (/ASCII85Decode/.test(dict)) data = ascii85(data) || data; else if (/ASCIIHexDecode/.test(dict)) data = asciiHex(data);
    if (/FlateDecode/.test(dict)) { let cut = data.length; while (cut > 0 && (data[cut - 1] === 10 || data[cut - 1] === 13) && data.length - cut < 2) cut--; data = (await inflate(data.subarray(0, cut))) || (cut !== data.length ? await inflate(data) : null); }
    objs.set(+m[1], { dict, data });
  }
  for (const [, o] of [...objs]) if (/\/Type\s*\/ObjStm/.test(o.dict) && o.data) {
    const t = latin(o.data), n = +(o.dict.match(/\/N\s+(\d+)/) || [])[1], first = +(o.dict.match(/\/First\s+(\d+)/) || [])[1];
    if (!n || !first) continue; const nums = (t.slice(0, first).match(/\d+/g) || []).map(Number);
    for (let k = 0; k < n; k++) { const num = nums[2 * k], off = nums[2 * k + 1], next = k + 1 < n ? nums[2 * k + 3] : t.length - first; if (!objs.has(num)) objs.set(num, { dict: t.slice(first + off, first + next), data: null }); }
  }
  return objs;
}
const fontMapOf = (objs, dictText) => { // "/Font << /F7 7 0 R ... >>" (inline or through a reference)
  let d = String(dictText || ""); const ref = d.match(/^\s*(\d+)\s+\d+\s+R/); if (ref) d = (objs.get(+ref[1]) || {}).dict || "";
  const f = d.match(/\/Font\s*(?:(\d+)\s+\d+\s+R|<<([\s\S]*?)>>)/); if (!f) return {};
  const inner = f[1] ? ((objs.get(+f[1]) || {}).dict || "") : f[2], out = {};
  for (const m of inner.matchAll(/\/([^\s/<>\[\]()]+)\s+(\d+)\s+\d+\s+R/g)) out[m[1]] = +m[2];
  return out;
};
const decodeCodes = (bytes, cm) => { if (!cm) return String.fromCharCode(...bytes); let s = ""; const w = cm.w || 1; for (let i = 0; i + w <= bytes.length; i += w) { let c = 0; for (let j = 0; j < w; j++) c = (c << 8) | bytes[i + j]; s += cm.map.get(c) ?? ""; } return s; };
const litBytes = (s) => [...unescape(s)].map((c) => c.charCodeAt(0) & 255);
// Text of one page's content, using the page's fonts (name to character map).
export function pageText(content, cmaps) {
  const out = []; let cm = null, lastY = null, size = 12;
  const re = /\/([^\s/<>\[\]()]+)\s+([-\d.]+)\s+Tf|\[((?:<[0-9A-Fa-f\s]*>|\((?:\\.|[^)\\])*\)|[^\]<(])*)\]\s*TJ|<([0-9A-Fa-f\s]*)>\s*(Tj|'|")|\(((?:\\.|[^)\\])*)\)\s*(Tj|'|")|([-\d.]+)\s+([-\d.]+)\s+T[dD]|[-\d.]+\s+[-\d.]+\s+[-\d.]+\s+[-\d.]+\s+[-\d.]+\s+([-\d.]+)\s+Tm|T\*|ET/g;
  for (const m of content.matchAll(re)) {
    if (m[1] != null) { cm = cmaps[m[1]] || null; size = Math.abs(+m[2]) || 12; }
    else if (m[3] != null) out.push([...m[3].matchAll(/<([0-9A-Fa-f\s]*)>|\(((?:\\.|[^)\\])*)\)|(-?[\d.]+)/g)].map((x) => x[1] != null ? decodeCodes(hexBytes(x[1]), cm) : x[2] != null ? decodeCodes(litBytes(x[2]), cm) : (+x[3] < -250 ? " " : "")).join(""));
    else if (m[4] != null) out.push((m[5] === "Tj" ? "" : "\n") + decodeCodes(hexBytes(m[4]), cm));
    else if (m[6] != null) out.push((m[7] === "Tj" ? "" : "\n") + decodeCodes(litBytes(m[6]), cm));
    else if (m[8] != null) { if (Math.abs(+m[9]) > 0.5) out.push("\n"); else if (+m[8] > 1.1 * size) out.push(" "); } // a letter-by-letter file already holds its space glyphs; only a wide jump adds one
    else if (m[10] != null) { const y = Math.round(+m[10]); if (lastY !== null && Math.abs(y - lastY) > 2) out.push("\n"); lastY = y; }
    else out.push("\n");
  }
  return out.join("").replace(/[ \t]*\n[ \t]*/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[ \t]+/g, " ").trim();
}

export async function pdfText(buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf), raw = latin(u8), objs = await readObjects(u8, raw);
  const cm = new Map(); // font object number to its character map
  for (const [n, o] of objs) { const t = o.dict.match(/\/ToUnicode\s+(\d+)\s+\d+\s+R/); if (t && /\/Type\s*\/Font|\/Subtype\s*\/Type[0-3]|\/Subtype\s*\/TrueType/.test(o.dict)) { const so = objs.get(+t[1]); if (so && so.data) { const c = parseCMap(latin(so.data)); if (c.map.size) cm.set(n, c); } } }
  const pageObjs = [...objs].filter(([, o]) => /\/Type\s*\/Page\b(?!s)/.test(o.dict) && /\/Contents/.test(o.dict));
  const order = []; for (const [, o] of objs) if (/\/Type\s*\/Pages\b/.test(o.dict)) { const k = o.dict.match(/\/Kids\s*\[([^\]]*)\]/); if (k) order.push(...refs(k[1])); }
  const rank = (n) => { const i = order.indexOf(n); return i < 0 ? 1e9 + n : i; };
  pageObjs.sort((a, b) => rank(a[0]) - rank(b[0]));
  const all = {}; for (const [, o] of objs) Object.assign(all, fontMapOf(objs, o.dict));
  const pages = [], used = new Set();
  for (const [, o] of pageObjs) {
    const own = o.dict.match(/\/Resources\s*(\d+\s+\d+\s+R|<<[\s\S]*>>)/), fm = own ? fontMapOf(objs, own[1]) : all, cmaps = {};
    for (const [name, num] of Object.entries(fm)) if (cm.has(num)) cmaps[name] = cm.get(num);
    const cont = o.dict.match(/\/Contents\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/); let content = "";
    for (const r of cont ? refs(cont[1]) : []) { used.add(r); const so = objs.get(r); if (so && so.data) content += latin(so.data) + "\n"; }
    const text = Object.keys(cmaps).length ? pageText(content, cmaps) : textOps(content); if (text) pages.push(text);
  }
  // Streams that no page named (simple files, or pages Haq could not follow): the plain reader, as before.
  for (const [n, o] of objs) if (!used.has(n) && o.data && !/\/Type\s*\/(ObjStm|XRef|Font|Metadata)|\/Length1|\/Subtype\s*\/(Image|Type1C|CIDFontType)|\/N\s+\d+\s*\/First/.test(o.dict)) { const t = textOps(latin(o.data)); if (t && /\b(Tj|TJ)\b|BT/.test(latin(o.data))) pages.push(t); }
  return pages.join("\n");
}
