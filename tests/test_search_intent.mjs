// What the person means (app/search-intent.js), measured on phrases the model was never trained on.
// tests/data/search-holdout.json was written by separate reviewers who had not seen training/search/. Keep it that way:
// a phrase that fails here is a reason to add other examples of that situation, never to copy the phrase into the training files.
// Run: node tests/test_search_intent.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { load, loadMeaning, ready, intentsOf, scamKind, industriesOf, schemesOf, industryFor, schemeFor, likely } from "../app/search-intent.js";
const root = new URL("../", import.meta.url);
assert.deepEqual(intentsOf("someone is following me"), [], "without the model there is no guess, so search goes by words");
assert.equal(await load("./no-such-file.js"), false); assert.equal(ready(), false);
assert.equal(await load(), true);
const top = (q) => intentsOf(q)[0].id;
for (const [q, want] of [["a man is following me home", "danger"], ["mera beta kho gaya hai", "danger"], ["my boss keeps insulting me", "harass"], ["paise kat gaye account se", "money"], ["fake police video call", "scam"], ["our customer database was leaked", "breach"], ["widow pension for my mother", "schemes"], ["which laws apply to my startup", "business"], ["weather today", "other"], ["qwzx vbnm", "other"]]) assert.equal(top(q), want, q);
assert.equal(top("a man is folowing me hom"), "danger", "typos still work");
const p = intentsOf("help").reduce((a, m) => a + m.p, 0); assert.ok(Math.abs(p - 1) < 1e-9, "the chances add up to 1");
for (const q of ["", "   ", "!!!", "😀", "a", "x".repeat(5000)]) assert.ok(Array.isArray(intentsOf(q)), `no crash on ${q.slice(0, 5)}`);
// Every kind of scam the model names exists on the Scam page.
const kinds = new Set(JSON.parse(readFileSync(new URL("packs/scam/world.json", root))).types.map((t) => t.id));
const model = (await import("../app/search-model.js")).default;
for (const k of model.types.labels) assert.ok(kinds.has(k), k);
assert.equal(scamKind("olx buyer sent me a qr code"), "shopping"); assert.equal(scamKind("hello"), "");

const PASS = { D: ["danger", "harass"], H: ["harass", "danger", "scam"], M: ["money", "scam"], S: ["scam", "money"], B: ["breach"], G: ["schemes"], C: ["business"] };
const hold = JSON.parse(readFileSync(new URL("tests/data/search-holdout.json", root)));
const train = ["situations-0", "situations-1", "situations-2", "situations-3", "situations-4", "situations-5", "situations-10", "situations-11", "situations-12", "situations-13", "situations-14", "words"].map((f) => readFileSync(new URL(`training/search/${f}.txt`, root), "utf8").toLowerCase()).join("\n");
let n = 0, first = 0, two = 0, danger = 0, seen = 0; const by = {};
for (const s of hold) for (const [lang, q] of Object.entries(s.p)) {
  const m = intentsOf(q).filter((x) => x.id !== "other"), ok = (x) => PASS[s.code].includes(x.id), t = m.slice(0, 2).some(ok);
  n++; first += ok(m[0]); two += t; if (q.length > 24 && train.includes(q.toLowerCase())) seen++;
  if (s.code === "D") danger += !m.slice(0, 2).some((x) => x.id === "danger") && m.find((x) => x.id === "danger").p < 0.06;
  (by[lang] ||= [0, 0]); by[lang][0]++; by[lang][1] += t;
}
assert.equal(seen, 0, "a test phrase was copied into the training files");
assert.equal(danger, 0, "every danger phrase must bring up Intelligent SOS");
assert.ok(first / n >= 0.88, `first guess right: ${(100 * first / n).toFixed(1)}%`);
assert.ok(two / n >= 0.95, `right in the top two: ${(100 * two / n).toFixed(1)}%`);
for (const [l, [a, b]] of Object.entries(by)) assert.ok(b / a >= 0.9, `${l}: ${(100 * b / a).toFixed(0)}% in the top two`);
console.log(`search intent: ${n} unseen phrases, first guess right ${(100 * first / n).toFixed(1)}%, in the top two ${(100 * two / n).toFixed(1)}%`);

// The bigger model: whole sentences, industries and schemes. tests/data/finer-holdout.json was written by a separate tester too; the same rule applies.
assert.deepEqual([industriesOf("i run a hospital"), schemesOf("farmer")], [[], []], "nothing is guessed before it has loaded");
assert.equal(await loadMeaning(), true);
for (const q of ["", "   ", "!!!", "a", "x".repeat(5000), "constructor", "__proto__"]) assert.ok(Array.isArray(intentsOf(q)) && Array.isArray(industryFor(q)) && Array.isArray(schemeFor(q)), `no crash on ${q.slice(0, 9)}`);
const sum = intentsOf("i run a hospital").reduce((a, m) => a + m.p, 0); assert.ok(Math.abs(sum - 1) < 1e-9, "the chances add up to 1");
const read = (f) => JSON.parse(readFileSync(new URL(f, root)));
const real = { business: new Set(read("packs/map/world.json").industries.map((i) => i.id)), schemes: new Set([...read("packs/benefits/india.json").schemes.map((x) => x.id), "none"]) };
for (const [list, ids] of [[industriesOf("x y"), real.business], [schemesOf("x y"), real.schemes]]) { assert.equal(list.length, ids.size); for (const x of list) assert.ok(ids.has(x.id), x.id); }
assert.deepEqual(industryFor("someone is following me"), []); assert.deepEqual(schemeFor("i run a hospital"), []);
{
  let n = 0, one = 0, both = 0;
  for (const x of hold) for (const q of Object.values(x.p)) { const m = intentsOf(q).filter((y) => y.id !== "other"), ok = (y) => PASS[x.code].includes(y.id); n++; one += ok(m[0]); both += m.slice(0, 2).some(ok); }
  assert.ok(one / n >= 0.92 && both / n >= 0.98, `with whole sentences: ${(100 * one / n).toFixed(1)}%, ${(100 * both / n).toFixed(1)}%`);
  console.log(`search meaning: the same ${n} phrases, first guess right ${(100 * one / n).toFixed(1)}%, in the top two ${(100 * both / n).toFixed(1)}%`);
}
const fresh = read("tests/data/finer-holdout.json"), taught = ["situations-6", "situations-7", "finer"].map((f) => readFileSync(new URL(`training/search/${f}.txt`, root), "utf8").toLowerCase()).join("\n");
for (const [name, rows, of, min] of [["industry", fresh.industry, industriesOf, 0.92], ["scheme", fresh.scheme, schemesOf, 0.94]]) {
  let n = 0, hit = 0, wrong = 0, copied = 0;
  for (const r of rows) for (const q of Object.values(r.p)) { const l = likely(of(q)), ok = l.some((id) => r.want.includes(id)); n++; hit += ok; wrong += l.length === 1 && !ok; if (q.length > 24 && taught.includes(q.toLowerCase())) copied++; }
  assert.equal(copied, 0, "a test phrase was copied into the training files");
  assert.ok(hit / n >= min, `${name}: the right one offered ${(100 * hit / n).toFixed(1)}%`);
  assert.ok(wrong / n <= 0.05, `${name}: sure and wrong ${(100 * wrong / n).toFixed(1)}%`);
  console.log(`search ${name}: ${n} unseen phrases, the right one offered ${(100 * hit / n).toFixed(1)}%, sure but wrong ${(100 * wrong / n).toFixed(1)}%`);
}
