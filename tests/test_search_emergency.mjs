// Outside India every emergency opens Intelligent SOS first, which knows the country's own number. In India the first result is SOS, Report, or a helpline.
// Things that are not emergencies must not open SOS. Run after the build: node tests/test_search_emergency.mjs
import assert from "node:assert/strict";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { LANGS, P, W } from "./data/emergencies.mjs";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || "/opt/npm-tools/node_modules/playwright");
const root = new URL("../dist/", import.meta.url).pathname;
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };
const server = http.createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(req.url.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  try { const f = await readFile(join(root, p)); res.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" }); res.end(f); } catch { res.writeHead(404); res.end(); }
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const CALM = ["weather today", "free ration card", "passport renewal scheme", "fake job offer asking fee", "check my privacy notice", "scholarship for students", "phishing email from my bank", "gdpr breach deadline", "kyc update sms", "widow pension"];
// 30 Dec: somebody who lost a job is never asked "Are you in danger now?", in any language ("fired" also means a gun).
const JOB = ["i was fired", "i got fired", "they fired me", "my boss fired me", "got sacked", "i lost my job", "me han despedido", "on m'a viré", "ich wurde gefeuert", "naukri se nikaal diya", "नौकरी से निकाल दिया", "চাকরি থেকে বের করে দিয়েছে"];
const jobs = [];
for (const tz of ["America/New_York", "Europe/Berlin", "Asia/Karachi", "Asia/Kolkata"]) LANGS.forEach((l, i) => jobs.push({ tz, lang: l === "hinglish" ? "hi" : l, set: l, q: [...P, ...W].map((r) => r[i]) }));
jobs.push({ tz: "America/New_York", lang: "en", set: "calm", q: CALM });
for (const tz of ["America/New_York", "Asia/Kolkata"]) jobs.push({ tz, lang: "en", set: "job", q: JOB });
// Twice: while the bigger model is still on its way (blocked), and once it has arrived.
jobs.push(...jobs.map((j) => ({ ...j, loaded: true })));
const browser = await chromium.launch(), fails = []; let n = 0;
await Promise.all([1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) {
  const page = await browser.newPage({ timezoneId: j.tz }); if (!j.loaded) await page.route("**/search-meaning.js", (r) => r.abort()); await page.addInitScript((l) => localStorage.setItem("haq.lang", l), j.lang);
  await page.goto(`http://127.0.0.1:${server.address().port}/scam.html`); await page.waitForTimeout(700);
  if (j.loaded) assert.ok(await page.evaluate(async () => (await import("./search-intent.js")).loadMeaning()));
  for (const q of j.q) {
    const first = await page.evaluate(async (q) => { const m = await import("./search.js"); await m.openSearch(q);
      for (let i = 0; i < 40 && document.querySelector("#srch-out .srch-empty")?.textContent.includes("…"); i++) await new Promise((r) => setTimeout(r, 50));
      await new Promise((r) => setTimeout(r, 60)); const h = (document.querySelector("#srch-out .srch-danger") ? "asked about danger, " : "") + (document.querySelector("#srch-out a.srch-r")?.getAttribute("href") || "none"); document.querySelector("dialog.srch")?.close(); return h; }, q);
    n++; const asked = first.startsWith("asked"), sos = first.replace("asked about danger, ", "").startsWith("sos/");
    const ok = j.set === "job" ? !asked && !(j.loaded && sos) : j.set === "calm" ? !sos : j.tz === "Asia/Kolkata" ? sos || /^report\.html|^tel:/.test(first.replace("asked about danger, ", "")) : sos;
    if (!ok) fails.push(`${j.loaded ? "loaded" : "blocked"} ${j.tz} ${j.set}: "${q}" went to ${first.slice(0, 60)}`);
  }
  await page.close();
} }));
await browser.close(); server.close();
if (process.env.LIST) console.log(fails.sort().join("\n"));
assert.equal(fails.length, 0, `${fails.length} of ${n} emergency searches went to the wrong place:\n${fails.slice(0, 40).join("\n")}`);
console.log(`emergencies: ${n} of ${n} searches open the right place`);
