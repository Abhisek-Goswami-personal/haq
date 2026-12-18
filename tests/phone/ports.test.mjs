import { test } from "node:test"; import assert from "node:assert/strict";
import { portInfo, portSummary, PORT_IDEA } from "../../app/phone/lib/ports.js";
import { diagnose, parseAny } from "../../app/phone/lib/terminal.js";
import { SAMPLE_LSOF } from "./fixtures.mjs";
import { snapshot, trackerProfile } from "../../app/phone/lib/live.js";

test("ports are explained in plain words, never just a number", () => {
  for (const n of [443, 80, 53, 5228, 3389, 8080, 60000, 31337, "", undefined]) { const i = portInfo(n); assert.ok(i.name && i.plain && i.label, String(n)); }
  assert.equal(portInfo(443).level, "normal"); assert.equal(portInfo(80).level, "check"); assert.equal(portInfo(3389).level, "check");
  assert.match(portInfo(60000).label, /temporary/); assert.equal(portInfo(31337).level, "unknown");
  assert.match(PORT_IDEA, /harbour/i); assert.match(PORT_IDEA, /berth/i);
  assert.equal(portSummary(["443", "80", "443"]).infos.length, 2);
});
test("paste check tells people what went wrong", () => {
  assert.equal(diagnose("").state, "empty");
  assert.equal(diagnose("lsof -i -nP").state, "echo");
  assert.equal(diagnose("zsh: command not found: lsof").state, "notfound");
  assert.equal(diagnose("lsof: Operation not permitted").state, "denied");
  assert.equal(diagnose("hello there").state, "unknown");
  const ok = diagnose(SAMPLE_LSOF); assert.equal(ok.state, "ok"); assert.equal(ok.result.kind, "conn");
  assert.ok(parseAny(SAMPLE_LSOF).processes.some((p) => p.name === "mystery" && p.ports.includes("8081")));
});
test("the tracker's note is built only from what the page read", async () => {
  const env = { navigator: { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 9) Chrome/120", languages: ["en-IN", "hi"], hardwareConcurrency: 8, maxTouchPoints: 5 }, screen: { width: 412, height: 915 }, devicePixelRatio: 2.6, Intl };
  const t = trackerProfile(await snapshot(env));
  assert.ok(t.lines.length >= 4); assert.ok(t.lines.some((l) => /Android/.test(l))); assert.match(t.closing, /on your device/);
  assert.ok(!t.lines.some((l) => /undefined|null/.test(l)));
});
