// Haq attack simulation. Usage: node attack.mjs <port> <label>
import { chromium, devices } from "playwright";
import { writeFileSync } from "node:fs";
const PORT = process.argv[2], LABEL = process.argv[3] || "";
const BASE = `http://127.0.0.1:${PORT}`;
const P = `"><img src=x id=pwn1 onerror="window.__pwn='img'"><svg id=pwn2 onload="window.__pwn='svg'"></svg><script id=pwn3>window.__pwn='script'</script><a id=pwn4 href="javascript:window.__pwn='href'">x</a>' onmouseover='window.__pwn=1' {{7*7}} \${7*7} &bcc=attacker@evil.test%0D%0ABcc:attacker@evil.test`;
const findings = [], requests = [], csp = [];
const b = await chromium.launch();
async function page(lang = "en", init = null) {
  const ctx = await b.newContext({ ...devices["iPhone 13"], permissions: ["geolocation"], geolocation: { latitude: 23.83, longitude: 91.28, accuracy: 10 } });
  const p = await ctx.newPage();
  await p.addInitScript(([l, init]) => {
    try { localStorage.setItem("haq.lang", l); if (init) for (const [k, v] of Object.entries(init)) localStorage.setItem(k, v); } catch {}
    window.print = () => { window.__printed = 1; };
    window.open = (u) => { window.__opened = String(u); return null; };
  }, [lang, init]);
  p.on("request", (r) => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith("data:") && !u.startsWith("blob:")) requests.push(u); });
  p.on("console", (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) csp.push(m.text().slice(0, 160)); });
  p.on("dialog", (d) => { findings.push(`dialog opened: ${d.message()}`); d.dismiss(); });
  return p;
}
async function check(p, where) {
  const r = await p.evaluate(() => {
    const els = [...document.querySelectorAll("#pwn1,#pwn2,#pwn3,#pwn4,[onmouseover],[onerror],[onload]")].filter((e) => !e.closest("textarea"));
    const pp = document.getElementById("pack-print");
    return { pwn: window.__pwn || null, els: els.map((e) => e.outerHTML.slice(0, 80)), print: pp ? /<img src=x|<svg id=pwn|<script id=pwn/.test(pp.innerHTML) : false,
      mailto: [...document.querySelectorAll('a[href^="mailto:"]')].map((a) => a.getAttribute("href")).filter((h) => /[\r\n]|%0D%0ABcc|&bcc=/i.test(decodeURIComponent(h.split("?")[1] || "").replace(/^[^]*?body=/, "")) && /[?&]bcc=/i.test(h)) };
  });
  if (r.pwn) findings.push(`${where}: script ran (${r.pwn})`);
  if (r.els.length) findings.push(`${where}: injected elements ${JSON.stringify(r.els)}`);
  if (r.print) findings.push(`${where}: print area holds raw HTML from input`);
  if (r.mailto.length) findings.push(`${where}: mailto header injection ${r.mailto[0].slice(0, 120)}`);
}
const fillAll = (p) => p.evaluate((P) => {
  for (const el of document.querySelectorAll("input:not([type]),input[type=text],input[type=search],input[type=tel],input[type=email],input[type=url],input[type=date],input[type=time],textarea")) {
    if (el.type === "date" || el.type === "time") continue;
    el.value = P; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }));
  }
}, P);

