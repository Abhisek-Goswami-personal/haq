// The new look on phone sizes, in every language: nothing off the side, nothing cut, tap targets, no page errors, no English left,
// back button, deep links, dark mode by the toggle only, keyboard reach, offline after the first visit. Emulation, not real phones.
const { chromium } = require("/opt/npm-tools/node_modules/playwright");
const B = process.env.LAB || "http://localhost:8812"; const N = B + "/";
const SIZES = { "iPhone XR": [414, 896, 2], "Pixel 9": [412, 915, 2.6], "Galaxy S26 Ultra": [384, 832, 3], "small 360": [360, 640, 2], desktop: [1280, 800, 1] };
const LANGS = ["en", "hi", "bn", "es", "fr", "de", "mr", "ta", "te", "ml", "kn", "ur"];
const ROUTES = ["#/", "#/f/report", "#/f/scam", "#/f/schemes", "#/f/compliance", "#/f/community", "#/f/phone", "#/f/phone/how", "#/f/report/how", "#/f/breach/how", "#/sos", "#/breach", "#/faq", "#/how"];
let fails = 0; const bad = (m) => { fails++; console.log("FAIL " + m); };
const probe = (lang) => { const vw = document.documentElement.clientWidth; const out = { side: document.documentElement.scrollWidth > vw + 1, off: [], cut: [], small: [], en: [] };
  const vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0.05 && !e.closest("[hidden],[inert],dialog:not([open])"); };
  const fixedOff = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.overflowX === "auto" || cs.overflowX === "scroll" || cs.overflowX === "hidden" || cs.overflowX === "clip") return true; } return false; };
  for (const e of document.querySelectorAll("main *, header *, nav *, footer *")) { if (!vis(e) || e.closest("svg,iframe")) continue; const r = e.getBoundingClientRect();
    if ((r.right > vw + 1 || r.left < -1) && !fixedOff(e)) out.off.push(e.tagName + "." + e.className + " " + Math.round(r.left) + ".." + Math.round(r.right));
    if (e.children.length === 0 && e.textContent.trim() && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== "visible" && getComputedStyle(e).textOverflow !== "ellipsis" && !e.classList.contains("sr")) out.cut.push(e.tagName + "." + e.className + " " + e.textContent.trim().slice(0, 30)); }
  for (const e of document.querySelectorAll("a[href], button, input, select, summary")) { if (!vis(e) || e.closest("iframe")) continue; const r = e.getBoundingClientRect(); const inline = e.tagName === "A" && e.closest("p,li,dd,small") && getComputedStyle(e).display.startsWith("inline");
    if (!inline && (r.height < 24 || r.width < 24)) out.small.push(e.tagName + "." + e.className + " " + Math.round(r.width) + "x" + Math.round(r.height) + " " + (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 20)); }
  if (!["en", "es", "fr", "de"].includes(lang)) { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const p = n.parentElement; if (!p || p.closest("script,style,[hidden],code,select,iframe") || !vis(p)) continue; const t = n.textContent.replace(/\s+/g, " ").trim();
      if (t.length > 3 && /^[\x00-\x7f’“”…·–—→•©€₹]+$/.test(t) && /[A-Za-z]{3,}/.test(t) && !/^(Haq|SOS|Intelligent SOS|PDF|GDPR|DPDP|GitHub|Abhisek Goswami|Uber|myScheme|LibreTranslate|API|https?:|[\d\s.,:%+-]+$)/.test(t) && !/^[A-Z0-9 .()\/-]{2,12}$/.test(t) && !/ v\. .+\(\d{4}\)/.test(t) && !/Act|Section|Directions|Regulation|Rules|Consultation Paper|BNS|GDPR|CERT|ISO|SOC|PCI|HIPAA|NIS|DORA|CCPA|FedRAMP|NIST/.test(t)) out.en.push(t.slice(0, 60)); } }
  return out; };
