// Real-case run for SOS: each real case has a look-alike that must not trigger. Needs the lab build served:
//   npm run build && python3 security/serve.py dist 8812 prod   then   node tests/lab/sos-real-cases.mjs
import { chromium } from "playwright";
const B="http://127.0.0.1:8812"; const b = await chromium.launch({ args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"] }); const R=[]; let sent=0;
const open = async (tz="Asia/Kolkata", practice=true) => { const c = await b.newContext({ viewport:{width:390,height:844}, geolocation:{latitude:23.83,longitude:91.28,accuracy:12}, permissions:["geolocation","camera","microphone"], timezoneId:tz }); const p = await c.newPage();
  p.on("request", r => { if (!r.url().startsWith(B) && !/^(data|blob):/.test(r.url())) sent++; }); p.on("framenavigated", f => { if (/^(sms|tel):/.test(f.url())) sent++; });
  await p.goto(`${B}/sos/sos.html`); await p.waitForTimeout(900); if (practice) { await p.locator("#practice").check(); await p.waitForTimeout(200); } return p; };
const hold = async (p) => { const box = await p.locator("#sos, button:has-text('SOS')").first().boundingBox(); await p.mouse.move(box.x+box.width/2, box.y+box.height/2); await p.mouse.down(); await p.waitForTimeout(1400); await p.mouse.up(); await p.waitForTimeout(1800); };
const clear = async (p) => { for (const id of ["askok","alarmStop"]) { const x = p.locator("#"+id); if (await x.isVisible().catch(()=>false)) { await x.click(); await p.waitForTimeout(300); } } };
const replay = async (p, what) => { await clear(p); await p.locator("#replaywhat").selectOption(what); await p.locator("#replaygo").click(); await p.waitForTimeout(4500); const out = (await p.locator("#replayout").innerText()).trim(); const asked = await p.locator("#ask").isVisible() || await p.locator("#alarm").isVisible(); await clear(p); return `${out} Asked "Are you OK?": ${asked ? "yes" : "no"}`; };
const tel = (p) => p.evaluate(() => { const a = document.getElementById("call"); return (a.getAttribute("href") || a.textContent).replace(/\s+/g," ").trim(); });
const add = (n, kind, what, got, ok) => R.push(`${ok ? "PASS" : "FAIL"} | ${n} | ${kind} | ${what} | ${got}`);
// 1 and 2: crash and fall, with look-alikes
{ const p = await open(); await hold(p);
  let o = await replay(p, "carCrash"); add("1 Road crash", "real", "car crash trace", o, /ACCIDENT/i.test(o) && /expected/i.test(o) && /: yes/.test(o));
  o = await replay(p, "hardBraking"); add("1 Road crash", "look-alike", "hard braking", o, /No guess/i.test(o) && /: no/.test(o));
  o = await replay(p, "phoneDropped"); add("1 Road crash", "look-alike", "phone dropped", o, /No guess/i.test(o) && /: no/.test(o));
  o = await replay(p, "personFalls"); add("2 Fall", "real", "person falls", o, /FALL/i.test(o) && /expected/i.test(o) && /: yes/.test(o));
  o = await replay(p, "sitDownHard"); add("2 Fall", "look-alike", "sitting down hard", o, /No guess/i.test(o) && /: no/.test(o));
  o = await replay(p, "walkAway"); add("6 Trip", "real", "walk away and stop far from the start", o, /expected|stopped/i.test(o) && !/Expected .* got/i.test(o));
  await p.context().close(); }
// 3: followed (quiet, camera, police) against Other
{ const p = await open(); await hold(p); await p.locator("button:visible[data-use=followed]").click(); await p.waitForTimeout(3500);
  let s = await p.evaluate(() => ({ cam: document.getElementById("senses").open && !document.getElementById("senseVideo").hidden, loud: !!document.getElementById("loud").offsetParent, msg: document.getElementById("preview").textContent, inView: document.getElementById("senses").getBoundingClientRect().top < innerHeight - 120 }));
  add("3 Followed", "real", "tap Someone is following me", `camera on ${s.cam}, camera in view ${s.inView}, loud alarm hidden ${!s.loud}, message says followed ${/followed/i.test(s.msg)}, call ${await tel(p)}`, s.cam && s.inView && !s.loud && /followed/i.test(s.msg));
  await p.locator("button:visible[data-use=other]").click(); await p.waitForTimeout(1500);
  s = await p.evaluate(() => ({ cam: document.getElementById("senses").open, loud: !!document.getElementById("loud").offsetParent, video: !document.getElementById("senseVideo").hidden }));
  add("3 Followed", "look-alike", "tap Other", `camera section closed ${!s.cam}, camera off ${!s.video}, loud alarm back ${s.loud}`, !s.cam && !s.video && s.loud);
  await p.context().close(); }
// 4, 5, 7: the right service in the right country (live mode, so the Call link is real; nothing is tapped)
for (const [tz, name, want] of [["Asia/Kolkata","India",{ fire:"112", accident:"112", followed:"112" }],["Asia/Dubai","UAE",{ fire:"997", accident:"998", followed:"999" }],["Asia/Tokyo","Japan",{ fire:"119", accident:"119", followed:"110" }],["America/New_York","United States",{ fire:"911", accident:"911", followed:"911" }]]) {
  const p = await open(tz, false); await hold(p); const got = {};
  for (const u of ["fire","accident","followed","self"]) { await p.locator(`button:visible[data-use=${u}]`).click(); await p.waitForTimeout(500); got[u] = (await tel(p)).replace("tel:",""); }
  add("4 Fire, 7 Abroad", tz === "Asia/Kolkata" ? "real" : "real (abroad)", `${name}: fire / accident / followed`, `${got.fire} / ${got.accident} / ${got.followed}; self-harm line ${got.self}`, got.fire===want.fire && got.accident===want.accident && got.followed===want.followed);
  await p.context().close(); }
{ const p = await open("UTC", false); await hold(p); add("7 Abroad", "look-alike", "phone gives no known place", `call ${(await tel(p)).replace("tel:","")}; ${(await p.locator("#helpline").innerText()).slice(0,90)}`, /112/.test(await tel(p))); await p.context().close(); }
// 6: trip watch, checked in on time
{ const p = await open(); await p.locator("#tripmin").selectOption("15"); await p.locator("#tripgo").click(); await p.waitForTimeout(2500); await p.locator("#tripsafe").click(); await p.waitForTimeout(600);
  const s = await p.evaluate(() => ({ line: document.getElementById("tripline").hidden, msg: document.getElementById("preview").textContent })); add("6 Trip", "look-alike", "I'm safe tapped on time", `trip line gone ${s.line}, no "No check in" in the message ${!/No check in/.test(s.msg)}`, s.line && !/No check in/.test(s.msg)); await p.context().close(); }
add("8 Never sends by itself", "all runs", "texts, calls or outside requests without a tap", String(sent), sent === 0);
console.log(R.join("\n")); await b.close(); if (R.some((r) => r.startsWith("FAIL"))) process.exit(1);
