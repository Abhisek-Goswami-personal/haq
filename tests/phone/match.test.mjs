import test from "node:test";
import assert from "node:assert/strict";
import { kmp, boyerMoore, fuzzy, find, scan, normalize, AS_REPORTED } from "../../app/phone/lib/match.js";

const naive = (t, p) => { const o = []; for (let i = 0; i + p.length <= t.length; i++) if (t.startsWith(p, i)) o.push(i); return o; };
test("KMP and Boyer-Moore agree with a plain search on many cases", () => {
  const cases = [["aaaaaa", "aa"], ["abracadabra", "abra"], ["abcabcabd", "abcabd"], ["hello world", "o w"], ["x", "xy"], ["aabaacaadaabaaba", "aaba"], ["mississippi", "issi"], ["graph.facebook.com graph.facebook.com", "graph.facebook.com"]];
  for (const [t, p] of cases) { assert.deepEqual(kmp(t, p), naive(t, p), "kmp " + p); assert.deepEqual(boyerMoore(t, p), naive(t, p), "bm " + p); }
});
test("random strings: both match a plain search", () => {
  let s = 7; const r = () => (s = (s * 1103515245 + 12345) & 0x7fffffff); const ab = "abc";
  for (let i = 0; i < 300; i++) { const t = Array.from({ length: 5 + (r() % 40) }, () => ab[r() % 3]).join(""), p = Array.from({ length: 1 + (r() % 6) }, () => ab[r() % 3]).join(""); assert.deepEqual(kmp(t, p), naive(t, p)); assert.deepEqual(boyerMoore(t, p), naive(t, p)); }
});
test("fuzzy finds a near match and reports the edits", () => { const f = fuzzy("camera used by whatsap today", "whatsapp", 1); assert.equal(f.dist, 1); assert.equal(fuzzy("nothing here", "whatsapp", 1), null); });
test("find picks the tool: kmp for short, boyer-moore for long, fuzzy for near", () => {
  assert.equal(find("Microphone used 3 times", "microphone").method, "boyer-moore");
  assert.equal(find("Camera used 3 times", "camera").method, "kmp");
  const f = find("contacted graph.facebok.com 12 times", "graph.facebook.com"); assert.equal(f.method, "fuzzy"); assert.equal(f.exact, false);
  assert.equal(find("nothing relevant", "graph.facebook.com"), null);
});
test("whole words only: 'map' is not found inside 'mapping'", () => { assert.equal(find("mapping tool", "map"), null); assert.ok(find("map tool", "map")); });
test("OCR clean-up: rn read as m, 0 read as o", () => { assert.ok(find("Micr0phone", "microphone", { ocr: true })); assert.equal(normalize("Café  Ünï"), "cafe uni"); });
test("scan returns entries with the label and keeps extra fields", () => {
  const r = scan("Facebook SDK and AppsFlyer found", [{ id: "fb", terms: ["facebook sdk"], co: "Meta" }, { id: "af", term: "appsflyer", co: "AppsFlyer" }, { id: "zz", term: "tiktok" }]);
  assert.deepEqual(r.map((x) => x.id), ["fb", "af"]); assert.equal(r[0].co, "Meta"); assert.equal(r[0].note, AS_REPORTED);
});
