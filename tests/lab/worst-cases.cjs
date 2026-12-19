// Worst cases for what changed on 16 Dec: hostile words through the new PDF saver, hostile links into the new look,
// very long and odd input in Report, and nothing leaving the device. Run: node tests/lab/worst-cases.cjs http://127.0.0.1:8812
const { chromium } = require("playwright"); const B = process.argv[2] || "http://127.0.0.1:8812"; let fail = 0;
const ok = (n, c, note = "") => { console.log(`${c ? "PASS" : "FAIL"} ${n}${note ? "  (" + note + ")" : ""}`); if (!c) fail++; };
const EVIL = `"><img src=x onerror="window.__x=1"><script>window.__x=2</script><svg onload="window.__x=3">`;
(async () => {
  const b = await chromium.launch();
  const open = async (path) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); p.errs = []; p.off = []; p.alerts = 0;
    p.on("pageerror", (e) => p.errs.push(String(e).slice(0, 120))); p.on("dialog", (d) => { p.alerts++; d.dismiss(); }); p.on("request", (r) => { if (!r.url().startsWith(B) && !/^(data|blob):/.test(r.url())) p.off.push(r.url().slice(0, 80)); });
    await p.addInitScript(() => { try { localStorage.setItem("haq.tips", "off"); sessionStorage.setItem("haq.welcome", "seen"); } catch {} window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
    await p.goto(B + path); await p.waitForTimeout(1100); return p; };
  const safe = async (p) => !(await p.evaluate(() => window.__x || document.querySelectorAll("img[src='x'], svg[onload]").length)) && !p.alerts && !p.errs.length;
  // 1. Scam: hostile words in every text box, then every way of saving
  let p = await open("/scam.html"); await p.selectOption("#country", "IN"); await p.selectOption("#type", "phishing");
  for (const el of await p.locator("#scam-main input[type=text], #scam-main textarea, #scam-main input[type=tel], #scam-main input[type=email], #scam-main input[type=url]").all()) await el.fill(EVIL).catch(() => {});
  await p.locator("#go").click({ force: true }); await p.waitForTimeout(900);
  for (const id of ["dl-txt", "print", "print-bundle"]) { await p.locator("#" + id).click({ force: true }); await p.waitForTimeout(400); const kept = await p.evaluate(() => (document.getElementById("pack-print") || document.querySelector("#result")).textContent.includes("onerror")); ok(`Scam ${id}: hostile words stay words${id === "dl-txt" ? " in the PDF" : ""}, nothing runs`, (await safe(p)) && kept); await p.evaluate(() => dispatchEvent(new Event("afterprint"))); }
  ok("Scam: nothing left the site", !p.off.length, p.off.join("; ")); await p.context().close();
  // 2. Compliance: hostile notice text through the report PDF
  p = await open("/compliance.html#step1"); await p.locator("#notice").fill(`Privacy Notice. We collect your email. ${EVIL} `.repeat(40)); await p.locator("#run").click({ force: true }); await p.waitForTimeout(1200);
  await p.locator("#dl-md").click({ force: true }); await p.waitForTimeout(400); ok("Compliance report PDF: hostile words stay words, nothing runs", await safe(p)); ok("Compliance: nothing left the site", !p.off.length, p.off.join("; ")); await p.context().close();
  // 3. Hostile links into the new look and the pages
  for (const h of [`/#/f/${encodeURIComponent(EVIL)}`, `/#/f/report/${encodeURIComponent(EVIL)}`, `/#/f//evil.example/x`, `/#/f/javascript:window.__x=9`, `/#/how/${encodeURIComponent(EVIL)}`, `/report.html#said=${encodeURIComponent(EVIL.repeat(20))}`, `/compliance.html#map&industry=${encodeURIComponent(EVIL)}&home=${encodeURIComponent(EVIL)}&clients=${encodeURIComponent(EVIL)}`, `/scam.html#type=${encodeURIComponent(EVIL)}&country=${encodeURIComponent(EVIL)}`, `/sos/sos.html#${encodeURIComponent(EVIL)}`, `/sos/live.html#${encodeURIComponent(EVIL)}`, `/phone/phone.html#${encodeURIComponent(EVIL)}`]) {
    p = await open(h); const frames = p.frames().map((f) => f.url()); ok(`Hostile link ${h.slice(0, 38)}…: nothing runs, no outside page is framed`, (await safe(p)) && frames.every((u) => u.startsWith(B) || u === "about:blank") && !p.off.length, p.errs.concat(p.off).join("; ")); await p.context().close(); }
  // 4. Report: a very long story with emoji, right-to-left text and markup, through search and the form
  p = await open("/report.html"); await p.waitForSelector("#form input"); const long = ("वह मुझे रोज़ धमकी देता है 😡 اس نے مجھے مارا he threatened to kill me " + EVIL + " ").repeat(120);
  await p.evaluate((t) => { const x = document.querySelector("#d-what"); x.value = t; x.dispatchEvent(new Event("input", { bubbles: true })); }, long); await p.waitForTimeout(700);
  ok("Report: 20,000 characters of mixed scripts and markup: page stays up, nothing runs", (await safe(p)) && (await p.locator("#form").isVisible())); ok("Report: nothing left the site", !p.off.length, p.off.join("; ")); await p.context().close();
  console.log(`\n${fail} failed`); await b.close(); process.exit(fail ? 1 : 0);
})();
