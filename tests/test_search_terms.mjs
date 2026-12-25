// Every distressed term from portfolio#258 must lead to the right place (first result), in all 12 languages and Hinglish.
// Run after the build: node tests/test_search_terms.mjs
import assert from "node:assert/strict";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { SETS as DAY21, PASS } from "./data/distressed-terms.mjs";
import { SETS as DAY22 } from "./data/distressed-terms-22dec.mjs";
import { SETS as DAY23 } from "./data/distressed-terms-23dec.mjs";
import { SETS as DAY24, PASS as PASS24 } from "./data/distressed-terms-24dec.mjs";
import { SETS as DAY25 } from "./data/distressed-terms-25dec.mjs";
import { SETS as EVERYDAY, PASSE } from "./data/everyday-disputes.mjs";
// The formal name of violence at home leads to Report or Intelligent SOS, never to Schemes.
const NAMES = { en: ["domestic violence", "domestic violence what to do", "dv case"], hi: ["घरेलू हिंसा", "घरेलू हिंसा क्या करूं", "gharelu hinsa kya karu"], bn: ["পারিবারিক সহিংসতা কী করব"], mr: ["घरगुती हिंसाचार काय करू"], ta: ["குடும்ப வன்முறை என்ன செய்வது"], te: ["గృహ హింస ఏం చేయాలి"], kn: ["ಕೌಟುಂಬಿಕ ಹಿಂಸೆ ಏನು ಮಾಡಬೇಕು"], ml: ["ഗാർഹിക പീഡനം എന്ത് ചെയ്യണം"], ur: ["گھریلو تشدد کیا کروں"], es: ["violencia doméstica qué hago"], fr: ["violence conjugale que faire"], de: ["häusliche Gewalt was tun"] };
const SETS = process.env.DAY === "everyday" ? EVERYDAY : [...EVERYDAY, ...(process.env.DAY === "25" ? [] : [...DAY21, ...DAY22, ...DAY23, ...DAY24]), ...DAY25, ...Object.entries(NAMES).map(([lang, p]) => ({ set: `${lang} names`, lang, items: p.map((q) => ({ q, i: "D" })) }))];
const EUROPE = ["es", "fr", "de"];
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || "/opt/npm-tools/node_modules/playwright");
const root = new URL("../dist/", import.meta.url).pathname;
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };
const server = http.createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(req.url.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  try { const f = await readFile(join(root, p === "/" ? "index.html" : p)); res.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" }); res.end(f); }
  catch { res.writeHead(404); res.end(); }
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const cat = (link, cls) => { const href = link.replace(/#(said|describe)=.*/, ""); if (/srch-empty/.test(cls)) return "none"; if (/sos/.test(href)) return "sos"; if (/tel:1930|scam|bank-fraud|cybercrime/.test(href)) return /scam/.test(href) ? "scam" : "money";
  if (/tel:(1915|15100)|samadhan/.test(href)) return "rights"; if (/clock/.test(href)) return "breach"; if (/report|tel:181/.test(href)) return "harass"; if (/benefits/.test(href)) return "schemes"; return "other"; };
const browser = await chromium.launch(); const fails = []; let n = 0;
// Twice: while the bigger model is still on its way (blocked), and once it has arrived. ONLY=loaded or ONLY=blocked runs one of them.
const queue = ["loaded", "blocked"].filter((m) => !process.env.ONLY || process.env.ONLY === m).flatMap((mode) => SETS.map((s) => ({ ...s, mode })));
await Promise.all([1, 2, 3, 4].map(async () => { for (let s; (s = queue.shift());) {
  const page = await browser.newPage({ timezoneId: s.tz || "Asia/Kolkata" }); if (s.mode === "blocked") await page.route("**/search-meaning.js", (r) => r.abort()); await page.addInitScript((l) => localStorage.setItem("haq.lang", l), s.lang);
  await page.goto(`http://127.0.0.1:${server.address().port}/scam.html`); await page.waitForTimeout(800);
  if (s.mode === "loaded") assert.ok(await page.evaluate(async () => (await import("./search-intent.js")).loadMeaning()));
  for (const it of s.items) {
    const r = await page.evaluate(async (q) => { const m = await import("./search.js"); await m.openSearch(q);
      for (let i = 0; i < 40 && document.querySelector("#srch-out .srch-empty")?.textContent.includes("…"); i++) await new Promise((r) => setTimeout(r, 50));
      await new Promise((r) => setTimeout(r, 15));
      const a = (document.querySelector("#srch-out .srch-r") || document.querySelector("#srch-out .srch-empty")); const list = [...document.querySelectorAll("#srch-out a.srch-r")].map((x) => x.getAttribute("href")).join(" "); const out = a ? { href: a.getAttribute("href") || "", cls: a.className, list } : { href: "", cls: "srch-empty", list };
      document.querySelector("dialog.srch")?.close(); return out; }, it.q);
    n++; const c = cat(r.href, r.cls); const early = it.i === "E" && s.mode === "blocked" && /tel:15100/.test(r.list); // letters alone, for the first seconds: the help is on screen, if not on top
    if (!early && !(PASS[it.i] || PASS24[it.i] || PASSE[it.i]).includes(c)) fails.push(`${s.mode} ${s.set}: "${it.q}" went to ${c}`);
    if (it.first && s.mode === "loaded" && !r.href.includes(it.first)) fails.push(`${s.mode} ${s.set}: "${it.q}" went to ${r.href}, not ${it.first}`);
    if (it.i === "X" && /tel:1930|tel:1915|tel:15100|samadhan/.test(r.list)) fails.push(`${s.set}: "${it.q}" shows an Indian helpline abroad`);
    if (it.i === "M" && !EUROPE.includes(s.lang) && !/tel:1930/.test(r.list)) fails.push(`${s.mode} ${s.set}: "${it.q}" does not list 1930`);
  }
  await page.close();
} }));
await browser.close(); server.close();
assert.deepEqual(fails, [], `${fails.length} of ${n} terms went to the wrong place`);
console.log(`distressed terms: ${n} of ${n} lead to the right place`);
