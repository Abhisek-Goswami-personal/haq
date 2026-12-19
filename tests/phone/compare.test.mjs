import test from "node:test";
import assert from "node:assert/strict";
import { snapshot, parseSnapshot, compare } from "../../app/phone/lib/compare.js";
import { analyse, tipFor } from "../../app/phone/lib/textscan.js";

const rep = (over = {}) => ({ items: [{ id: "perm-geolocation", label: "Location permission", value: "Prompt", level: 0 }, { id: "ua", label: "Browser name", value: "Mozilla/5.0 (secret-device)", level: 1 }], sensors: [{ id: "motion", label: "Motion", state: "asks", level: 0 }, { id: "bt", label: "Bluetooth", state: "asks", level: 0 }], rules: [{ id: "fp", title: "Details that can recognise your phone", level: 1 }], ...over });

test("snapshot keeps labels, states and levels, and only a few safe values", () => {
  const s = snapshot(rep()); const txt = JSON.stringify(s);
  assert.equal(s.haq, "know-your-data-snapshot"); assert.doesNotMatch(txt, /secret-device|Mozilla/);
  assert.equal(s.items.find((i) => i.id === "perm-geolocation").value, "Prompt"); assert.equal(s.items.find((i) => i.id === "ua").value, undefined);
});
test("compare finds changed sensors, permissions and rules", () => {
  const older = snapshot(rep()), newer = snapshot(rep({ items: [{ id: "perm-geolocation", label: "Location permission", value: "Allowed", level: 2 }], sensors: [{ id: "motion", label: "Motion", state: "read", level: 2 }, { id: "bt", label: "Bluetooth", state: "asks", level: 0 }], rules: [{ id: "fp", title: "Details that can recognise your phone", level: 2 }, { id: "gpc", title: "No signal sent", level: 1 }] }));
  const c = compare(older, newer), t = c.changes.map((x) => x.plain).join(" | ");
  assert.match(t, /Motion: was asks first, now read without asking/); assert.match(t, /Location permission: was Prompt, now Allowed/); assert.match(t, /New finding: No signal sent/); assert.match(t, /level 1 to 2/);
  assert.ok(c.changes.every((x) => typeof x.worse === "boolean")); assert.match(c.verdict, /reason to look, not proof/);
});
test("same report: nothing changed", () => { const s = snapshot(rep()); assert.equal(compare(s, s).changes.length, 0); assert.match(compare(s, s).verdict, /Nothing changed/); });
test("a bad or hostile file is rejected or cleaned", () => {
  assert.equal(parseSnapshot("not json"), null); assert.equal(parseSnapshot("{}"), null); assert.equal(parseSnapshot(JSON.stringify({ haq: "other", v: 1 })), null);
  const evil = parseSnapshot(JSON.stringify({ haq: "know-your-data-snapshot", v: 1, items: [{ id: "x".repeat(500), label: "<img src=x onerror=1>", level: "9", extra: "drop" }, "junk", null], sensors: "nope", rules: [] }));
  assert.equal(evil.items.length, 1); assert.equal(evil.items[0].id.length, 40); assert.equal(evil.items[0].extra, undefined); assert.deepEqual(evil.sensors, []);
});
test("nearby devices, Wi-Fi scanning and ultra-wideband are matched with a tip", () => {
  const r = analyse("Blinkit Local Network access 12 times\nMapsApp Wi-Fi scan background 30 times\nultra-wideband: FindMy nearby interaction", { apps: ["Blinkit", "MapsApp"] });
  const ids = r.rows.map((x) => x.id); assert.ok(ids.includes("s:local:Blinkit")); assert.ok(ids.includes("s:wifi:MapsApp")); assert.ok(ids.includes("s:uwb"));
  assert.match(tipFor("wi-fi scanning"), /Wi-Fi scanning/); assert.match(tipFor("local network and smart devices"), /Local network/); assert.match(tipFor("ultra-wideband (close-range tracking)"), /Nearby interaction/);
});
