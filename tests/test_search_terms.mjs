// Every distressed term from portfolio#258 must lead to the right place (first result), in all 12 languages and Hinglish.
// Run after the build: node tests/test_search_terms.mjs
import assert from "node:assert/strict";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { SETS, PASS } from "./data/distressed-terms.mjs";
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
const cat = (href, cls) => { if (/srch-empty/.test(cls)) return "none"; if (/sos/.test(href)) return "sos"; if (/tel:1930|scam|bank-fraud|cybercrime/.test(href)) return /scam/.test(href) ? "scam" : "money";
  if (/clock/.test(href)) return "breach"; if (/report/.test(href)) return "harass"; if (/benefits/.test(href)) return "schemes"; return "other"; };
const browser = await chromium.launch(); const fails = []; let n = 0;
await Promise.all(SETS.map(async (s) => {
  const page = await browser.newPage({ timezoneId: "Asia/Kolkata" }); await page.addInitScript((l) => localStorage.setItem("haq.lang", l), s.lang);
  await page.goto(`http://127.0.0.1:${server.address().port}/scam.html`); await page.waitForTimeout(800);
  for (const it of s.items) {
    const r = await page.evaluate(async (q) => { const m = await import("./search.js"); await m.openSearch(q);
      for (let i = 0; i < 40 && document.querySelector("#srch-out .srch-empty")?.textContent.includes("…"); i++) await new Promise((r) => setTimeout(r, 50));
      await new Promise((r) => setTimeout(r, 120));
      const a = (document.querySelector("#srch-out .srch-r") || document.querySelector("#srch-out .srch-empty")); const out = a ? { href: a.getAttribute("href") || "", cls: a.className } : { href: "", cls: "srch-empty" };
      document.querySelector("dialog.srch")?.close(); return out; }, it.q);
    n++; const c = cat(r.href, r.cls); if (!PASS[it.i].includes(c)) fails.push(`${s.set}: "${it.q}" went to ${c}`);
  }
  await page.close();
}));
await browser.close(); server.close();
assert.deepEqual(fails, [], `${fails.length} of ${n} terms went to the wrong place`);
console.log(`distressed terms: ${n} of ${n} lead to the right place`);
