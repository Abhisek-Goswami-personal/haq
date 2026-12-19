// Extra attacks on newer pages: URL hash/query payloads, every field filled with markup, every button pressed.
import { chromium } from "playwright";
const PAY = `"><img src=x onerror="window.__x=(window.__x||0)+1"><script>window.__x=(window.__x||0)+1</script><svg onload="window.__x=(window.__x||0)+1">{{7*7}}\${7*7}`;
const port = process.argv[2] || 8801, base = `http://127.0.0.1:${port}`;
const b = await chromium.launch(); const out = [];
const pages = ["index.html", "report.html", "scam.html", "compliance.html", "benefits.html", "community.html", "phone/phone.html", "sos/sos.html", "sos/live.html"]; // a page missing from the built site fails the run
for (const pg of pages) {
  for (const mode of ["hash", "fields"]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
    const off = []; ctx.on("request", r => { /* the whole browser context, so pop-up windows are seen too */ if (r.url().includes("libretranslate")) { const b = r.postData() || ""; if (b.includes("onerror") || b.includes("__x")) out.push(`${pg} ${mode}: TYPED TEXT SENT to translation: ${b.slice(0, 120)}`); } if (!r.url().startsWith(base) && !r.url().startsWith("data:") && !r.url().startsWith("blob:")) off.push(r.url()); });
    p.on("dialog", d => { out.push(`${pg} ${mode}: DIALOG ${d.message()}`); d.dismiss(); });
    const h = encodeURIComponent(PAY);
    const url = mode === "hash" ? `${base}/${pg}#country=${h}&type=${h}&q=${h}&example=${h}&lang=${h}&c=${h}` + "" : `${base}/${pg}`;
    const r = await p.goto(url + (mode === "hash" ? "" : ""), { waitUntil: "load" }).catch(e => null);
    if (!r || r.status() >= 400) { out.push(`${pg} ${mode}: FAIL missing page (${r ? r.status() : "no answer"})`); await ctx.close(); continue; }
    await p.waitForTimeout(700);
    if (mode === "hash") await p.goto(`${base}/${pg}?q=${h}&country=${h}&type=${h}#x=${h}`).catch(() => {});
    if (mode === "fields") {
      for (let round = 0; round < 3; round++) {
        await p.evaluate((pay) => { for (const el of document.querySelectorAll("input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]):not([type=date]):not([type=time]):not([type=number]),textarea")) { try { el.value = pay; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); } catch {} }
          for (const s of document.querySelectorAll("select")) { try { s.selectedIndex = s.options.length - 1; s.dispatchEvent(new Event("change", { bubbles: true })); } catch {} }
          for (const c of document.querySelectorAll("input[type=checkbox]")) { try { c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); } catch {} } }, PAY);
        const btns = await p.$$("button:not([disabled]), summary, [role=tab]");
        for (const bt of btns.slice(0, 60)) { const t = (await bt.innerText().catch(() => "")).toLowerCase(); if ((await bt.getAttribute("id").catch(() => "")) === "mt-go") continue; if (await bt.getAttribute("data-copyopen").catch(() => null)) continue; /* the person's own tap that copies the report and opens the official site; no typed data goes with it */ if (/delete|clear all|translate|download|print|share|call|copy and open|copy my report|open the official|send/.test(t)) continue; await bt.click({ timeout: 800, trial: false }).catch(() => {}); await p.waitForTimeout(40); }
      }
    }
    await p.waitForTimeout(500);
    const res = await p.evaluate(() => ({ x: window.__x || 0, injected: document.querySelectorAll("img[src='x'],svg[onload],script:not([src]):not([type='application/ld+json'])").length, handlers: [...document.querySelectorAll("*")].filter(e => [...e.attributes].some(a => /^on/i.test(a.name))).length }));
    out.push(`${pg} ${mode}: ran=${res.x} injectedEls=${res.injected} inlineHandlers=${res.handlers} offsite=${off.length ? off.join(",") : "none"}`);
    await ctx.close();
  }
}
// Words carried in from search must never reach page translation, even when Report shows them cut short.
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const bodies = [];
  await ctx.addInitScript(() => { try { localStorage.setItem("haq.lang", "de"); localStorage.setItem("haq.lt.server", "https://libretranslate.com"); localStorage.setItem("lt.server", "https://libretranslate.com"); } catch {} });
  await p.route("https://libretranslate.com/**", (r) => { const q = JSON.parse(r.request().postData() || "{}").q || []; bodies.push(r.request().postData() || ""); r.fulfill({ contentType: "application/json", body: JSON.stringify({ translatedText: q }) }); });
  const SAID = "zzsecretmark the driver locked the doors and would not let me out of the cab near the old market road last night";
  await p.goto(`${base}/report.html#said=${encodeURIComponent(SAID)}`, { waitUntil: "load" }).catch(() => {}); await p.waitForTimeout(900);
  await p.evaluate(() => document.getElementById("mt-go")?.click()); await p.waitForTimeout(1500);
  const leak = bodies.some((x) => x.includes("zzsecretmark") || x.includes("locked the doors"));
  out.push(`report.html said: translate requests=${bodies.length} ${leak ? "TYPED TEXT SENT to translation" : bodies.length ? "typed words kept out" : "FAIL no translate request was made, nothing was tested"}`); await ctx.close(); }
console.log(out.join("\n")); await b.close();
const bad = out.filter((l) => /SENT|DIALOG|FAIL|ran=[1-9]|injectedEls=[1-9]/.test(l) || /offsite=(?!none)/.test(l));
if (bad.length) { console.log(`attack4: ${bad.length} FAILED`); process.exit(1); } else console.log("attack4: clean");
// Any call to another site, or any typed text in a translation request, fails the run.
if (out.some((l) => /TYPED TEXT SENT|DIALOG|offsite=(?!none)/.test(l) || /ran=[1-9]|injectedEls=[1-9]/.test(l))) process.exit(1);
