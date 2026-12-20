// My own run through the new look as a user, phone size. Prints PASS/FAIL per check.
const { chromium } = require("/opt/npm-tools/node_modules/playwright");
const B = "http://localhost:8812/";
let fails = 0; const ok = (c, name, extra = "") => { if (!c) fails++; console.log(`${c ? "PASS" : "FAIL"} ${name}${extra ? " — " + extra : ""}`); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true }); const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 140))); p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 140)));
  const ext = []; p.on("request", (r) => { if (!r.url().startsWith("http://localhost:8812")) ext.push(r.url().slice(0, 80)); });
  const frame = async (file) => { await p.waitForTimeout(2500); return p.frames().find((x) => x !== p.mainFrame() && x.url().includes(file)); };
  let f, t;
  const section = async (name, fn) => { try { await fn(); } catch (e) { ok(false, name + ": could not finish", String(e).split("\n")[0].slice(0, 160)); await p.screenshot({ path: `/tmp/mine-stuck-${name.split(/\W/)[0]}.png` }); } };
  const shot = (n) => p.screenshot({ path: `/tmp/mine-${n}.png` });

  // Home and splash
  await p.goto(B); await p.waitForTimeout(500); ok(await p.locator("#splash").isVisible(), "opening animation shows"); await p.waitForTimeout(8600);
  ok(!(await p.locator("#splash").isVisible()), "opening animation ends by itself after 8 s"); // a tap or key ends it sooner (tested in the opener check)
  const tiles = await p.$$eval(".tile", (a) => a.map((x) => x.getAttribute("href"))); ok(tiles.length === 6, "home shows 6 feature tiles", tiles.join(" "));
  ok(await p.locator(".nx-emerg .em-sos").isVisible() && await p.locator(".nx-emerg .em-breach").isVisible(), "SOS and Data breach buttons on Home"); // inside a feature they sit in the top bar (checked below)
  // Search with good and wrong texts
  for (const q of ["someone is following me", "scam upi", "asdfghjkl qwerty", "<script>alert(1)</script>", "😀😀😀", "x".repeat(600), "मुझे धमकी दी"]) {
    await p.click("[data-search]"); await p.waitForTimeout(500); await p.fill("dialog.srch input", q); await p.waitForTimeout(900);
    const out = (await p.textContent("#srch-out")).trim(); const html = await p.innerHTML("#srch-out");
    ok(out.length > 0 && !/<script>alert/.test(html), `search "${q.slice(0, 24)}"`, out.slice(0, 70).replace(/\s+/g, " "));
    await p.click("dialog.srch .srch-x"); await p.waitForTimeout(250);
  }
  ok(!(await p.locator("dialog.srch[open]").count()), "search closes with its close button");
  // Dock and drawer
  // Bottom bar and menu: Home, Settings, About Haq; the three-line menu opens the features; inside a feature the bar is Home plus its steps
  const bar = () => p.$$eval(".nx-dock a, .nx-dock button", (a) => a.filter((x) => x.getClientRects().length).map((x) => [...x.querySelectorAll("span")].filter((e) => e.getClientRects().length).pop().textContent.trim()));
  let items = await bar(); ok(items.join("|") === "Home|Settings|About Haq", "bottom bar on Home is Home, Settings, About Haq", items.join(" | "));
  await p.click('.nx-dock [data-dk="settings"]'); await p.waitForTimeout(300); ok(await p.locator("#sheet-settings[open]").count() === 1, "Settings in the bar opens the settings sheet"); await p.keyboard.press("Escape");
  await p.click('.nx-dock [data-dk="about"]'); await p.waitForTimeout(900); ok(await p.evaluate(() => { const r = document.querySelector(".about").getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight - 100; }), "About Haq in the bar shows the About Haq section of Home");
  await p.click("#menu-btn"); await p.waitForTimeout(400); const dr = await p.$$eval("#drawer-nav a, #drawer-nav button", (a) => a.map((x) => x.textContent.trim())); ok(dr.length >= 10 && ["Report", "Scam", "Schemes", "Compliance", "Community", "Know your data", "Intelligent SOS", "Data breach", "FAQ", "How Haq works"].every((n) => dr.includes(n)), "the three-line menu lists every feature", dr.join(" | ").slice(0, 160));
  for (const f of ["report", "scam", "schemes", "compliance"]) { if (!(await p.locator("#drawer.open").count())) { await p.click("#menu-btn"); await p.waitForTimeout(400); } await p.click(`#drawer-nav a[href="#/f/${f}"]`); await p.waitForTimeout(700); ok((await p.evaluate(() => location.hash)) === `#/f/${f}`, `menu opens ${f}`); }
  await p.goto(B + "#/f/report"); await p.waitForTimeout(800); ok(await p.locator(".nx-emerg .em-sos").isVisible() && await p.locator(".nx-emerg .em-fraud").isVisible() && await p.locator(".nx-emerg .em-breach").isVisible() && !(await p.locator(".nx-top .nx-sosbtn").isVisible()), "inside a feature, the emergency bar shows SOS, Cyber fraud and Data breach (no copies in the top bar)"); let rf = await frame("report.html"); await rf.waitForSelector("#step-nav [data-go]", { state: "attached" }); await p.waitForTimeout(600);
  items = await bar(); ok(items.join("|") === "Home|Where|What|Who|Details|Proof|Review" && !items.includes("More") && (await p.$$(".nx-sub, #subdock")).length === 0, "inside Report the one bar is Home plus the six steps, no More", items.join(" | "));
  ok((await p.$eval("#dk-steps [aria-current]", (e) => e.textContent.trim())).includes("Where"), "the bar marks the current step");
  await p.click('#dk-steps [data-step="2"]'); await p.waitForTimeout(500); ok(await rf.evaluate(() => !document.querySelector('.step[data-step="1"]').hidden && !document.getElementById("error").hidden), "a tap on a later step cannot skip a required answer (the tool's own check stops it)");
  await rf.check('input[name="place"][value="in_person"]', { force: true }); await p.click('#dk-steps [data-step="1"]'); await p.waitForTimeout(500); ok(await rf.evaluate(() => !document.querySelector('.step[data-step="2"]').hidden) && (await p.$eval("#dk-steps [aria-current]", (e) => e.textContent.trim())).includes("What"), "with the answer given, the bar moves the tool to the next step and follows it");
  await p.goto(B + "#/f/report/how"); await p.waitForTimeout(1500); ok(await p.$eval("#dk-steps", (e) => e.hidden), "How it works is only the walkthrough: no steps in the bar");
  await p.goto(B + "#/f/report/faq"); await p.waitForTimeout(1200); await p.click('#dk-steps [data-step="0"]'); await p.waitForTimeout(2200); ok((await p.evaluate(() => location.hash)) === "#/f/report", "from Questions, a step in the bar opens the feature itself");
  await p.goto(B + "#/f/scam"); rf = await frame("scam.html"); await p.waitForTimeout(800); await p.click('#dk-steps [data-step="2"]'); await p.waitForTimeout(1200); ok((await p.evaluate(() => location.hash)) === "#/f/scam" && (await rf.evaluate(() => document.getElementById("s3").getBoundingClientRect().top)) < 200, "in Scam a step in the bar takes you to that part of the form");
  await p.goto(B + "#/f/compliance"); rf = await frame("compliance.html"); await p.click('#dk-steps [data-step="2"]'); await p.waitForTimeout(500); ok(await rf.evaluate(() => document.querySelector("main").dataset.view === "map"), "Compliance: the bar switches between the tool's three sections");
  await p.goto(B + "#/"); await p.waitForTimeout(600);

  // Report: three cases
  const report = async (place, type, who, expectChild) => {
    await p.goto("about:blank"); await p.goto(B + "#/f/report"); const f = await frame("report.html");
    await f.waitForSelector('input[name="place"]', { state: "attached" }); await f.waitForTimeout(500); // the form is built after the rule pack loads
    await f.click("#clear-all").catch(() => {}); await f.waitForTimeout(300);
    await f.check(`input[name="place"][value="${place}"]`, { force: true }); await f.click("#next");
    if (place === "app") { await f.waitForTimeout(300); const a = f.locator('input[name="app"], #platform, select#app').first(); if (await a.count()) { const tag = await a.evaluate((e) => e.tagName); if (tag === "SELECT") await a.selectOption({ index: 1 }); else await a.check({ force: true }).catch(() => {}); } if (!(await f.locator('input[name="type"]').first().isVisible())) await f.click("#next"); }
    await f.check(`input[name="type"][value="${type}"]`, { force: true }); await f.click("#next");
    await f.check(`input[name="who"][value="${who}"]`, { force: true });
    for (let i = 0; i < 16 && !(await f.locator("#go").isVisible()); i++) { if (await f.locator("#next").isVisible()) await f.click("#next"); await f.waitForTimeout(300); } // a slow machine can lose a tap: allow more tries
    const go = await f.locator("#go").isVisible(); if (go) { await f.locator('input[type="checkbox"]:visible').last().check({ force: true }).catch(() => {}); await f.locator('input[name="reviewer"], input[type="radio"]:visible').first().check({ force: true }).catch(() => {}); await f.click("#go"); await f.waitForTimeout(900); }
    const txt = await f.evaluate(() => document.body.innerText); const laws = [...new Set(txt.match(/\b(BNS|BNSS|POCSO|IT Act)[ \w,()]{0,14}/g) || [])];
    ok(go && laws.length > 0, `report ${place}/${type}/${who} reaches a route with laws`, laws.slice(0, 5).join("; "));
    ok(/POCSO/.test(txt) === expectChild, `report ${type}/${who}: child law ${expectChild ? "shown" : "not shown"}`);
  };
  await report("in_person", "physical", "man", false); await shot("report-man");
  await report("in_person", "sexual", "child", true);
  await report("app", "online", "woman", false);

  await section('Scam', async () => {
  await p.goto("about:blank"); await p.goto(B + "#/f/scam"); f = await frame("scam.html");
  await f.click("#go"); await f.waitForTimeout(500); t = await f.evaluate(() => document.body.innerText);
  ok(/Your next steps/i.test(t), "scam: empty form still gives general first steps (same as the old page)"); await f.click("#edit-answers"); await f.waitForTimeout(400);
  await f.selectOption("#country", "IN").catch(async () => f.selectOption("#country", { index: 1 })); await f.selectOption("#type", { index: 1 }); for (const [id, v] of [["#amount", "abc-!!"], ["#message", "<b>they took my money</b>"], ["#story", "<b>they took my money</b> " + "z".repeat(300)], ["#email", "not-an-email"], ["#phone", "abc"]]) if (await f.locator(id).isVisible()) await f.fill(id, v); await f.click("#go"); await f.waitForTimeout(900);
  t = await f.evaluate(() => document.body.innerText); const sh = await f.evaluate(() => document.body.innerHTML);
  ok(/1930|cybercrime/i.test(t), "scam: India report shows 1930 / cybercrime portal"); ok(!/<b>they took my money<\/b>/.test(sh), "scam: typed markup is shown as text, not run"); await shot("scam");

  });
  await section('Schemes', async () => {
  await p.goto("about:blank"); await p.goto(B + "#/f/schemes"); f = await frame("benefits.html"); if (await f.locator("#edit-answers").isVisible()) await f.click("#edit-answers");
  const ex = await f.$$eval("#example option", (o) => o.map((x) => x.value).filter(Boolean)); if (ex[0]) await f.evaluate((v) => { const e = document.querySelector("#example"); e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); }, ex[0]); await f.waitForTimeout(400); await f.click("#go"); await f.waitForTimeout(900);
  t = await f.evaluate(() => document.body.innerText); ok(/scheme|yojana/i.test(t) && /https?:|Apply|official/i.test(t), "schemes: sample person gets schemes with official links"); await shot("schemes");

  });
  await section('Compliance: three jobs', async () => {
  await p.goto("about:blank"); await p.goto(B + "#/f/compliance"); f = await frame("compliance.html");
  // The breach report asks for the country with chips; the notice check and the map ask in their own card.
  await f.click("#m-now"); await f.locator("#clock button:has-text('India'), button:has-text('India')").first().click(); await f.waitForTimeout(500);
  await f.click("#m-now").catch(() => {}); await f.waitForTimeout(600); t = await f.evaluate(() => document.body.innerText);
  ok(/CERT-In|6 hours|72 hours/i.test(t), "compliance: breach clock shows who to tell and by when", (t.match(/[^\n]*(CERT-In|72 hours)[^\n]*/) || [""])[0].slice(0, 90));
  await f.click('#views [data-view="notice"]'); await f.waitForTimeout(500); if (await f.locator("#reg-ok").isVisible()) { await f.selectOption("#reg-sel", "IN"); await f.click("#reg-ok"); await f.waitForTimeout(400); }
  for (const [name, text] of [["garbage", "asdf ;;;; 12345 ####"], ["empty", ""], ["real-ish", "We collect your email and phone. We share data with partners. Contact our grievance officer at privacy@example.com. You may withdraw consent."]]) {
    if (!(await f.locator("#notice").isVisible())) { ok(false, "compliance: notice box is visible"); break; } await f.fill("#notice", text); await f.click("#run"); await f.waitForTimeout(700); t = await f.evaluate(() => document.body.innerText);
    ok(t.length > 200 && !/undefined|NaN|\[object/.test(t), `compliance: notice check with ${name} text gives a clean answer`);
  }
  // The compliance map is compared with the old page in parity-old-vs-new.cjs (it needs a fresh page).
  await shot("compliance");

  });
  await section('Community', async () => {
  await p.goto("about:blank"); await p.goto(B + "#/f/community"); f = await frame("community.html"); const cl = await f.$$eval("a[href^='http']", (a) => a.filter((x) => x.getClientRects().length).map((x) => x.href)); ok(cl.some((h) => /github\.com\/.*discussions/.test(h)), "community: links to the discussions", String(cl.length) + " links");

  });
  await section('Know your data: five tabs', async () => {
  await p.goto("about:blank"); await p.goto(B + "#/f/phone"); f = await frame("phone.html"); await f.selectOption("#country", "IN"); await f.waitForTimeout(600);
  const tabs = await p.$$eval("#dk-steps [data-step]", (a) => a.filter((x) => !x.disabled).map((x) => x.textContent.trim())); ok(tabs.length === 5 && ["Quick", "Full", "Loan", "Did you know", "Help"].every((w) => tabs.some((t) => t.includes(w))), "know your data: its five checks are in Haq's bottom bar (Quick check, Full check, Loan app, Did you know, Help)", tabs.join(" | "));
  ok(!(await f.$eval("#tabs", (e) => e.getClientRects().length)), "know your data: no second tab bar inside the page");
  const ids = ["v-quick", "v-build", "v-lend", "v-know", "v-help"];
  for (let i = 0; i < 5; i++) { await p.click(`#dk-steps [data-step="${i}"]`); await f.waitForTimeout(700); const vis = await f.evaluate((id) => { const e = document.getElementById(id); return e && !e.hidden ? e.innerText.length : 0; }, ids[i]); const cur = await p.$eval("#dk-steps [aria-current]", (e) => e.dataset.step); ok(vis > 150 && cur === String(i), `know your data: bar step ${i + 1} opens ${ids[i]} and is marked`, vis + " chars"); }
  await p.click(`#dk-steps [data-step="1"]`); await f.waitForTimeout(400); await f.click("#gohabits"); await f.waitForTimeout(300); await f.fill("#habitsadd", "<img src=x onerror=alert(1)>"); await f.click("#habitsaddgo"); await f.fill("#habitsadd", "instagrm"); await f.click("#habitsaddgo"); await f.waitForTimeout(300);
  t = await f.textContent("#habitsout"); ok(/Instagram/.test(t) && /estimate/i.test(t) && !(await f.$("#v-habits img[src='x']")), "know your data: apps and habits handles a typo and a hostile name", t.slice(0, 80)); await shot("phone");

  });
  await section('SOS, breach, FAQ, How, tabs', async () => {
  await p.goto(B + "#/sos"); await p.waitForURL(/sos\/sos\.html/, { timeout: 5000 }).catch(() => {}); ok(/sos\/sos\.html/.test(p.url()) && await p.locator("#sos").isVisible() && await p.locator("#call0[href='tel:112']").isVisible(), "SOS opens the big button straight away, with Call 112");
  await p.goto(B + "#/f/sos"); await p.waitForTimeout(600); ok(await p.locator("a.btn[href='sos/sos.html']").isVisible(), "Intelligent SOS in the menu still explains it, with Open SOS");
  await p.goto(B + "#/breach"); f = await frame("compliance.html"); ok(!!f && /#clock/.test(f.url()), "Data breach opens the reporting clock");
  for (const r of ["#/f/report/how", "#/f/compliance/how/1", "#/f/report/faq", "#/faq", "#/how", "#/f/nope", "#/f/report/-1", "#/faq/a'b"]) { await p.goto(B + r); await p.waitForTimeout(900); const len = (await p.textContent("#view")).length + (await p.$$("#view iframe, #toolbox iframe, #view img")).length * 100; ok(len > 100, `route ${r} renders`); }
  });
  await section('Language and dark mode reach the tool', async () => {
  await p.goto(B + "#/f/report"); f = await frame("report.html"); await p.selectOption(".langbar select, #lang-select", "hi").catch(() => {}); await p.waitForTimeout(3000); f = p.frames().find((x) => x.url().includes("report.html")); t = f ? await f.evaluate(() => document.body.innerText) : ""; ok(/[ऀ-ॿ]{3,}/.test(t), "language switch reaches the tool (Hindi)");
  await p.selectOption(".langbar select, #lang-select", "en").catch(() => {}); await p.waitForTimeout(1500);
  await p.click(".theme-toggle, #theme-toggle").catch(() => {}); await p.waitForTimeout(600); f = p.frames().find((x) => x.url().includes("report.html")); ok((await f.evaluate(() => document.documentElement.dataset.theme)) === "dark", "dark mode reaches the tool");
  });
  await section('Clear data', async () => {
  await p.evaluate(() => { localStorage.setItem("haq-sos-contacts", "x"); localStorage.setItem("haq.lang", "en"); }); await p.click("#menu-btn"); await p.waitForTimeout(300); await p.click('#drawer-nav [data-act="clear"]'); await p.waitForTimeout(400); await p.click("#sc-go"); await p.waitForTimeout(1500);
  ok((await p.evaluate(() => Object.keys(localStorage).filter((k) => /^haq[.-]/.test(k)).length)) === 0, "Clear data removes Haq's saved items");
  });
  ok(errs.length === 0, "no page errors", errs.slice(0, 4).join(" || ")); ok(ext.length === 0, "no request left the site", ext.slice(0, 3).join(" "));
  console.log(`\n${fails} failed`); await b.close();
})().catch((e) => { console.log("SCRIPT STOPPED:", String(e).slice(0, 400)); process.exit(1); });
