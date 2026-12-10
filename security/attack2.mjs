import { chromium, devices } from "playwright";
const b = await chromium.launch(); const out = [];
const ctxp = async () => { const c = await b.newContext(devices["iPhone 13"]); return c.newPage(); };
// A. Clickjacking from another origin
{ const p = await ctxp(); await p.goto("http://127.0.0.1:8803/frame.html"); await p.waitForTimeout(1500);
  for (const [id, port] of [["a", 8801], ["b", 8802]]) {
    const f = p.frames().find((x) => x.url().includes(`:${port}/report.html`));
    let ok = false; try { ok = f ? (await f.evaluate(() => document.body.innerText.length)) > 50 : false; } catch {}
    out.push(`framing by another site, ${port === 8801 ? "production headers" : "no headers (control)"}: ${ok ? "LOADED" : "blocked"}`);
  } await p.context().close(); }
// B. Code injected on the page and data leaving it: see attack3.mjs, which runs as a real
// page script. (Playwright's own evaluate() goes through a debugging channel that skips CSP.)
// C. Poisoned rule packs (fingerprints updated), with and without CSP
for (const port of [8804, 8805]) {
  const found = [];
  for (const url of ["/report.html#example=uber-driver", "/report.html#example=zepto-partner", "/benefits.html#example=farmer", "/compliance.html", "/index.html", "/scam.html#country=IN&type=phishing"]) {
    const p = await ctxp(); await p.goto(`http://127.0.0.1:${port}${url}`); await p.waitForTimeout(1300);
    if (url.startsWith("/report")) { await p.evaluate(() => { const g = document.getElementById("go"); if (g) { const c = document.getElementById("confirm"); c.checked = true; g.hidden = false; g.click(); } }); await p.waitForTimeout(800); }
    if (url.startsWith("/scam")) { await p.evaluate(() => document.getElementById("go")?.click()); await p.waitForTimeout(600); }
    if (url.startsWith("/benefits")) { await p.evaluate(() => document.querySelector("#go,#eb-go,button.primary")?.click()); await p.waitForTimeout(600); }
    if (url.startsWith("/compliance")) { await p.evaluate(() => { const t = document.querySelector("textarea"); t.value = "We collect your name and email and share it with partners."; t.dispatchEvent(new Event("input", { bubbles: true })); document.querySelector("#check,#go,button.primary")?.click(); }); await p.waitForTimeout(600); }
    const r = await p.evaluate(() => ({ pwn: window.__pwn || null, els: [...document.querySelectorAll("#pwn1,#pwn2")].length, shown: document.body.innerText.includes('"><img src=x') }));
    found.push(`${url.split("#")[0]} ran=${r.pwn} elements=${r.els} shownAsText=${r.shown}`);
    await p.context().close();
  }
  out.push(`poisoned rule packs, ${port === 8804 ? "production headers" : "no headers"}:\n   ${found.join("\n   ")}`);
}
// D. Pack changed without updating its fingerprint
{ const p = await ctxp(); await p.goto("http://127.0.0.1:8806/report.html"); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => ({ tampered: document.body.innerText.includes("Tampered law"), msg: (document.body.innerText.match(/integrity check[^.]*\./) || [""])[0] }));
  out.push(`tampered pack: used=${r.tampered} message="${r.msg}"`); await p.context().close(); }
await b.close(); console.log(out.join("\n"));