(async () => { const b = await chromium.launch(); let pages = 0;
  for (const [name, [w, h, dpr]] of Object.entries(SIZES)) { if (process.env.ONLY && process.env.ONLY !== name) continue; const langs = name === "small 360" || name === "iPhone XR" ? LANGS : ["en", "hi", "de", "ta", "ur"];
    for (const lang of langs) { const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: name !== "desktop", isMobile: name !== "desktop" });
      await ctx.addInitScript((l) => { try { localStorage.setItem("haq.lang", l); sessionStorage.setItem("haq.welcome", "seen"); localStorage.setItem("haq.tips", "off"); } catch {} }, lang);
      const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(String(e).slice(0, 120))); p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 120)));
      for (const r of ROUTES) { await p.goto(N + r); await p.waitForTimeout(r === "#/" ? 3300 : 600); pages++; const o = await p.evaluate(probe, lang); const tag = `${name} ${lang} ${r}`;
        if (o.side) bad(`${tag}: page scrolls sideways`); if (o.off.length) bad(`${tag}: off the side: ${o.off.slice(0, 3).join(" | ")}`); if (o.cut.length) bad(`${tag}: text cut: ${o.cut.slice(0, 3).join(" | ")}`);
        if (o.small.length) bad(`${tag}: small tap target: ${o.small.slice(0, 3).join(" | ")}`); if (o.en.length) bad(`${tag}: English left: ${o.en.slice(0, 4).join(" | ")}`);
        if (lang === "ur" && (await p.evaluate(() => document.documentElement.dir)) !== "rtl") bad(`${tag}: Urdu is not right-to-left`);
        if (process.env.SHOTS && (r === "#/" || r === "#/f/report" || r === "#/faq") && (lang === "en" || lang === "ta" || lang === "ur")) await p.screenshot({ path: `/tmp/nxp/${name.replace(/ /g, "-")}-${lang}-${r.replace(/[#\/]+/g, "_")}.png` }); }
      if (errs.length) bad(`${name} ${lang}: page errors: ${[...new Set(errs)].slice(0, 3).join(" | ")}`); await ctx.close(); } }
  console.log(`${pages} page views checked on ${Object.keys(SIZES).length} sizes`);
  // Top bar at 320 px inside a feature, in the longest language names: no control sits on top of another.
  for (const lang of ["en", "ml", "fr", "ur"]) { const ctx = await b.newContext({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true }); await ctx.addInitScript((l) => { try { localStorage.setItem("haq.lang", l); sessionStorage.setItem("haq.splash", "1"); } catch {} }, lang);
    const p = await ctx.newPage(); await p.goto(N + "#/f/report"); await p.waitForTimeout(1200);
    const hit = await p.evaluate(() => { const r = [...document.querySelectorAll(".nx-top a, .nx-top button, .nx-top select, .nx-top summary")].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect()); for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (Math.min(r[i].right, r[j].right) - Math.max(r[i].left, r[j].left) > 1) return true; return r.some((x) => x.right > innerWidth + 1 || x.left < -1); });
    if (hit) bad(`320 px ${lang}: top bar controls overlap or run off the screen`); await ctx.close(); }
  { // Soft grey text on the glass page keeps AA contrast with room for the pink and grey glow behind it (5:1 against the plain page).
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); await ctx.addInitScript(() => { try { sessionStorage.setItem("haq.splash", "1"); } catch {} }); const p = await ctx.newPage(); await p.goto(N); await p.waitForTimeout(1000);
    const cr = await p.evaluate(() => { const rgb = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number); const L = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const a = L(rgb(getComputedStyle(document.querySelector(".lede")).color)), z = L(rgb(getComputedStyle(document.body).backgroundColor)); return (Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05); });
    if (cr < 5) bad(`soft text on the page background: contrast ${cr.toFixed(2)}, needs 5`); await ctx.close(); }
  // Know your data in every language at 360 px: its words load, nothing scrolls sideways through the quick check, Urdu is right to left.
  for (const lang of LANGS) { if (process.env.ONLY && process.env.ONLY !== "small 360") break; const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }); await ctx.addInitScript((l) => { try { localStorage.setItem("haq.lang", l); } catch {} }, lang);
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(String(e).slice(0, 120))); p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 120)));
    await p.goto(B + "/phone/phone.html"); await p.waitForTimeout(1500); await p.locator("#welcomeskip").click().catch(() => {}); await p.selectOption("#country", "IN"); await p.waitForTimeout(500);
    const wide = () => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1); let side = await wide();
    for (let i = 0; i < 8 && !(await p.locator("#quickres .scoreline").isVisible()); i++) { await p.locator("#v-quick fieldset:visible label").nth(2).click().catch(() => {}); await p.waitForTimeout(500); } side = side || await wide();
    for (const t of ["t-build", "t-lend", "t-know", "t-help"]) { await p.locator("#" + t).click(); await p.waitForTimeout(500); side = side || await wide(); }
    const h1 = await p.locator("h1").first().innerText(); if (side) bad(`Know your data ${lang}: page scrolls sideways`); if (errs.length) bad(`Know your data ${lang}: ${errs[0]}`);
    if (lang !== "en" && /^Know your data$/.test(h1.trim())) bad(`Know your data ${lang}: still in English`); if (lang === "ur" && (await p.evaluate(() => document.documentElement.dir)) !== "rtl") bad("Know your data ur: not right to left"); await ctx.close(); }
  console.log("Know your data checked in " + LANGS.length + " languages");
  // Behaviour, phone size
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: "dark" }); await ctx.addInitScript(() => { try { sessionStorage.setItem("haq.welcome", "seen"); } catch {} });
  const p = await ctx.newPage(); const t0 = Date.now(); await p.goto(N, { waitUntil: "load" }); const load = Date.now() - t0; await p.waitForTimeout(3300);
  const theme = () => p.evaluate(() => document.documentElement.dataset.theme || document.documentElement.className || getComputedStyle(document.body).backgroundColor);
  const bg = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor); const lum = (c) => { const m = c.match(/\d+/g).map(Number); return (m[0] + m[1] + m[2]) / 3; };
  if (lum(await bg()) < 100) bad("dark phone setting turned Haq dark without the toggle"); else console.log("PASS phone in dark mode: Haq stays light until the toggle is used");
  await p.goto(N + "#/f/scam"); await p.waitForTimeout(600); await p.goto(N + "#/faq"); await p.waitForTimeout(600); await p.goBack(); await p.waitForTimeout(600);
  (await p.evaluate(() => location.hash)) === "#/f/scam" ? console.log("PASS back button returns to the last screen") : bad("back button: " + await p.evaluate(() => location.hash));
  for (const r of ["#/f/nothing", "#/f/report/zzz", "#/zzz", "#/f/<img src=x onerror=alert(1)>"]) { await p.goto(N + r); await p.waitForTimeout(600); const txt = (await p.textContent("main")).trim(); if (!txt.length || await p.$("main img[src=x]")) bad(`deep link ${r}: empty or unsafe`); } console.log("PASS wrong deep links land on a real screen");
  await p.goto(N); await p.waitForTimeout(3300); let seen = new Set(); for (let i = 0; i < 40; i++) { await p.keyboard.press("Tab"); const a = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return { k: e.tagName + (e.id || e.className || e.textContent.trim().slice(0, 12)), ring: cs.outlineStyle !== "none" || cs.boxShadow !== "none", name: (e.textContent || "").trim() || e.getAttribute("aria-label") || e.getAttribute("title") || e.getAttribute("placeholder") || "", on: r.width > 0 }; }); if (!a) continue; seen.add(a.k); if (!a.ring) bad("keyboard: no focus ring on " + a.k); if (!a.name) bad("screen reader: no name on " + a.k); }
  seen.size >= 10 ? console.log(`PASS keyboard reaches ${seen.size} controls, each with a focus ring and a name`) : bad("keyboard reached only " + seen.size);
  const land = await p.evaluate(() => ({ h1: document.querySelectorAll("h1").length, main: document.querySelectorAll("main").length, lang: document.documentElement.lang, noalt: [...document.querySelectorAll("img:not([alt])")].length })); land.h1 === 1 && land.main === 1 && land.lang && !land.noalt ? console.log("PASS one main heading, one main area, page language set, pictures described") : bad("structure " + JSON.stringify(land));
  console.log(`first load on this machine: ${load} ms`);
  await p.goto(N + "#/f/report"); await p.waitForTimeout(2500); await ctx.setOffline(true); let off = 0; for (const r of ["#/", "#/f/scam", "#/faq", "#/how", "#/breach"]) { try { await p.goto(N + r); await p.waitForTimeout(500); if ((await p.textContent("main")).trim().length > 40) off++; } catch {} }
  // SOS is a page of its own (sos/sos.html). Loading a page offline needs the saved copy, which only switches on over https; tests/test_sw covers that part.
  off === 5 ? console.log("PASS connection lost while open: 5 screens still open") : bad(`offline: ${off} of 5 screens`);
  await b.close(); console.log(fails ? `${fails} failed` : "0 failed"); process.exit(fails ? 1 : 0); })();
