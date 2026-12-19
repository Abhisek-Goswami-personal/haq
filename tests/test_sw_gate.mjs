// The lab's sign-in page (200, no-store) must never be saved by a service worker as if it were the app.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

async function install(file, answer) {
  const src = readFileSync(new URL(`../app/${file}`, import.meta.url), "utf8").replace("__BUILD_ID__", "t");
  const saved = [], handlers = {}; let lastRes;
  const cache = { put: async (k, v) => saved.push(String(k.url || k)), match: async () => undefined, addAll: async (rs) => { lastRes = answer(); for (const r of rs) saved.push(String(r.url || r)); }, keys: async () => saved.map((u) => ({ url: u })) };
  cache.match = async () => lastRes;
  const ctx = { self: { addEventListener: (n, f) => (handlers[n] = f), skipWaiting() {}, clients: { claim() {} }, location: { href: "https://x/" } }, location: { origin: "https://x", href: "https://x/sw.js" },
    caches: { open: async () => cache, keys: async () => [], delete: async () => { saved.length = 0; return true; } }, fetch: async () => (lastRes = answer()), Request: class { constructor(u) { this.url = String(u); } }, Response, URL, console };
  vm.runInNewContext(src, ctx);
  let ok = true; await new Promise((res) => handlers.install({ waitUntil: (p) => p.then(() => res(), () => { ok = false; res(); }) }));
  return { ok, saved };
}
const gate = () => new Response("<h1>Haq lab</h1>", { status: 200, headers: { "Cache-Control": "no-store", "Content-Type": "text/html" } });
const app = () => new Response("{\"packs\":[]}", { status: 200, headers: { "Content-Type": "application/json" } });
for (const f of ["sw.js", "phone/sw.js", "sos/sw.js"]) {
  const a = await install(f, gate); assert.equal(a.ok, false, `${f}: installing while signed out must fail, not save the sign-in page`); assert.equal(a.saved.length, 0, `${f}: nothing saved`);
}
const b = await install("sw.js", app); assert.equal(b.ok, true, "sw.js: a normal install still works"); assert.ok(b.saved.length > 5);
console.log("service worker gate ok");
