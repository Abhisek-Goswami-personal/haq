// The calmer layout of 16 Dec 2026: one question at a time, no proof bundle from "Not sure", folds closed, steps in order,
// a search traced to every place the ad showed up. These run without the fold-opening helper, as a real person sees it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { quick, serve } from "./open.mjs";
const pdfText = (f) => [...readFileSync(f, "latin1").matchAll(/\(((?:\\.|[^()\\])*)\) '/g)].map((m) => m[1].replace(/\\([()\\])/g, "$1")).join("\n"); // the lines of Haq's simple PDF
const require = createRequire(import.meta.url);
let chromium = null; try { ({ chromium } = require("playwright")); } catch { try { ({ chromium } = require("/opt/npm-tools/node_modules/playwright")); } catch {} }
const WIN = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const start = async (b, opts) => { const page = await (await b.newContext({ acceptDownloads: true, ...opts })).newPage(); const errs = []; page.on("pageerror", (e) => errs.push(e.message)); return { page, errs }; };

test("quick check: one question at a time; all Not sure gives no score and no proof bundle; a real answer does", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const server = await serve(), origin = "http://127.0.0.1:" + server.address().port, b = await chromium.launch();
  try {
    const { page, errs } = await start(b, { viewport: { width: 390, height: 844 } });
    await page.goto(origin + "/phone/phone.html"); await page.locator("#country").selectOption("IN");
    assert.equal(await page.locator("#gate").evaluate((e) => e.classList.contains("set")), true, "the country shrinks to a row");
    assert.equal(await page.locator("#tipsdash").isVisible(), false, "tips are not under the checks"); assert.equal(await page.locator("#faq").isVisible(), false);
    assert.equal(await page.locator("#appscheck fieldset:not([hidden])").count(), 1);
    const n = await page.locator("#appscheck fieldset").count();
    await quick(page, Array(n).fill("unsure"));
    assert.match(await page.locator("#quickres").innerText(), /No result yet/i); assert.equal(await page.locator("#quickbundle").isVisible(), false);
    assert.equal(await page.locator("#bundledlqk").count(), 0, "Not sure alone gives no proof bundle"); assert.equal(await page.locator("#bundle").count(), 0);
    await page.locator("#quickagain").click(); await quick(page, ["many", ...Array(n - 1).fill("unsure")]);
    assert.match(await page.locator("#quickres").innerText(), /out of 100/); assert.match(await page.locator("#quickcount").innerText(), new RegExp(`1 of ${n} answered, ${n - 1} not sure`));
    const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("#bundledlqk").click()]), txt = pdfText(await dl.path());
    assert.match(txt, /PART 0: YOUR ANSWERS/); assert.match(txt, /Not sure \(not counted\)/); assert.match(txt, /NOT IN THIS BUNDLE \(not done\)/); assert.doesNotMatch(txt, /PART 1:/, "parts that were not done are left out");
    assert.equal(await page.locator("#quickmore").evaluate((d) => d.open), false);
    await page.locator("#t-help").click(); assert.equal(await page.locator("#faq").isVisible(), true); assert.equal(await page.locator("#cleardata").isVisible(), true);
    await page.locator("#t-know").click(); assert.equal(await page.locator("#tipsdash").isVisible(), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false, "no sideways scroll"); assert.deepEqual(errs, []);
  } finally { await b.close(); server.close(); }
});