// 1. Report: every field, every step, result page, complaints, FIR PDF, evidence file name, custom law.
for (const lang of ["en", "hi"]) {
  const p = await page(lang);
  await p.goto(`${BASE}/report.html#example=uber-driver`); await p.waitForTimeout(1200);
  await fillAll(p);
  await p.setInputFiles("#files", [{ name: `${P.slice(0, 120)}.png`, mimeType: "image/png", buffer: Buffer.from("x") }]).catch((e) => findings.push("file input: " + e.message));
  await p.waitForTimeout(500);
  await p.evaluate(() => { const set = (s) => { const i = document.querySelector(s); if (i) { i.checked = true; i.dispatchEvent(new Event("change", { bubbles: true })); } };
    set('input[name="reviewer"][value="lawyer"]'); set("#confirm"); document.querySelectorAll(".step").forEach((s) => (s.hidden = s.dataset.step !== "6")); });
  await fillAll(p);
  await check(p, `report form (${lang})`);
  await p.evaluate(() => { const g = document.getElementById("go"); g.hidden = false; g.click(); }); await p.waitForTimeout(900);
  const rendered = await p.evaluate(() => document.querySelectorAll("#out article, #out .pack").length);
  if (!rendered) findings.push(`harness: result page did not render (${lang})`);
  await check(p, `report result (${lang})`);
  await p.evaluate((P) => { const i = document.getElementById("custom-law"); if (i) { i.value = P; document.getElementById("add-law").click(); } }, P); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelectorAll("#out [data-law]").forEach((c) => c.click())); await p.waitForTimeout(400);
  await check(p, `report custom law (${lang})`);
  for (const id of ["print-complaint", "print"]) { await p.evaluate((id) => document.getElementById(id)?.click(), id); await p.waitForTimeout(400); await check(p, `print ${id} (${lang})`); }
  await p.evaluate(() => document.querySelectorAll("#out button[data-url]").forEach((x) => x.click()));
  const opened = await p.evaluate(() => window.__opened || "");
  if (opened && !/^https:\/\//.test(opened)) findings.push(`window.open to non-https: ${opened}`);
  // SOS with hostile values, including the FIR PDF
  await p.goto(`${BASE}/report.html#sos`); await p.waitForTimeout(800);
  await p.evaluate((P) => { for (const id of ["sos-name", "sos-phone", "sos-me-name", "sos-me-phone", "sos-what"]) { const e = document.getElementById(id); if (e) { e.value = P; e.dispatchEvent(new Event("input", { bubbles: true })); } } document.getElementById("sos-fir")?.click(); }, P);
  await p.waitForTimeout(500); await check(p, `SOS + FIR (${lang})`);
  const smsHref = await p.evaluate(() => [...document.querySelectorAll("#sos a[href]")].map((a) => a.getAttribute("href")).filter((h) => /^(sms|tel|https:\/\/wa\.me)/.test(h)));
  for (const h of smsHref) if (/^tel:/.test(h) && /[^0-9+%\-()\s]/.test(decodeURIComponent(h.slice(4)))) findings.push(`tel link carries non-number text: ${h.slice(0, 60)}`);
  await p.context().close();
}

// 2. Hostile links and stored values.
for (const url of [`/report.html#example=${encodeURIComponent(P)}`, `/report.html#${encodeURIComponent(P)}`, `/benefits.html#example=${encodeURIComponent(P)}`, `/index.html#${encodeURIComponent(P)}`, `/report.html?x=${encodeURIComponent(P)}`, `/compliance.html#${encodeURIComponent(P)}`, `/scam.html#country=${encodeURIComponent(P)}&type=${encodeURIComponent(P)}`]) {
  const p = await page(); await p.goto(BASE + url); await p.waitForTimeout(900); await check(p, `link ${url.slice(0, 40)}`); await p.context().close();
}
for (const pg of ["report.html", "index.html", "benefits.html", "scam.html"]) {
  const p = await page(P, { "haq.lt.server": `javascript:alert(1)//${P}`, "haq.lt.key": P, "haq.sos.contact": JSON.stringify({ name: P, phone: P }), "haq.sos": JSON.stringify({ name: P, phone: P }), "haq.banner.101": P, "haq.country": P });
  await p.goto(`${BASE}/${pg}`); await p.waitForTimeout(900);
  await p.evaluate(() => { document.getElementById("mt-go")?.click(); }); await p.waitForTimeout(400);
  await check(p, `poisoned storage ${pg}`); await p.context().close();
}

