// Runs the same steps on the old page and on the same tool inside the new look, and compares what comes out.
const { chromium } = require("/opt/npm-tools/node_modules/playwright");
const B = "http://localhost:8812/";
const inView = async (fr, sel) => fr.evaluate((s) => { const e = document.querySelector(s); if (!e) return "missing"; const r = e.getBoundingClientRect(); return r.width && r.top >= 0 && r.bottom <= innerHeight + 1 ? "in view" : `off (${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight})`; }, sel);
const flows = {
  report: { old: "report.html", next: "f/report", run: async (f) => {
    const log = [];
    await f.check('input[name="place"][value="in_person"]', { force: true }); log.push("next@1 " + await inView(f, "#next")); await f.click("#next");
    await f.check('input[name="type"][value="physical"]', { force: true }); log.push("next@2 " + await inView(f, "#next")); await f.click("#next");
    await f.check('input[name="who"][value="man"]', { force: true }); log.push("next@3 " + await inView(f, "#next"));
    for (let i = 0; i < 6; i++) { if (await f.locator("#go").isVisible().catch(() => false)) break; if (await f.locator("#next").isVisible().catch(() => false)) await f.click("#next"); await f.waitForTimeout(150); }
    if (await f.locator("#go").isVisible().catch(() => false)) await f.click("#go"); await f.waitForTimeout(600);
    const txt = await f.evaluate(() => document.body.innerText);
    const laws = [...new Set(txt.match(/\b(BNS|BNSS|POCSO|IT Act|IPC)[ \w,()]{0,18}/g) || [])];
    return { log, out: `laws:${laws.length} POCSO:${/POCSO/.test(txt)}`, laws: laws.slice(0, 8) };
  } },
  scam: { old: "scam.html", next: "f/scam", run: async (f) => {
    const sel = await f.evaluate(() => [...document.querySelectorAll("select")].map((s) => s.id + ":" + s.options.length));
    const btn = await f.evaluate(() => [...document.querySelectorAll("button")].filter((e) => e.getClientRects().length && !e.closest('header.top,.appnav:not(.tabsnav),.srch-pill,.home-search,footer,.emergency')).map((e) => e.textContent.trim().slice(0, 24)));
    return { log: [], out: `selects ${sel.join(",")} buttons ${btn.length}`, laws: btn.slice(0, 10) };
  } },
  schemes: { old: "benefits.html", next: "f/schemes", run: async (f) => ({ log: [], out: "inputs " + await f.evaluate(() => [...document.querySelectorAll("input,select,button")].filter((e) => e.getClientRects().length && !e.closest('header.top,.appnav:not(.tabsnav),.srch-pill,.home-search,footer,.emergency')).length), laws: [] }) },
  compliance: { old: "compliance.html", next: "f/compliance", run: async (f) => {
    // The breach report: "Just now", then the India chip, then compare who to tell and by when.
    await f.click("#m-now"); await f.locator("button:has-text('India')").first().click(); await f.waitForTimeout(700);
    const t = await f.evaluate(() => document.querySelector("#clock")?.innerText || document.body.innerText);
    return { log: [], out: "clock text " + t.replace(/\d+ (min|h|d)\b[^\n]*/g, "").length, laws: [...new Set(t.match(/\b(CERT-In|Data Protection Board|RBI|SEBI|6 hours|72 hours)\b/g) || [])] };
  } },
  map: { old: "compliance.html", next: "f/compliance", run: async (f) => {
    await f.click('#views [data-view="map"]'); await f.waitForTimeout(700); if (await f.locator("#reg-ok").isVisible()) { await f.selectOption("#reg-sel", "IN"); await f.click("#reg-ok"); await f.waitForTimeout(400); }
    await f.evaluate(() => { const d = document.querySelector("#m-example")?.closest("details"); if (d) d.open = true; });
    await f.selectOption("#m-example", { index: 1 }); await f.click("#m-run"); await f.waitForTimeout(800);
    const t = await f.evaluate(() => document.querySelector("#m-results")?.innerText || "");
    return { log: [], out: "map result " + t.length + " chars", laws: [...new Set(t.match(/\b(DPDP|GDPR|ISO[ /]?\d+|IT Act|CERT-In)[^\n]{0,20}/g) || [])].slice(0, 12) };
  } },
  phone: { old: "phone/phone.html", next: "f/phone", run: async (f) => {
    await f.waitForTimeout(2500); await f.selectOption("#country", "IN"); await f.waitForTimeout(600);
    const tabs = await f.evaluate(() => [...document.querySelectorAll("#tabs [role=tab], #tabs button")].filter((e) => e.getClientRects().length && !e.closest('header.top,.appnav:not(.tabsnav),.srch-pill,.home-search,footer,.emergency')).map((e) => e.textContent.trim()));
    return { log: ["tabs " + await inView(f, "#tabs")], out: "tabs " + tabs.join("|"), laws: [] };
  } },
};
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const [w, h] of [[390, 844], [1440, 900]]) for (const [id, fl] of Object.entries(flows)) {
    const res = {};
    for (const side of ["old", "new"]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage(); const errs = [];
      p.on("pageerror", (e) => errs.push(String(e).slice(0, 120)));
      await p.goto(B + (side === "old" ? fl.old : "#/" + fl.next)); await p.waitForTimeout(side === "old" ? 1500 : 3000);
      const f = side === "old" ? p.mainFrame() : p.frames().find((x) => x !== p.mainFrame() && x.url().includes(fl.old.split("/").pop()));
      try { res[side] = f ? await fl.run(f) : { out: "NO FRAME", log: [], laws: [] }; } catch (e) { res[side] = { out: "FAILED " + String(e).slice(0, 200), log: [], laws: [] }; }
      res[side].errs = errs; await p.screenshot({ path: `/tmp/flow-${w}-${id}-${side}.png` }); await ctx.close();
    }
    const same = res.old.out === res.new.out && JSON.stringify(res.old.laws) === JSON.stringify(res.new.laws) && !/^(FAILED|NO FRAME)/.test(res.old.out); // a step that fails on both sides is not a pass if (!same) bad++;
    console.log(`${same ? "SAME" : "DIFF"} ${w} ${id}\n  old: ${res.old.out} ${res.old.errs}\n  new: ${res.new.out} ${res.new.errs}${same ? "" : "\n  old " + JSON.stringify(res.old.laws) + "\n  new " + JSON.stringify(res.new.laws)}`);
  }
  console.log("differences:", bad); await b.close();
})();