test("full check: steps in order with the proof bundle last, folds closed, the deeper result explained, a search traced to each place", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const server = await serve(), origin = "http://127.0.0.1:" + server.address().port, b = await chromium.launch();
  try {
    const { page, errs } = await start(b, { viewport: { width: 1280, height: 800 }, userAgent: WIN });
    await page.goto(origin + "/phone/phone.html"); await page.locator("#country").selectOption("IN"); await page.locator("#t-build").click(); await page.locator("#dash1").waitFor({ timeout: 8000 });
    const order = await page.evaluate(() => ["fullhero", "minishield", "devicecard", "datacard", "deepcard", "habitscard", "askcard", "shieldcard", "browserbox", "proofbundle"].map((id) => document.getElementById(id)).map((e, i, a) => !!e && (i === 0 || !!(a[i - 1].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING))));
    assert.deepEqual(order, Array(10).fill(true), "apps, computer, habits, ask, report, then the proof bundle");
    for (const id of ["devicecard", "browserbox", "datasets", "shothow", "watchout"]) assert.equal(await page.locator("#" + id).evaluate((d) => d.open), false, id + " starts closed");
    assert.match(await page.locator("#askcard").innerText(), /optional/i); assert.match(await page.locator("#proofbundle h2").innerText(), /Last/);
    assert.ok((await page.evaluate(() => document.documentElement.scrollHeight)) < 8000, "the page is far shorter than before");
    const short = await page.locator("#apppool").evaluate((e) => e.clientHeight); await page.locator("#allapps").click(); assert.ok((await page.locator("#apppool").evaluate((e) => e.clientHeight)) > short, "Show all apps opens the list");
    await page.locator("#minishield").click(); assert.ok(await page.locator("#shield").isVisible());
    // the deeper check, in plain words
    await page.locator("#goterm").click(); await page.getByRole("button", { name: "It is open" }).click(); await page.getByRole("button", { name: "Next: paste the result" }).click();
    await page.locator("#v-term textarea").fill('"State","RemoteAddress","RemotePort","Process"\n"Established","142.250.80.46","443","chrome"\n"Established","91.2.3.4","5900","AnyDesk"\n"Established","13.4.5.6","8080","updater"\n');
    const plain = await page.locator("#termplain").innerText();
    assert.match(plain, /In plain words/i); assert.match(plain, /1 program worth a look/); assert.match(plain, /AnyDesk/); assert.match(plain, /What to do/); assert.match(plain, /not a virus scan/);
    await page.locator("#termout details.card", { hasText: "AnyDesk" }).locator("summary").first().click(); assert.match(await page.locator("#termout details.card", { hasText: "AnyDesk" }).innerText(), /What this means: This is a remote-control tool/);
    await page.locator("#termout details.card", { hasText: "chrome" }).locator("summary").first().click(); assert.match(await page.locator("#termout details.card", { hasText: "chrome" }).innerText(), /your web browser/);
    // the real case: searched on Google, the ad showed up in YouTube, Instagram, LinkedIn and on other websites
    await page.locator("#backsteps").click(); await page.locator("#gohabits").click();
    for (const n of ["YouTube", "Instagram", "LinkedIn", "Gmail"]) await page.locator("#v-habits .chips").first().getByRole("button", { name: n, exact: true }).click();
    await page.locator("#v-habits .noticed", { hasText: "I searched in one app" }).locator("input[type=checkbox]").check(); await page.locator("#searchfrom").selectOption("Google Search");
    for (const n of ["YouTube", "Instagram", "LinkedIn", "Other websites"]) await page.locator("#searchseen").getByRole("button", { name: n, exact: true }).click();
    const tr = await page.locator("#habitsout .trace").innerText();
    assert.match(tr, /How it reached YouTube\s*most direct/); assert.match(tr, /same company \(Google\)/); assert.match(tr, /How it reached Instagram\s*likely/); assert.match(tr, /Meta Pixel/); assert.match(tr, /LinkedIn Insight Tag/); assert.match(tr, /How it reached Other websites/);
    assert.match(tr, /Why you're seeing this ad/); assert.match(tr, /My Ad Center/); assert.match(tr, /Z to A/); assert.doesNotMatch(tr, /Most likely among your apps/, "a search is not blamed on the other apps you use");
    assert.equal(await page.locator("#habitsout .tstep").count(), 6); await page.locator("#habitsout .tstep summary").last().click(); assert.match(await page.locator("#habitsout .tstep").last().innerText(), /You searched in Google Search/);
    assert.match(tr, /Your answers fit how ad tracking normally works/, "the verdict says what it means"); assert.ok(tr.indexOf("How it reached YouTube") < tr.indexOf("Your answers fit"), "routes come first");
    assert.deepEqual(errs, []);
  } finally { await b.close(); server.close(); }
});

