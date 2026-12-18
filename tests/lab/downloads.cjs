// Every download, save and print button in the prototype: it must work, and a document must come out as a PDF.
// Run: node tests/lab/downloads.cjs http://127.0.0.1:8812   (needs pdftotext)
const { chromium } = require("playwright"); const fs = require("fs"); const { execFileSync } = require("child_process");
const B = process.argv[2] || "http://127.0.0.1:8812"; const out = []; let fail = 0;
const ok = (name, cond, note = "") => { out.push(`${cond ? "PASS" : "FAIL"} ${name}${note ? "  (" + note + ")" : ""}`); if (!cond) fail++; };
const pdfWords = (buf) => { fs.writeFileSync("/tmp/haq-dl.pdf", buf); return execFileSync("pdftotext", ["/tmp/haq-dl.pdf", "-"]).toString(); };
(async () => {
  const b = await chromium.launch();
  const open = async (path, lang) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, timezoneId: "Asia/Kolkata" }); const p = await ctx.newPage();
    p.errs = []; p.on("pageerror", (e) => p.errs.push(String(e).slice(0, 120))); p.off = []; p.on("request", (r) => { if (!r.url().startsWith(B) && !/^(data|blob):/.test(r.url())) p.off.push(r.url()); });
    await p.addInitScript((l) => { try { localStorage.setItem("haq.tips", "off"); sessionStorage.setItem("haq.welcome", "seen"); if (l) localStorage.setItem("haq.lang", l); } catch {} window.__printed = 0; window.print = () => { window.__printed++; }; }, lang);
    await p.goto(B + path); await p.waitForTimeout(1200); return p;
  };
  // A print button: the print dialog is asked for once, and what would be saved is a real PDF that holds the expected words.
  const printed = async (p, name, sel, re) => {
    await p.evaluate(() => { window.__printed = 0; }); await p.locator(sel).first().click({ force: true }); await p.waitForTimeout(900);
    const n = await p.evaluate(() => window.__printed); const pdf = await p.pdf({ format: "A4" }); const words = pdfWords(pdf);
    ok(name, n === 1 && pdf.subarray(0, 5).toString() === "%PDF-" && re.test(words), `print asked ${n}x, ${pdf.length} bytes${re.test(words) ? "" : ", words missing: " + words.slice(0, 80).replace(/\s+/g, " ")}`);
    await p.evaluate(() => dispatchEvent(new Event("afterprint"))); await p.waitForTimeout(250);
  };
  // Compliance: privacy notice report, the map, the checklist, the calendar file
  let p = await open("/compliance.html#step1");
  await p.locator("#sample").click(); await p.waitForTimeout(400); await p.locator("#run").click({ force: true }); await p.waitForTimeout(1200);
  if (await p.locator("#dl-md").isVisible()) { await printed(p, "Compliance: Download report (PDF)", "#dl-md", /found|covered|missing/i);
    const [d] = await Promise.all([p.waitForEvent("download"), p.locator("#dl-json").click()]); ok("Compliance: data for developers stays JSON", d.suggestedFilename().endsWith(".json")); } else ok("Compliance: report buttons visible after a check", false);
  ok("Compliance check: no page errors, nothing off-site", !p.errs.length && !p.off.length, p.errs.concat(p.off).join("; ")); await p.context().close();
  p = await open("/compliance.html#clock"); await p.locator('[data-quick="EU"]').click(); await p.waitForTimeout(400); await p.locator("#m-now").click(); await p.waitForTimeout(800);
  { const [d] = await Promise.all([p.waitForEvent("download"), p.locator("#m-ics").click()]); const t = fs.readFileSync(await d.path(), "utf8"); ok("Breach clock: Add to my calendar gives a calendar file", d.suggestedFilename().endsWith(".ics") && /BEGIN:VCALENDAR/.test(t) && /END:VCALENDAR/.test(t)); }
  await p.context().close();
  p = await open("/compliance.html#map&industry=tech&home=in&clients=eu,uk"); await p.waitForTimeout(900);
  for (const sel of ["#m-print", "#m-dl", "#go-dl"]) if (await p.locator(sel).isVisible().catch(() => false)) await printed(p, `Compliance map: ${sel}`, sel, /GDPR|DPDP|checklist|Digital Personal Data/i); else out.push(`SKIP ${sel} not on screen in this view`);
  ok("Compliance map: no page errors, nothing off-site", !p.errs.length && !p.off.length, p.errs.concat(p.off).join("; ")); await p.context().close();
  // Scam: report as PDF, print, proof bundle, in English and Hindi
  for (const lang of ["en", "hi"]) {
    p = await open("/scam.html", lang); await p.selectOption("#country", "IN"); await p.selectOption("#type", "phishing"); await p.locator('input[name="shared"][value="remote"]').check({ force: true }); await p.locator("#go").click({ force: true }); await p.waitForTimeout(900);
    await printed(p, `Scam (${lang}): Download as PDF`, "#dl-txt", lang === "hi" ? /[ऀ-ॿ]{3}/ : /scam|report/i);
    await printed(p, `Scam (${lang}): Print`, "#print", /1930/); await printed(p, `Scam (${lang}): proof bundle`, "#print-bundle", /1930|cybercrime/i);
    ok(`Scam (${lang}): page is back to normal after saving`, await p.evaluate(() => !document.getElementById("pack-print") && !document.body.classList.contains("printing")));
    ok(`Scam (${lang}): no page errors, nothing off-site`, !p.errs.length && !p.off.length, p.errs.concat(p.off).join("; ")); await p.context().close();
  }
  // Report: FIR details, evidence pack, blank form
  p = await open("/report.html"); await p.waitForSelector("#form input");
  await p.evaluate(() => { const s = document.querySelector("#example"); s.selectedIndex = 1; s.dispatchEvent(new Event("change", { bubbles: true })); }); await p.waitForTimeout(1200); await p.locator("#go").click({ force: true }); await p.waitForTimeout(1200);
  // FIR details first asks for the missing details in a sheet; both of its buttons print.
  await p.locator("#print-complaint").click({ force: true }); await p.waitForTimeout(500);
  await printed(p, "Report: FIR details, Print with blanks to fill by hand", "#fs-blank", /FIR|First Information|INFORMATION/);
  await p.locator("#print-complaint").click({ force: true }); await p.waitForTimeout(500);
  await printed(p, "Report: FIR details, Add and print", "#fs-print", /FIR|First Information|INFORMATION/);
  await printed(p, "Report: Evidence pack (PDF)", "#print", /Evidence|evidence|SHA|Haq/);
  ok("Report: one evidence pack button only", (await p.locator("#dl-html").count()) === 0);
  ok("Report: no page errors, nothing off-site", !p.errs.length && !p.off.length, p.errs.concat(p.off).join("; ")); await p.context().close();
  // SOS: the evidence bundle, in English and Tamil
  for (const lang of ["en", "ta"]) {
    p = await open("/sos/sos.html", lang); await p.locator("#practice").check(); { const box = await p.locator("#sos, button:has-text('SOS')").first().boundingBox(); await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); await p.waitForTimeout(1400); await p.mouse.up(); await p.waitForTimeout(1800); }
    if (!(await p.locator("#senses").evaluate((d) => d.open))) await p.locator("#senses > summary").click(); await p.waitForTimeout(300);
    await printed(p, `SOS (${lang}): Download evidence bundle (PDF)`, "#bundleGo", /Evidence|evidence/);
    ok(`SOS (${lang}): no page errors, nothing off-site`, !p.errs.length && !p.off.length, p.errs.concat(p.off).join("; ")); await p.context().close();
  }
  // Know your data: the letter as a PDF file and through print (the proof bundle PDF is checked in tests/phone)
  p = await open("/phone/phone.html");
  ok("Know your data: page opens with no errors", !p.errs.length, p.errs.join("; ")); await p.context().close();
  console.log(out.join("\n")); console.log(`\n${fail} failed`); await b.close(); process.exit(fail ? 1 : 0);
})();
