// Re-shoots the walk-throughs of Report, Scam, Schemes, the privacy notice check, the breach clock and Community from the
// new look (each tool as it opens inside the home page), phone and laptop, and writes each step's hotspot from where the
// control really is. Tips stay as they are in the tour files. LAB=http://localhost:8812 node tests/lab/shoot-tool-tours.mjs [tour]
import { chromium } from "/opt/npm-tools/node_modules/playwright/index.mjs";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const origin = process.env.LAB || "http://localhost:8812", only = process.argv[2], OUT = process.env.OUT || new URL("../../app/next/tours/", import.meta.url).pathname; // OUT=<folder>/ to shoot for the knowledge base
const T = { // per step: [what to do first (or null), what to point at]
  report: { at: "f/report", file: "report.html", steps: [
    [null, 'label:has(input[name="place"][value="app"])'],
    [async (f) => { await f.check('input[name="place"][value="app"]', { force: true }); await f.selectOption("#platform", { label: "Uber" }); }, "#platform"],
    [async (f) => { await f.click("#next"); }, 'label:has(input[name="type"][value="verbal"])'],
    [async (f) => { await f.check('input[name="type"][value="verbal"]', { force: true }); await f.click("#next"); }, 'label:has(input[name="who"][value="woman"])'],
    [async (f) => { await f.check('input[name="who"][value="woman"]', { force: true }); }, "#quick"],
    [async (f) => { await f.click("#quick"); await f.waitForTimeout(900); }, "#result h3:has-text('What the law may say')"],
    [null, "#result h3:has-text('Your route, step by step')"]] },
  scam: { at: "f/scam", file: "scam.html", steps: [
    [null, "#country"], [null, "#type"],
    [async (f) => { await f.selectOption("#type", { index: 1 }); }, "#go"],
    [async (f) => { await f.click("#go"); await f.waitForTimeout(900); }, "#r-title"]] },
  schemes: { at: "f/schemes", file: "benefits.html", steps: [
    [null, "#describe-me textarea, textarea"],
    [async (f) => { await f.locator("#describe-me textarea, textarea").first().fill("I am a 62 year old woman, a farmer in Bihar"); await f.waitForTimeout(700); }, "#describe-me"],
    [null, "#describe-me button"],
    [async (f) => { await f.locator("#describe-me button").first().click().catch(() => {}); await f.waitForTimeout(500); }, "#go"],
    [async (f) => { await f.click("#go"); await f.waitForTimeout(900); }, "#r-title"]] },
  laws: { at: "f/compliance", file: "compliance.html", steps: [
    [async (f) => { await f.locator("#views >> text=/notice/i").first().click(); await f.waitForTimeout(600); }, "#reg-pick, #reg"],
    [null, "#law-all summary"],
    [async (f) => { await f.click("#law-all summary"); await f.waitForTimeout(500); }, "#law-list"]] },
  clock: { at: "f/compliance", file: "compliance.html", steps: [
    [null, "#m-now"],
    [async (f) => { await f.click("#m-now"); await f.waitForTimeout(400); }, "#clock button:has-text('India')"],
    [async (f) => { await f.locator("#clock button:has-text('India')").first().click(); await f.waitForTimeout(800); }, "#m-clock-list"],
    [null, "#m-clock-list input[type=checkbox]"]] },
  // Tours of the home page itself (no "file": the steps run on the page, not inside a tool).
  home: { at: "", steps: [[null, "[data-search]"], [null, "#fact"], [null, "#fact-next"], [null, ".tiles"]] },
  search: { at: "", steps: [[null, "[data-search]"],
    [async (f) => { await f.click("[data-search]"); await f.fill("#srch-q", "someone is posting my photos online"); await f.waitForTimeout(700); }, "#srch-q"],
    [null, "a.srch-r"]] },
  hindi: { at: "", steps: [[null, "#langbar select"], [async (f) => { await f.selectOption("#langbar select", "hi"); await f.waitForTimeout(900); }, ".nx-hero h1"]] },
  dark: { at: "", steps: [[null, "#theme-toggle"], [async (f) => { await f.click("#theme-toggle"); await f.waitForTimeout(500); }, ".nx-hero h1"]] },
  // More tools, used by the knowledge base.
  map: { at: "f/compliance", file: "compliance.html", steps: [
    [async (f) => { await f.click('#views [data-view="map"]'); await f.waitForTimeout(600); const c = f.locator("#reg-sel"); if (await c.isVisible().catch(() => false)) { await c.selectOption({ label: "India" }).catch(() => {}); await f.click("#reg-go").catch(() => {}); } await f.waitForTimeout(400); }, "#m-describe textarea"],
    [async (f) => { await f.fill("#m-describe textarea", "We run a payments app for shops in India and the EU"); await f.waitForTimeout(700); }, "#m-describe"],
    [null, "#m-describe button"],
    [async (f) => { await f.locator("#m-describe button").first().click(); await f.waitForTimeout(600); if (!(await f.locator("#m-res-h").isVisible().catch(() => false))) await f.click("#m-run"); await f.waitForTimeout(900); }, "#m-res-h"]] },
  privacy: { at: "f/compliance", file: "compliance.html", steps: [
    [async (f) => { await f.click('#views [data-view="notice"]'); await f.waitForTimeout(600); const c = f.locator("#reg-sel"); if (await c.isVisible().catch(() => false)) { await c.selectOption({ label: "India" }).catch(() => {}); await f.click("#reg-go").catch(() => {}); } await f.waitForTimeout(400); }, "#sample"],
    [async (f) => { await f.click("#sample"); await f.waitForTimeout(500); }, "#run"],
    [async (f) => { await f.click("#run"); await f.waitForTimeout(1200); }, "#results"]] },
  online: { at: "f/report", file: "report.html", steps: [
    [async (f) => { await f.check('input[name="place"][value="app"]', { force: true }); await f.selectOption("#platform", { label: "Instagram" }); await f.click("#next"); await f.check('input[name="type"][value="online"]', { force: true }); await f.click("#next"); await f.check('input[name="who"][value="woman"]', { force: true });
      for (let i = 0; i < 6 && !(await f.locator("#go").isVisible().catch(() => false)); i++) { await f.click("#next"); await f.waitForTimeout(200); } await f.check('input[name="reviewer"][value="self"]', { force: true }); await f.check("#confirm", { force: true }); }, "#go"],
    [async (f) => { await f.click("#go"); await f.waitForTimeout(900); }, "#result h3:has-text('Your route, step by step')"],
    [null, "#result h3:has-text('Your complaints')"]] },
  community: { at: "f/community", file: "community.html", steps: [[null, "main h1, main .lead"], [null, "a.btn:has-text('Open the discussions')"]] },
};
const browser = await chromium.launch(); let bad = 0;
for (const [tour, def] of Object.entries(T)) { if (only && only !== tour) continue;
  for (const [kind, w, h, scale] of [["phone", 390, 844, 2], ["web", 1280, 800, 1]]) {
    const name = `${tour}-${kind}`; if (!existsSync(OUT + name + ".json")) continue; const old = JSON.parse(readFileSync(OUT + name + ".json", "utf8")); if (old.steps.length !== def.steps.length) { console.log("SKIP " + name + ": step count differs"); bad++; continue; }
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, timezoneId: "Asia/Kolkata", locale: "en-IN" }); await ctx.addInitScript(() => { try { sessionStorage.setItem("haq.welcome", "seen"); sessionStorage.setItem("haq.splash", "1"); localStorage.setItem("haq.tips", "off"); } catch {} });
    const page = await ctx.newPage(); page.setDefaultTimeout(6000); await page.goto(`${origin}/#/${def.at}`); await page.waitForTimeout(3200);
    const f = def.file ? page.frames().find((x) => x !== page.mainFrame() && x.url().includes(def.file)) : page; if (!f) { console.log("FAIL " + name + ": tool did not open"); bad++; await ctx.close(); continue; }
    const tourOut = { w, h, steps: [] }; const pct = (v, of) => Math.round((v / of) * 10000) / 100;
    for (const [i, [act, hot]] of def.steps.entries()) { try {
        if (act) await act(f); const el = f.locator(hot).first(); await el.waitFor({ state: "visible" }); await el.evaluate((e) => e.scrollIntoView({ block: e.getBoundingClientRect().height > innerHeight * 0.6 ? "start" : "center" })); await page.waitForTimeout(450);
        const b = await el.boundingBox(); if (b && b.y < 0) { b.height += b.y; b.y = 0; } if (!b || b.height < 20 || b.y + 40 > h) throw new Error("the control is off the screen");
        const img = `${name}-${i + 1}.jpg`; await page.screenshot({ path: OUT + img, type: "jpeg", quality: 82 });
        tourOut.steps.push({ img, x: pct(Math.max(b.x, 0), w), y: pct(b.y, h), w: pct(Math.min(b.width, w - Math.max(b.x, 0)), w), h: pct(Math.min(b.height, h - b.y), h), tip: old.steps[i].tip });
      } catch (e) { console.log(`FAIL ${name} step ${i + 1}: ${String(e).split("\n")[0].slice(0, 110)}`); bad++; break; } }
    if (tourOut.steps.length === def.steps.length) { writeFileSync(OUT + name + ".json", JSON.stringify(tourOut, null, 1) + "\n"); console.log("ok   " + name); }
    await ctx.close(); } }
await browser.close(); process.exit(bad ? 1 : 0);
