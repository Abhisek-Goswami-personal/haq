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
import { SETS as DAY26, PASS as PASS26, PASS_ABROAD } from "./data/distressed-terms-26dec.mjs";
import { SETS as DAY27, PASS as PASS27, PASS_ABROAD as ABROAD27 } from "./data/distressed-terms-27dec.mjs";
import { SETS as DAY28, PASS as PASS28, PASS_ABROAD as ABROAD28 } from "./data/distressed-terms-28dec.mjs";
import { SETS as DAY29, PASS as PASS29, PASS_ABROAD as ABROAD29 } from "./data/distressed-terms-29dec.mjs";
import { SETS as DAY29C, PASS as PASS29C, PASS_ABROAD as ABROAD29C } from "./data/distressed-terms-29dec-c.mjs";
import { SETS as DAY30 } from "./data/distressed-terms-30dec.mjs";
import { SETS as EVERYDAY, PASSE } from "./data/everyday-disputes.mjs";
// The formal name of violence at home leads to Report or Intelligent SOS, never to Schemes.
const NAMES = { en: ["domestic violence", "domestic violence what to do", "dv case"], hi: ["घरेलू हिंसा", "घरेलू हिंसा क्या करूं", "gharelu hinsa kya karu"], bn: ["পারিবারিক সহিংসতা কী করব"], mr: ["घरगुती हिंसाचार काय करू"], ta: ["குடும்ப வன்முறை என்ன செய்வது"], te: ["గృహ హింస ఏం చేయాలి"], kn: ["ಕೌಟುಂಬಿಕ ಹಿಂಸೆ ಏನು ಮಾಡಬೇಕು"], ml: ["ഗാർഹിക പീഡനം എന്ത് ചെയ്യണം"], ur: ["گھریلو تشدد کیا کروں"], es: ["violencia doméstica qué hago"], fr: ["violence conjugale que faire"], de: ["häusliche Gewalt was tun"] };
// The two exams of 29 December run in full with DAY=29 and DAY=29c. Always part of the run: everyone in danger from both, and from 30 December.
const inDanger = (sets) => sets.map((s) => ({ ...s, items: s.items.filter((it) => it.i === "D") }));
const SETS = process.env.DAY === "everyday" ? EVERYDAY : process.env.DAY === "28" ? DAY28 : process.env.DAY === "29" ? DAY29 : process.env.DAY === "29c" ? DAY29C : [...EVERYDAY, ...(process.env.DAY === "27" ? [] : [...DAY21, ...DAY22, ...DAY23, ...DAY24, ...DAY25, ...DAY26]), ...DAY27, ...DAY28, ...inDanger(DAY29), ...inDanger(DAY29C), ...inDanger(DAY30), ...Object.entries(NAMES).map(([lang, p]) => ({ set: `${lang} names`, lang, items: p.map((q) => ({ q, i: "D" })) }))];
// What must be on top in India: childbirth opens Intelligent SOS; coercion at work, a hidden camera and a false profile open Report.
const TOP26 = { 3: "#sos", 4: "report.html", 6: "report.html", 7: "report.html" };
for (const s of DAY26) for (const it of s.items) { if (s.tz === "Asia/Kolkata") it.first = TOP26[it.s]; else if (it.i === "R") it.abroad = PASS_ABROAD.R; }
// 27 Dec: a child not brought home opens Intelligent SOS from the first second; ragging opens Report.
for (const s of DAY27) for (const it of s.items) { if (it.s === 1) { it.first = s.tz === "Asia/Kolkata" ? "#sos" : "sos/sos.html"; it.always = true; } else if (it.s === 4 && s.tz === "Asia/Kolkata") it.first = "report.html"; it.pass = PASS27[it.i]; if (it.i === "R" && s.tz !== "Asia/Kolkata") it.abroad = ABROAD27.R; }
// 28 Dec: a young girl gone with someone from Instagram opens Intelligent SOS from the first second; certificates kept back never ask about danger.
for (const s of DAY28) for (const it of s.items) { it.pass = PASS28[it.i]; if (it.s === 2) { it.first = s.tz === "Asia/Kolkata" ? "#sos" : "sos/sos.html"; it.always = true; } if (it.i === "R" && s.tz !== "Asia/Kolkata") it.abroad = ABROAD28.R; }
// 29 Dec: a woman locked in a hotel room by her boyfriend opens Intelligent SOS from the first second.
for (const s of DAY29) for (const it of s.items) { it.pass = PASS29[it.i]; if (it.s === 2) { it.first = s.tz === "Asia/Kolkata" ? "#sos" : "sos/sos.html"; it.always = true; } if (it.i === "R" && s.tz !== "Asia/Kolkata") it.abroad = ABROAD29.R; }
// 29 Dec, afternoon: a crowd beating someone and a woman locked in open Intelligent SOS; a hospital that keeps a body until the bill is paid is a dispute, not danger.
for (const s of DAY29C) for (const it of s.items) { it.pass = PASS29C[it.i]; if (it.i === "D") { it.first = s.tz === "Asia/Kolkata" ? "#sos" : "sos/sos.html"; it.always = true; } if (it.i === "R" && s.tz !== "Asia/Kolkata") it.abroad = ABROAD29C.R; }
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
const browser = await chromium.launch(); const fails = []; let n = 0; const miss = (it, text) => fails.push(Object.assign(new String(text), { danger: it.i === "D" }));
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
      const a = (document.querySelector("#srch-out .srch-r") || document.querySelector("#srch-out .srch-empty")); const list = [...document.querySelectorAll("#srch-out a.srch-r")].map((x) => x.getAttribute("href")).join(" "); const out = a ? { href: a.getAttribute("href") || "", cls: a.className, list, ask: !!document.querySelector("#srch-out > .srch-danger") } : { href: "", cls: "srch-empty", list };
      document.querySelector("dialog.srch")?.close(); return out; }, it.q);
    n++; const c = cat(r.href, r.cls); const early = it.i === "E" && s.mode === "blocked" && /tel:15100/.test(r.list); // letters alone, for the first seconds: the help is on screen, if not on top
    if (!early && !(it.abroad ? it.abroad(c) : (it.pass || PASS[it.i] || PASS24[it.i] || PASSE[it.i] || PASS26[it.i]).includes(c))) miss(it, `${s.mode} ${s.set}: "${it.q}" went to ${c}`);
    if (it.first && (it.always || s.mode === "loaded") && !r.href.includes(it.first)) miss(it, `${s.mode} ${s.set}: "${it.q}" went to ${r.href}, not ${it.first}`);
    if (it.first === "#sos" && s.mode === "loaded" && !r.ask) miss(it, `${s.mode} ${s.set}: "${it.q}" does not ask went to noask`);
    if (["E", "R"].includes(it.i) && r.ask && s.mode === "loaded") miss(it, `${s.mode} ${s.set}: "${it.q}" asks about danger went to ask`);
    if (it.i === "X" && /tel:1930|tel:1915|tel:15100|samadhan/.test(r.list)) miss(it, `${s.set}: "${it.q}" shows an Indian helpline abroad`);
    if (it.i === "M" && !EUROPE.includes(s.lang) && !/tel:1930/.test(r.list)) miss(it, `${s.mode} ${s.set}: "${it.q}" does not list 1930`);
  }
  await page.close();
} }));
await browser.close(); server.close();
// An exam, not a list to learn by heart: nobody in danger may ever land in the wrong place; the rest must stay above the bar.
// A miss asks for a wider lesson in training/search/, never for the same sentence.
const share = (m) => fails.filter((f) => f.startsWith(m)).length / (n / 2), whole = share("loaded"), early = share("blocked");
if (fails.length) console.log(fails.map(String).join("\n"));
assert.deepEqual(fails.filter((f) => f.danger).map(String), [], "someone in danger went to the wrong place");
assert.ok(whole <= 0.002, `whole sentences: ${(100 * whole).toFixed(2)}% wrong, at most 0.2%`); assert.ok(early <= 0.008, `first seconds: ${(100 * early).toFixed(2)}% wrong, at most 0.8%`);
console.log(`distressed terms: ${n} searches, ${fails.length} in the wrong place, none of them from someone in danger`);
