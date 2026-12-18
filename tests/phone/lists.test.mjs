import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateLists } from "../../app/phone/lib/lists.js";
import { analyse } from "../../app/phone/lib/textscan.js";

const ok = (o) => JSON.stringify({ haq: "know-your-data-lists", v: 1, updated: "2026-12-12", ...o });
test("the shipped lists.json is valid", () => { const v = validateLists(readFileSync(new URL("../../app/phone/lists.json", import.meta.url), "utf8")); assert.ok(v); assert.equal(v.tips.length, 0); });
test("rejects wrong shape, wrong version, huge or non-JSON input", () => {
  assert.equal(validateLists("nope"), null); assert.equal(validateLists("{}"), null); assert.equal(validateLists(JSON.stringify({ haq: "know-your-data-lists", v: 2 })), null);
  assert.equal(validateLists("x".repeat(200001)), null); assert.equal(validateLists(null), null);
});
test("a sourced tip needs an https source; advice needs none; bad tips are dropped", () => {
  const v = validateLists(ok({ tips: [
    { id: "a", title: "T", plain: "P", kind: "official", source: { label: "Reg", url: "https://regulator.example/page" } },
    { id: "b", title: "T", plain: "P", kind: "official", source: { label: "Reg", url: "http://regulator.example/page" } },
    { id: "c", title: "T", plain: "P", kind: "official" },
    { id: "d", title: "T", plain: "P", kind: "advice" },
    { id: "e", title: "T", plain: "P", kind: "made-up" }, "junk", null] }));
  assert.deepEqual(v.tips.map((t) => t.id), ["up-a", "up-d"]);
});
test("apps and tracker words are trimmed and capped; short tracker words are dropped", () => {
  const v = validateLists(ok({ apps: { BR: ["  iFood ", "x".repeat(200)], xx: ["bad"], IN: "nope" }, trackers: [{ company: "NewAds", role: "ads", terms: ["newads.example", "ab"] }, { company: "", terms: ["zzzzzz"] }] }));
  assert.deepEqual(Object.keys(v.apps), ["BR"]); assert.equal(v.apps.BR[0], "iFood"); assert.equal(v.apps.BR[1].length, 60);
  assert.deepEqual(v.trackers, [{ id: "NewAds", company: "NewAds", role: "ads", terms: ["newads.example"] }]);
});
test("a tracker word from an update is matched by the text scan", () => {
  const v = validateLists(ok({ trackers: [{ company: "NewAds", role: "ads", terms: ["newads.example"] }] }));
  assert.equal(analyse("App contacted newads.example 5 times", {}).rows.length, 0);
  assert.ok(analyse("App contacted newads.example 5 times", { extraTrackers: v.trackers }).rows.some((r) => r.company === "NewAds"));
});
test("no cookie or identifier is sent: the page code uses omit credentials and no-referrer", () => {
  const s = readFileSync(new URL("../../app/phone/phone.js", import.meta.url), "utf8");
  assert.match(s, /credentials: "omit"/); assert.match(s, /referrerPolicy: "no-referrer"/); assert.match(s, /cache: "no-store"/);
  const sw = readFileSync(new URL("../../app/phone/sw.js", import.meta.url), "utf8"); assert.match(sw, /lists\.json/);
});
