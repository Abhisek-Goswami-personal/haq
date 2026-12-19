import test from "node:test";
import assert from "node:assert/strict";
import { UNIVERSAL, REGIONS, tipsFor, countryNote } from "../../app/phone/lib/tips.js";

const all = [...UNIVERSAL, ...Object.values(REGIONS).flatMap((r) => r.tips)];

test("every tip with a source has an https link, advice has none", () => {
  for (const t of all) {
    if (t.kind === "advice") assert.equal(t.source, null, t.id);
    else assert.match(t.source.url, /^https:\/\//, t.id);
  }
});
test("official tips link to a government or regulator site", () => {
  for (const t of all.filter((x) => x.kind === "official")) assert.match(new URL(t.source.url).hostname, /(^|\.)trai\.gov\.in$/, t.id);
});
test("India has the 140, 1600 and 1601 tips", () => {
  const ids = tipsFor("IN").region.map((t) => t.id);
  for (const id of ["in-140", "in-1600", "in-1600b", "in-1601"]) assert.ok(ids.includes(id), id);
  assert.equal(tipsFor("IN").regionName, "India");
});
test("a country with no read regulator page gets the universal tips and a note, not made-up rules", () => {
  const t = tipsFor("US");
  assert.equal(t.region.length, 0); assert.equal(t.regionNote, countryNote); assert.ok(t.universal.length >= 5);
  assert.deepEqual(tipsFor("").region, []);
});
test("wording never claims proof of listening", () => {
  const mic = UNIVERSAL.find((t) => t.id === "mic");
  assert.match(mic.plain, /Not proven/);
  for (const t of all) assert.doesNotMatch(t.plain, /\b(proves?|guaranteed|always safe)\b/i, t.id);
});
test("unique ids", () => { assert.equal(new Set(all.map((t) => t.id)).size, all.length); });
