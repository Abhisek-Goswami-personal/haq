// Each page gets only what it needs: camera and microphone on SOS and Know your data only; WebAssembly only where the
// on-device reader runs; no inline script or eval anywhere. Run: node tests/lab/headers.cjs http://127.0.0.1:8812
const { chromium } = require("playwright"); const B = process.argv[2] || "http://127.0.0.1:8812"; let fail = 0;
const ok = (n, c, note = "") => { console.log(`${c ? "PASS" : "FAIL"} ${n}${note ? "  (" + note + ")" : ""}`); if (!c) fail++; };
const CAM = ["/sos/sos.html", "/phone/phone.html"], WASM = ["/scam.html", "/report.html", "/compliance.html", "/phone/phone.html"];
const PAGES = ["/index.html", "/report.html", "/scam.html", "/benefits.html", "/compliance.html", "/community.html", "/privacy.html", "/sos/sos.html", "/sos/live.html", "/phone/phone.html", "/lab.html"];
(async () => {
  const b = await chromium.launch();
  for (const pg of PAGES) {
    const ctx = await b.newContext(); const p = await ctx.newPage(); const res = await p.goto(B + pg); const h = res.headers(); const csp = h["content-security-policy"] || "", pp = h["permissions-policy"] || "";
    ok(`${pg}: has a content policy with no inline script and no eval`, /script-src 'self'/.test(csp) && !/'unsafe-inline'|'unsafe-eval'/.test((csp.match(/script-src[^;]*/) || [""])[0]), (csp.match(/script-src[^;]*/) || ["none"])[0]);
    ok(`${pg}: WebAssembly ${WASM.includes(pg) ? "allowed (on-device reader)" : "not allowed"}`, /wasm-unsafe-eval/.test(csp) === WASM.includes(pg));
    ok(`${pg}: camera and microphone ${CAM.includes(pg) ? "can be asked for" : "blocked"}`, CAM.includes(pg) ? /camera=\(self\)/.test(pp) && /microphone=\(self\)/.test(pp) : /camera=\(\)/.test(pp) && /microphone=\(\)/.test(pp), pp.slice(0, 60));
    ok(`${pg}: cannot be framed by another site, sniffing off`, /frame-ancestors 'self'|frame-ancestors 'none'/.test(csp) && /nosniff/.test(h["x-content-type-options"] || ""));
    // what the browser really does, not only what the header says (a string timer is eval, and runs outside the test's own call)
    const real = await p.evaluate(async () => { window.__ev = 0; try { setTimeout("window.__ev=1", 0); } catch {} await new Promise((r) => setTimeout(r, 80)); const ev = window.__ev ? "ran" : "blocked"; const s = document.createElement("script"); s.textContent = "window.__inl=1"; document.head.append(s); const cam = document.featurePolicy ? document.featurePolicy.allowsFeature("camera") : null; return { ev, inl: !!window.__inl, cam }; });
    ok(`${pg}: in the browser, eval and inline script do not run`, real.ev === "blocked" && !real.inl, JSON.stringify(real));
    if (real.cam !== null) ok(`${pg}: in the browser, camera is ${CAM.includes(pg) ? "available to ask" : "off"}`, real.cam === CAM.includes(pg));
    await ctx.close();
  }
  console.log(`\n${fail} failed`); await b.close(); process.exit(fail ? 1 : 0);
})();