// 3. Schemes and the privacy check with hostile text, and a slow-regex probe.
{
  const p = await page(); await p.goto(`${BASE}/benefits.html`); await p.waitForTimeout(900); await fillAll(p);
  await p.evaluate(() => document.querySelectorAll("#profile input[type=radio]").forEach((r) => { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); }));
  await p.evaluate(() => document.querySelector("#go,#check,button[type=submit]")?.click()); await p.waitForTimeout(600); await check(p, "schemes"); await p.context().close();
}
{
  const p = await page(); await p.goto(`${BASE}/compliance.html`); await p.waitForTimeout(900);
  const t0 = Date.now();
  await p.evaluate((P) => { const ta = document.querySelector("textarea"); ta.value = P + " " + "a".repeat(200000) + "!".repeat(50000); ta.dispatchEvent(new Event("input", { bubbles: true })); document.querySelector("#check,#go,button[type=submit]")?.click(); }, P);
  await p.waitForTimeout(800); const ms = Date.now() - t0;
  if (ms > 5000) findings.push(`privacy check took ${ms} ms on 250k characters (possible slow regex)`);
  await check(p, "privacy check"); console.log("privacy check on 250k chars:", ms, "ms"); await p.context().close();
}

// 4. Translator edge: page text equal to object property names must not break.
{
  const p = await page("hi"); await p.goto(`${BASE}/report.html#example=uber-driver`); await p.waitForTimeout(1000);
  await p.evaluate(() => { for (const [id, v] of [["d-name", "toString"], ["d-other", "constructor"], ["d-witnesses", "__proto__"]]) { const e = document.getElementById(id); if (e) { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); } }
    document.querySelector('[data-go="6"]').click(); });
  await p.waitForTimeout(500);
  const bad = await p.evaluate(() => /\[object |function Object|native code/.test(document.body.innerText));
  if (bad) findings.push("translator: typed words like toString/constructor show as [object …] in Hindi");
  await p.context().close();
}

// 5. Can another site frame Haq (clickjacking)?
{
  const p = await page(); await p.goto("about:blank");
  await p.setContent(`<iframe id=f src="${BASE}/report.html"></iframe>`); await p.waitForTimeout(1200);
  const framed = await p.evaluate(() => { try { return !!document.getElementById("f").contentDocument?.body?.innerText; } catch { return "cross-origin"; } });
  const f = p.frames().find((x) => x.url().includes("report.html"));
  let loaded = false; try { loaded = f ? (await f.evaluate(() => document.title)).length > 0 : false; } catch { loaded = false; }
  console.log("framing: loaded =", loaded);
  if (loaded && LABEL === "prod") findings.push("Haq can be framed by another page");
  await p.context().close();
}

// 6. What stays on the device after a full report?
{
  const p = await page(); await p.goto(`${BASE}/report.html#example=uber-driver`); await p.waitForTimeout(1200);
  await p.evaluate(() => { const g = document.getElementById("go"); g.hidden = false; g.click(); }); await p.waitForTimeout(800);
  const st = await p.evaluate(async () => ({ ls: Object.fromEntries(Object.entries(localStorage)), ss: Object.keys(sessionStorage), idb: (await indexedDB.databases?.() || []).map((d) => d.name), cookies: document.cookie }));
  console.log("device storage after a full report:", JSON.stringify(st));
  const blob = JSON.stringify(st);
  for (const w of ["Asha", "98xxxxxx10", "Ramesh", "Gurugram"]) if (blob.includes(w)) findings.push(`personal detail "${w}" left in browser storage`);
  await p.context().close();
}

await b.close();
const out = { label: LABEL, findings: [...new Set(findings)], offsite_requests: [...new Set(requests)], csp_blocks: [...new Set(csp)].slice(0, 10) };
writeFileSync(new URL(`result-${LABEL}.json`, import.meta.url), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
