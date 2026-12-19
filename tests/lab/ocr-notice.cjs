// The privacy notice check reads a PDF or a screenshot on the device. Real cases: clear, blurry, Hindi, a PDF, a picture
// with no words, a file that is too big, and a hostile file name and hostile words. Nothing may leave the site.
// Run: node tests/lab/ocr-notice.cjs http://127.0.0.1:8812
const { chromium } = require("playwright"); const fs = require("fs");
const B = process.argv[2] || "http://127.0.0.1:8812"; const out = []; let fail = 0;
const ok = (name, cond, note = "") => { out.push(`${cond ? "PASS" : "FAIL"} ${name}${note ? "  (" + note + ")" : ""}`); if (!cond) fail++; };
(async () => {
  const b = await chromium.launch(); const d = "/tmp/haq-ocr"; fs.mkdirSync(d, { recursive: true });
  // Make the test files with the browser itself.
  const mk = await b.newPage({ viewport: { width: 900, height: 700 } });
  const shot = async (name, html, css = "") => { await mk.setContent(`<body style="margin:0;background:#fff;font:26px/1.6 Arial,'Noto Sans Devanagari',sans-serif;padding:30px;${css}">${html}</body>`); await mk.waitForTimeout(200); await mk.screenshot({ path: `${d}/${name}` }); };
  const NOTICE = "<h2>Privacy Notice</h2><p>We collect your name, email address and phone number to provide the service.</p><p>You can withdraw your consent at any time. Contact our Data Protection Officer at privacy@example.com.</p><p>We keep your data for 12 months and then delete it.</p>";
  await shot("clear.png", NOTICE); await shot("blurry.png", NOTICE, "filter:blur(1.6px)");
  await shot("hindi.png", "<h2>गोपनीयता सूचना</h2><p>हम आपका नाम, ईमेल और फ़ोन नंबर सेवा देने के लिए लेते हैं।</p><p>आप अपनी सहमति कभी भी वापस ले सकते हैं।</p>");
  await shot("nowords.png", "<div style='width:500px;height:300px;background:linear-gradient(90deg,#e3165b,#4a1070)'></div>");
  await shot("hostile.png", "<p>&lt;img src=x onerror=alert(1)&gt; &lt;script&gt;alert(2)&lt;/script&gt;</p><p>We collect your email address.</p>");
  fs.copyFileSync(`${d}/hostile.png`, `${d}/"><img src=x onerror=alert(3)>.png`);
  await mk.setContent(`<body style="font:14px Arial;padding:30px">${NOTICE}</body>`); await mk.pdf({ path: `${d}/notice.pdf`, format: "A4" });
  fs.writeFileSync(`${d}/huge.png`, Buffer.concat([fs.readFileSync(`${d}/clear.png`), Buffer.alloc(13e6)]));
  fs.writeFileSync(`${d}/broken.pdf`, "%PDF-1.4\nthis is not really a pdf <script>alert(4)</script>");
  fs.writeFileSync(`${d}/plain.txt`, "Privacy Notice\nWe collect your email address. You can withdraw consent at any time.");
  await mk.close();
  const run = async (file, lang) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
    const r = { errs: [], off: [], csp: [], alerts: 0 }; p.on("pageerror", (e) => r.errs.push(String(e).slice(0, 140))); p.on("dialog", (x) => { r.alerts++; x.dismiss(); });
    p.on("console", (m) => { if (/Content Security Policy/i.test(m.text())) r.csp.push(m.text().slice(0, 140)); });
    p.on("request", (q) => { if (!q.url().startsWith(B) && !/^(data|blob):/.test(q.url())) r.off.push(q.url().slice(0, 80)); });
    await p.addInitScript((l) => { try { localStorage.setItem("haq.tips", "off"); sessionStorage.setItem("haq.welcome", "seen"); if (l) localStorage.setItem("haq.lang", l); } catch {} }, lang);
    await p.goto(B + "/compliance.html#step1"); await p.waitForTimeout(1200);
    const t0 = Date.now(); await p.setInputFiles("#file", `${d}/${file}`);
    await p.waitForFunction(() => { const t = document.querySelector("#filename").textContent; return t && !/…\s*$/.test(t.trim()); }, null, { timeout: 110000 }).catch(() => {});
    r.ms = Date.now() - t0; r.note = (await p.locator("#filename").innerText()).trim(); r.text = await p.locator("#notice").inputValue();
    r.injected = await p.evaluate(() => document.querySelectorAll("img[src='x']").length + [...document.scripts].filter((x) => /alert\(/.test(x.textContent)).length);
    r.page = p; r.ctx = ctx; return r;
  };
  const clean = (r) => !r.errs.length && !r.off.length && !r.csp.length && !r.alerts && !r.injected;
  const why = (r) => [r.errs.join("; "), r.off.join("; "), r.csp.join("; "), r.alerts ? "alert ran" : "", r.injected ? "markup injected" : ""].filter(Boolean).join(" | ");
  let r = await run("clear.png");
  ok("Clear screenshot: words are read into the box", /withdraw your consent/i.test(r.text.replace(/\s+/g, " ")) && /Data Protection Officer/i.test(r.text.replace(/\s+/g, " ")), `${r.ms} ms; read: ${r.text.slice(0, 90).replace(/\s+/g, " ")}`);
  ok("Clear screenshot: says it was read on the device and may misread", /Read on this device/.test(r.note));
  await r.page.locator("#run").click({ force: true }); await r.page.waitForTimeout(1200);
  ok("Clear screenshot: the check then runs on the words", await r.page.locator("#results").isVisible());
  ok("Clear screenshot: no error, nothing off-site, no policy block", clean(r), why(r)); await r.ctx.close();
  r = await run("blurry.png"); ok("Blurry screenshot: still reads most words, or says it could not", /consent|collect/i.test(r.text) || /No words could be read/.test(r.note), `read ${r.text.length} chars`); ok("Blurry screenshot: clean", clean(r), why(r)); await r.ctx.close();
  r = await run("hindi.png", "hi"); ok("Hindi screenshot with the page in Hindi: Devanagari words are read", /[ऀ-ॿ]{3}/.test(r.text) && /सहमति|नाम|सूचना/.test(r.text), `read: ${r.text.slice(0, 50).replace(/\s+/g, " ")}`); ok("Hindi screenshot: clean", clean(r), why(r)); await r.ctx.close();
  r = await run("notice.pdf"); ok("PDF: its text is read into the box", /withdraw your consent/i.test(r.text), `${r.ms} ms`); ok("PDF: clean", clean(r), why(r)); await r.ctx.close();
  r = await run("nowords.png"); ok("Picture with no words: says so and leaves the box alone", /No words could be read/.test(r.note) && !r.text.trim(), `note: ${r.note.slice(0, 60)}; box ${r.text.length} chars`); ok("Picture with no words: clean", clean(r), why(r)); await r.ctx.close();
  r = await run("huge.png"); ok("Picture over the size limit: refused with a plain message, page still works", !r.text.trim() && /big|large|size|MB/i.test(r.note) && !r.errs.length, `note: ${r.note.slice(0, 80)}`); await r.ctx.close();
  r = await run("broken.pdf"); ok("Broken PDF: plain message, nothing runs", /no text Haq can read/.test(r.note) && clean(r), `note: ${r.note.slice(0, 60)} ${why(r)}`); await r.ctx.close();
  r = await run("hostile.png"); ok("Hostile words in a picture: kept as text, nothing runs", clean(r), `box: ${r.text.slice(0, 60).replace(/\s+/g, " ")} ${why(r)}`); await r.ctx.close();
  r = await run('"><img src=x onerror=alert(3)>.png'); ok("Hostile file name: shown as text, nothing runs", clean(r) && /Loaded/.test(r.note), `${why(r)}`); await r.ctx.close();
  r = await run("plain.txt"); ok("Text file: read as before", /withdraw consent/.test(r.text) && /^Loaded plain\.txt$/.test(r.note) && clean(r), `note: ${r.note}`); await r.ctx.close();
  // Two screenshots of a long notice add up; a text file replaces.
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); await p.goto(B + "/compliance.html#step1"); await p.waitForTimeout(1000);
    for (const f of ["clear.png", "hostile.png"]) { await p.setInputFiles("#file", `${d}/${f}`); await p.waitForFunction(() => /Loaded/.test(document.querySelector("#filename").textContent), null, { timeout: 110000 }); }
    const t = await p.locator("#notice").inputValue(); ok("Two screenshots add up in the box", /withdraw your consent/i.test(t) && /collect your email/i.test(t)); await ctx.close(); }
  console.log(out.join("\n")); console.log(`\n${fail} failed`); await b.close(); process.exit(fail ? 1 : 0);
})();
