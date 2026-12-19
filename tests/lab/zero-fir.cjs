// "Check a Zero FIR from SOS" on Report: a PDF like the one SOS prints is read on the device, added as proof,
// its words reach the law matcher, What happened is filled, and the FIR form is set to Zero FIR. Nothing leaves the device.
const { chromium } = require("/opt/npm-tools/node_modules/playwright"); const fs = require("fs");
const B = process.env.LAB || "http://localhost:8812"; let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); const waitNote = async () => { for (let i = 0; i < 60 && (await p.textContent("#zero-note")).length < 6; i++) await p.waitForTimeout(500); };
  const off = []; p.on("request", (r) => { if (!r.url().startsWith(B) && !r.url().startsWith("data:") && !r.url().startsWith("blob:")) off.push(r.url()); });
  // 1. Make the PDF the way SOS does: its own FIR form builder, with the Zero FIR request.
  await p.goto(B + "/report.html"); await p.waitForTimeout(800);
  const html = await p.evaluate(async () => { const { firInformation } = await import("/report-engine.js");
    return "<h1>SOS evidence bundle</h1><p>Made on this phone with Haq.</p>" + firInformation({ occurrence: { date: "2026-12-18", time: "09:10 (when this was prepared)", coords: null }, what: "What was happening (tapped on the phone): A man was following me and threatened to hurt me. The phone guessed walking (not confirmed).", outsidePs: "May be outside this police station's limits: please register it as a Zero FIR and transfer it.", womanSexual: false }); });
  const q = await ctx.newPage(); await q.setContent("<!doctype html><meta charset=utf-8><body>" + html); const pdf = "/tmp/sos-zero-fir.pdf"; await q.pdf({ path: pdf }); await q.close();
  ok(fs.statSync(pdf).size > 2000, "a PDF like the SOS bundle was made");
  // 2. Check it on Report.
  await p.setInputFiles("#zero-file", pdf); await waitNote();
  ok(/read on this device/.test(await p.textContent("#zero-note")), "the note says it was read on this device");
  ok((await p.locator("#file-list li").count()) === 1 && /[0-9a-f]{64}/.test(await p.textContent("#file-list")), "the PDF is added as proof with its fingerprint");
  ok(/following me/.test(await p.inputValue("#d-what")), "What happened is filled from the SOS words");
  ok(await p.isChecked('input[name="firkind"][value="zero"]'), "the FIR form is set to Zero FIR");
  const hints = await p.locator("#live-hints").innerText().catch(() => ""); ok(!(await p.locator("#live-hints").isHidden()) && hints.length > 20, "the matcher offers answers to confirm: " + hints.replace(/\s+/g, " ").slice(0, 90));
  // 3. A file with no words says so plainly.
  fs.writeFileSync("/tmp/empty.pdf", "%PDF-1.4\n%%EOF"); await p.reload(); await p.waitForTimeout(800); await p.setInputFiles("#zero-file", "/tmp/empty.pdf"); await waitNote();
  ok(/No words could be read/.test(await p.textContent("#zero-note")), "an unreadable file gets a plain message");
  ok(off.length === 0, "nothing was requested from another site" + (off.length ? ": " + off[0] : ""));
  ok(errs.length === 0, "no page errors" + (errs.length ? ": " + errs[0] : ""));
  // 4. In Tamil the button and note are translated.
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 } }); await c2.addInitScript(() => { try { localStorage.setItem("haq.lang", "ta"); } catch {} }); const t = await c2.newPage(); await t.goto(B + "/report.html"); await t.waitForTimeout(1500);
  ok(!/Check a Zero FIR/.test(await t.textContent(".zero-row")), "the button is translated (Tamil)");
  await b.close(); console.log(fails ? fails + " failed" : "0 failed"); process.exit(fails ? 1 : 0); })();
