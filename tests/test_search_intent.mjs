// What the person means (app/search-intent.js), measured on phrases the model was never trained on.
// tests/data/search-holdout.json was written by separate reviewers who had not seen training/search/. Keep it that way:
// a phrase that fails here is a reason to add other examples of that situation, never to copy the phrase into the training files.
// Run: node tests/test_search_intent.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { load, ready, intentsOf, scamKind } from "../app/search-intent.js";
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
const train = ["situations-0", "situations-1", "situations-2", "situations-3", "situations-4", "situations-5", "words"].map((f) => readFileSync(new URL(`training/search/${f}.txt`, root), "utf8").toLowerCase()).join("\n");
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