test("real case on a phone: one score everywhere, apps carried over, the letter is for a picked app, no zeros above the dashboard", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const server = await serve(), origin = "http://127.0.0.1:" + server.address().port, b = await chromium.launch();
  try {
    const { page, errs } = await start(b, { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36" });
    await page.goto(origin + "/phone/phone.html"); if (await page.locator("#welcomeskip").isVisible()) await page.locator("#welcomeskip").click();
    await page.locator("#country").selectOption("IN"); await page.waitForTimeout(400);
    assert.equal(await page.locator("#appscheck fieldset:not([hidden]) .opts").evaluate((e) => e.getBoundingClientRect().bottom < innerHeight - 70), true, "the first question's answers are on screen without scrolling");
    const n = await page.locator("#appscheck fieldset").count(); await quick(page, ["many", "one", "unsure", "none", "many"].slice(0, n));
    const res = await page.locator("#quickres").innerText(), q = res.match(/(\d+)–(\d+)\s+out of 100/);
    assert.ok(q, "quick score shown"); assert.match(res, /Take .+ away from the apps that do not need it/); assert.doesNotMatch(res.split("Fix these first")[1].split("\n").slice(0, 3).join(" "), /\?/, "a fix title is an instruction, not a question");
    await page.locator("#t-build").click(); await page.locator("#dash1").waitFor({ timeout: 8000 });
    assert.match(await page.locator("#minishield").innerText(), new RegExp(`Score ${q[1]}–${q[2]}`), "the full check shows the same score as the quick check");
    const top = await page.locator("#shieldcard").innerText(); assert.match(top, /counts your quick check answers/); assert.doesNotMatch(top, /Read 0 lines/); assert.equal(await page.locator("#stages").count(), 0, "no strip of zeros");
    await page.locator("#allapps").click(); for (const a of ["Instagram", "Swiggy"]) await page.locator("#apppool").getByRole("button", { name: a, exact: true }).click();
    assert.equal(await page.evaluate(() => { const c = [...document.querySelectorAll("#datacard .chips")].find((e) => /Instagram\s+×/.test(e.innerText)), p = document.getElementById("apppool"); return !!(c.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING); }), true, "picked apps sit above the list");
    await page.locator("#gohabits").click(); assert.deepEqual((await page.locator("#v-habits .chips").first().locator('button[aria-pressed="true"]').allInnerTexts()).sort(), ["Instagram", "Swiggy"], "apps from step 1 are already picked");
    await page.locator("#backsteps").first().click(); await page.locator("#emailsteps").click();
    assert.equal(await page.locator("#companysel").inputValue(), "other"); assert.match(await page.locator("#nocontact").innerText(), /no checked contact for Instagram/); assert.doesNotMatch(await page.locator("#proofout").textContent(), /Zomato/, "never an unrelated company");
    await page.locator("#writeto").getByRole("button", { name: "Swiggy", exact: true }).click(); assert.match(await page.locator("#proofout").textContent() + (await page.locator("#proofout textarea").first().inputValue().catch(() => "")), /Swiggy/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false); assert.deepEqual(errs, []);
  } finally { await b.close(); server.close(); }
});

test("bug hunt of 16 Dec: one score in the bundle too, same-answer tap, apps follow step 1, deeper result kept, loan tab only in India", async (t) => {
  if (!chromium) return t.skip("no playwright");
  const server = await serve(), origin = "http://127.0.0.1:" + server.address().port, b = await chromium.launch();
  try {
    const { page, errs } = await start(b, { viewport: { width: 1366, height: 768 }, userAgent: WIN });
    await page.goto(origin + "/phone/phone.html"); if (await page.locator("#welcomeskip").isVisible()) await page.locator("#welcomeskip").click();
    await page.locator("#country").selectOption("US"); assert.equal(await page.locator("#t-lend").isVisible(), false, "the RBI loan check is not offered outside India");
    await page.locator("#country").selectOption("IN"); assert.equal(await page.locator("#t-lend").isVisible(), true);
    const n = await page.locator("#appscheck fieldset").count(); await quick(page, Array(n).fill("many"));
    const q = (await page.locator(".scoreline b").innerText()).trim(); assert.doesNotMatch(q, /^(\d+)–\1$/, "a score with no spread is one number");
    // changing answers: tapping the answer already chosen moves on
    await page.locator("#quickagain").click(); await page.locator('#appscheck fieldset:not([hidden]) input[value="many"]').click(); assert.match(await page.locator("#quickcount").innerText(), n > 1 ? /Question 2 of/ : /answered/);
    await page.locator("#appscheck").getByRole("button", { name: /Next question|See my result/ }).first().waitFor(); while (await page.locator("#appscheck fieldset:not([hidden])").count()) await page.locator('#appscheck fieldset:not([hidden]) input[value="many"]').click();
    // letter from the quick result goes back to the quick result
    await page.locator("#quickletter").click(); assert.match(await page.locator("#backsteps").innerText(), /quick check result/); await page.locator("#backsteps").click(); assert.equal(await page.locator("#quickres").isVisible(), true);
    await page.locator("#t-build").click(); await page.locator("#dash1").waitFor({ timeout: 8000 });
    assert.match(await page.locator("#minishield").innerText(), new RegExp("Score " + q.replace(/[–-]/, "[–-]"))); assert.match(await page.locator("#quickfixes").innerText(), /Take .+ away from the apps/, "the report shows what to fix for that score");
    // apps follow step 1 both ways
    await page.locator("#allapps").click(); for (const a of ["Instagram", "Swiggy"]) await page.locator("#apppool").getByRole("button", { name: a, exact: true }).click();
    await page.locator("#gohabits").click(); await page.locator("#v-habits .chips").first().getByRole("button", { name: "YouTube", exact: true }).click(); await page.locator("#t-build").click();
    assert.equal(await page.locator("#fullhero").isVisible(), true, "the Full check tab goes back to its main screen"); await page.locator("#datacard .chips button", { hasText: "Swiggy" }).first().click(); await page.locator("#gohabits").click();
    assert.deepEqual((await page.locator("#v-habits .chips").first().locator('button[aria-pressed="true"]').allInnerTexts()).sort(), ["Instagram", "YouTube"], "removed in step 1 is removed here; added here stays");
    // the deeper check: empty paste is said plainly; a real one is kept on the step card and in the bundle
    await page.locator("#t-build").click(); await page.locator("#goterm").click(); await page.getByRole("button", { name: "It is open" }).click(); await page.getByRole("button", { name: "Next: paste the result" }).click();
    await page.locator("#v-term textarea").fill('"State","RemoteAddress","RemotePort","Process"\n'); assert.match(await page.locator("#termplain").innerText(), /found no connections/);
    await page.locator("#v-term textarea").fill('"State","RemoteAddress","RemotePort","Process"\n"Established","142.250.80.46","443","chrome"\n"Established","91.2.3.4","5900","AnyDesk"\n'); await page.locator("#termplain h2", { hasText: "worth a look" }).waitFor();
    await page.locator("#backsteps").click(); assert.match(await page.locator("#deepdone").innerText(), /2 programs talking to the internet\. Worth a look: AnyDesk/);
    const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("#bundledl").click()]), txt = pdfText(await dl.path());
    assert.match(txt, /PART 2E: PROGRAMS TALKING TO THE INTERNET/); assert.match(txt, /AnyDesk: Worth a look/i); 
    const scores = [...txt.matchAll(/score about (\d+(?:[–-]\d+)?) out of 100/gi)].map((m) => m[1].replace("-", "–")); assert.ok(scores.length >= 2 && new Set(scores).size === 1, "every score in the bundle is the same: " + scores.join(", "));
    assert.deepEqual(errs, []);
  } finally { await b.close(); server.close(); }
});
