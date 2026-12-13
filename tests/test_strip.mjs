// The red strip (theme.js): each number with whom it reaches, in each language, and a
// stored value that is not a known country (even "toString") falls back to India.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const pack = JSON.parse(readFileSync(new URL("../packs/scam/world.json", import.meta.url), "utf8"));
const calls = JSON.stringify(Object.fromEntries(pack.countries.map((c) => [c.code, c.calls])));
const src = readFileSync(new URL("../app/theme.js", import.meta.url), "utf8").replace("{/*__EMERGENCY__*/}", calls);
const box = { window: {}, MutationObserver: class { observe() {} disconnect() {} }, location: { pathname: "/scam" }, localStorage: { getItem: () => null }, sessionStorage: { getItem: () => null }, setTimeout() {},
  document: { documentElement: { setAttribute() {}, hasAttribute: () => true, classList: { add() {}, remove() {} } }, head: { appendChild() {} }, createElement: () => ({}), addEventListener() {} } };
vm.runInNewContext(src, box);
const strip = box.window.haqCalls;

assert.equal(strip("DE", "en"), 'Call <a href="tel:110">110</a>\u00a0(police) or <a href="tel:112">112</a>\u00a0(ambulance, fire).');
assert.match(strip("DE", "hi"), /पर कॉल करें।$/);
for (const bad of ["toString", "__proto__", "constructor", "XX"]) assert.equal(strip(bad, bad), "", `"${bad}" gives no numbers, so a caller never shows India's by accident`);
for (const c of pack.countries) for (const l of ["en", "hi", "bn", "es", "fr", "de", "mr", "ta", "te", "ml", "kn", "ur"]) assert.match(strip(c.code, l), /tel:[0-9]{2,6}/, `${c.code} ${l} has a number`);
console.log("strip: ok");
