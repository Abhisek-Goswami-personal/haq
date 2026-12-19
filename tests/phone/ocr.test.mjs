import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { ocrImage, ocrSupported, OcrError, MAX_BYTES, OCR_FILES } from "../../app/phone/lib/ocr.js";

const dir = new URL("../../app/phone/ocr", import.meta.url).pathname;
const files = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)]));

test("the bundled OCR files are exactly the ones that were checked in (sha256)", () => {
  const want = Object.fromEntries(readFileSync(new URL("./ocr-files.sha256", import.meta.url), "utf8").trim().split("\n").map((l) => { const [h, f] = l.split(/\s+/); return [f.replace(/^\.\//, ""), h]; }));
  const have = files(dir).map((f) => f.slice(dir.length + 1)).filter((f) => f !== "NOTICE.txt").sort();
  assert.deepEqual(have, Object.keys(want).sort());
  for (const f of have) assert.equal(createHash("sha256").update(readFileSync(join(dir, f))).digest("hex"), want[f], f);
});
test("the notice names every third-party file and its licence", () => {
  const n = readFileSync(join(dir, "NOTICE.txt"), "utf8");
  for (const w of ["tesseract.js 7.0.0", "tesseract.js-core 7.0.0", "eng.traineddata.gz", "Apache-2.0", "Nothing is uploaded"]) assert.ok(n.includes(w), w);
});
test("OCR comes only from Haq's own site: no web address in the module, every file is local", () => {
  const src = readFileSync(new URL("../../app/phone/lib/ocr.js", import.meta.url), "utf8").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(src, /https?:\/\//); assert.doesNotMatch(src, /\bfetch\s*\(|XMLHttpRequest|eval\s*\(|new Function|innerHTML/);
  assert.match(src, /workerBlobURL: false/); assert.match(src, /cacheMethod: "none"/);
  for (const u of OCR_FILES) assert.match(u, /\/phone\/ocr\//);
});
test("OCR refuses what it cannot do, in plain words", async () => {
  assert.equal(ocrSupported({}), false); assert.equal(ocrSupported({ Worker() {}, WebAssembly: {} }), true);
  await assert.rejects(ocrImage({ size: MAX_BYTES + 1 }), (e) => e instanceof OcrError && e.code === "big" && /Crop it or paste the text/.test(e.plain));
});
test("the page loads OCR only on tap, can switch it off, and keeps no picture text", () => {
  const js = readFileSync(new URL("../../app/phone/phone.js", import.meta.url), "utf8");
  assert.match(js, /ocrOn = \(\) => store\.get\("haq-phone-ocr"\) !== "0"/); assert.match(js, /if \(!ocrOn\(\)\)/);
  assert.doesNotMatch(js, /import\(\s*["']\.\/ocr|from "\.\/ocr\//); assert.match(js, /ocrClose\(\)/);
  const csp = readFileSync(new URL("../../app/_headers", import.meta.url), "utf8");
  assert.match(csp.split("/phone/*")[1], /script-src 'self' 'wasm-unsafe-eval';/); assert.doesNotMatch(csp.split("/phone/*")[0], /wasm-unsafe-eval'[^#]*\n\n\/phone/); // global rule stays strict
});
