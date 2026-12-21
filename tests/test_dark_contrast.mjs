// Dark mode keeps grey text readable (team check 21 Dec, N1): bottom bar labels and the search hint need 4.5:1.
// Run after the build: node tests/test_dark_contrast.mjs
import assert from "node:assert/strict";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || "/opt/npm-tools/node_modules/playwright");
const root = new URL("../dist/", import.meta.url).pathname;
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };
const server = http.createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(req.url.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  try { const f = await readFile(join(root, p === "/" ? "index.html" : p)); res.writeHead(200, { "content-type": types[extname(p === "/" ? "index.html" : p)] || "application/octet-stream" }); res.end(f); }
  catch { res.writeHead(404); res.end(); }
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme: "dark" });
await ctx.addInitScript(() => { try { localStorage.setItem("haq-theme", "dark"); localStorage.setItem("haq.seen", "1"); sessionStorage.setItem("haq-opened", "1"); } catch {} });
const page = await ctx.newPage();
await page.goto(`http://127.0.0.1:${server.address().port}/#/f/scam`);
await page.waitForTimeout(1200);
const r = await page.evaluate(() => {
  document.documentElement.dataset.theme = "dark";
  const rgb = (c) => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const soft = getComputedStyle(document.documentElement).getPropertyValue("--soft").trim();
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  return { soft, bg, ratio: ratio(hex(soft), hex(bg)) };
});
assert.ok(r.ratio >= 4.5, `dark --soft ${r.soft} on ${r.bg} is ${r.ratio.toFixed(2)}:1, needs 4.5:1`);
console.log(`dark contrast: --soft ${r.soft} on ${r.bg} = ${r.ratio.toFixed(1)}:1`);
await browser.close(); server.close();
