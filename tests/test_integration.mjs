// Live test of the integration guide. It proves two things about "Add one module to your app":
// 1. The code on the page runs, using only the files the module table lists (in Node).
// 2. A small existing app that adds two modules works in a real browser under a strict policy, sends nothing out,
//    and refuses a pack that was changed.
// Needs a build first (for manifest.json): node scripts/build.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { execFileSync } from "node:child_process";

const root = path.resolve(new URL("..", import.meta.url).pathname);
const guide = fs.readFileSync(path.join(root, "docs/integration.md"), "utf8");
const part = guide.slice(guide.indexOf("## 3. Add one module to your app"), guide.indexOf("## 4. Write a rule pack"));

// The module table: which file and which packs each module needs.
const rows = part.split("\n").filter((l) => /^\| .*`app\/[\w-]+\.js`/.test(l)).map((l) => {
  const cells = l.split("|").map((c) => c.trim()), ticks = (c) => [...c.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  return { name: cells[1], file: ticks(cells[2])[0], packs: ticks(cells[3]) };
});
assert.equal(rows.length, 6, "the module table lists six modules");
const packFiles = (p) => p.includes("<app>") ? [p.replace("<app>", "uber")] : p.endsWith("*.json") ? fs.readdirSync(path.join(root, path.dirname(p))).filter((f) => f.endsWith(".json")).map((f) => path.join(path.dirname(p), f)) : [p];
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "haq-integration-"));

// A module must stand alone: it may not import any other file.
for (const r of rows) assert.doesNotMatch(fs.readFileSync(path.join(root, r.file), "utf8"), /^\s*import\s|import\(/m, `${r.file} imports nothing`);

// 1. Run the page's code with only the listed files.
const one = path.join(tmp, "node");
for (const r of rows) { copy(path.join(root, r.file), path.join(one, path.basename(r.file))); for (const p of r.packs.flatMap(packFiles)) copy(path.join(root, p), path.join(one, p)); }
copy(path.join(root, "dist/manifest.json"), path.join(one, "manifest.json"));
const blocks = [...part.matchAll(/```js\n([\s\S]*?)```/g)].map((m) => m[1]);
assert.ok(blocks.length >= 3, "the section has its code blocks");
fs.writeFileSync(path.join(one, "run.mjs"), `import { readFileSync } from "node:fs";
globalThis.fetch = async (p) => { const b = readFileSync(new URL(p, import.meta.url)); return { json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const noticeText = "We collect your name and email. Contact our data protection officer at dpo@example.com.", foundOutAt = "2026-12-10T19:40:00+05:30";
${blocks.join("\n")}
console.log(JSON.stringify({ rules: result.rules.length, live: live.length, routes: report.routes.length, likely: likely.length + check.length, laws: laws.length, timed: timed.length, scam: routesFor(scam, "IN", scamAnswers).length, steps: firstSteps(scam, scamAnswers).length, person: readPerson("my mother is 70 and a widow"), checked: !!checked.id }));`);
const got = JSON.parse(execFileSync(process.execPath, ["run.mjs"], { cwd: one, encoding: "utf8" }).trim().split("\n").pop());
for (const k of ["rules", "live", "routes", "likely", "laws", "timed", "scam", "steps"]) assert.ok(got[k] > 0, `the page's code returns ${k}`);
assert.deepEqual(got.person, { age: 70, sex: "woman" }); assert.equal(got.checked, true);

// 2. The sample app in a browser, with only the Report and Scam modules copied in.
const two = path.join(tmp, "app"), need = rows.filter((r) => /report-engine|scam-engine/.test(r.file));
for (const f of fs.readdirSync(path.join(root, "examples/module-in-your-app"))) copy(path.join(root, "examples/module-in-your-app", f), path.join(two, f));
for (const r of need) { copy(path.join(root, r.file), path.join(two, "haq", path.basename(r.file))); for (const p of r.packs.flatMap(packFiles)) copy(path.join(root, p), path.join(two, "haq", p)); }
copy(path.join(root, "dist/manifest.json"), path.join(two, "haq/manifest.json"));
let chromium; try { ({ chromium } = await import("playwright")); } catch { /* no browser here */ }
let browserNote = "browser step skipped (no playwright)";
if (chromium) {
  const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css" };
  const server = http.createServer((q, s) => { const f = path.join(two, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); if (!f.startsWith(two) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream", "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self'" }); s.end(fs.readFileSync(f)); });
  await new Promise((r) => server.listen(0, "127.0.0.1", r)); const origin = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();
  try {
    const page = await browser.newPage(), errs = [], out = [], missing = [];
    page.on("pageerror", (e) => errs.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
    page.on("request", (r) => { if (!r.url().startsWith(origin)) out.push(r.url()); }); page.on("response", (r) => { if (r.status() >= 400) missing.push(r.url()); });
    await page.goto(origin + "/"); await page.waitForFunction(() => /packs checked/.test(document.getElementById("status").textContent));
    await page.click("#go");
    const laws = await page.locator("#laws li").allInnerTexts(), hints = await page.locator("#hints p").allInnerTexts();
    assert.ok(laws.some((l) => /BNS 351/.test(l)), "the threat brings criminal intimidation"); assert.ok(hints.length >= 2, "the person's words suggest answers");
    assert.ok((await page.locator("#routes li").allInnerTexts()).some((l) => /1930/.test(l)), "India shows 1930");
    await page.selectOption("#country", "FR"); assert.ok((await page.locator("#routes li").allInnerTexts()).some((l) => /17Cyber/.test(l)), "France shows 17Cyber");
    await page.fill("#what", "My ride was late and the fare was too high."); await page.click("#go");
    assert.equal(await page.locator("#hints p").count(), 0, "an ordinary complaint suggests nothing");
    assert.deepEqual(errs, []); assert.deepEqual(out, [], "nothing leaves the app"); assert.deepEqual(missing, [], "no file is missing");
    // A changed pack is refused.
    const p = path.join(two, "haq/packs/scam/world.json"); fs.writeFileSync(p, fs.readFileSync(p, "utf8").replace("1930", "1931"));
    const bad = await browser.newPage(), thrown = []; bad.on("pageerror", (e) => thrown.push(e.message)); await bad.goto(origin + "/"); await bad.waitForTimeout(800);
    assert.ok(thrown.some((m) => /does not match manifest\.json/.test(m)), "a changed pack is refused"); assert.equal(await bad.locator("#routes li").count(), 0);
    browserNote = `sample app in a browser: ${laws.length} laws, ${hints.length} suggestions, changed pack refused`;
  } finally { await browser.close(); server.close(); }
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`integration ok: ${rows.length} modules stand alone, ${blocks.length} code blocks run with only the listed files; ${browserNote}`);
