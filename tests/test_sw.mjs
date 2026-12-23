// Guards offline use: every file a page fetches on a tap is cached on install,
// and a file that is not cached fails instead of quietly turning into the Home page.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const sw = readFileSync(new URL("../app/sw.js", import.meta.url), "utf8");
const shell = sw.slice(sw.indexOf("const SHELL = ["), sw.indexOf("];", sw.indexOf("const SHELL = [")));
for (const f of ["compliance.js", "report.js", "benefits.js", "next/next.js"]) {
  const src = readFileSync(new URL(`../app/${f}`, import.meta.url), "utf8");
  for (const [, url] of src.matchAll(/fetch\("\.\.\/(examples\/[^"]+)"\)/g)) {
    assert.ok(shell.includes(`"./${url}"`), `sw.js: ${url} (fetched by ${f}) is not cached for offline use`);
  }
}
assert.match(sw, /mode === "navigate"/, "sw.js: only page loads may fall back to Home when offline");
assert.match(readFileSync(new URL("../app/common.js", import.meta.url), "utf8"), /"\.\/sos\/sw\.js"/, "common.js: SOS must be saved for offline use on the first visit to any page");
// Home waits for the words in other languages, so the page has often loaded before next.js runs; a bare "load" listener then never fires and nothing is saved for offline.
assert.match(readFileSync(new URL("../app/next/next.js", import.meta.url), "utf8"), /readyState === "complete" \? keep\(\)/, "next.js: Home must save the offline copy even when the page finished loading first (Hindi and other languages)");
console.log("service worker ok");

// Every offline worker takes its version from the build, so a release can never leave a phone on an old copy.
{
  const { readFileSync } = await import("node:fs");
  for (const f of ["sw.js", "sos/sw.js", "phone/sw.js"]) { const s = readFileSync(new URL("../app/" + f, import.meta.url), "utf8"); if (!/"haq-[a-z-]*__BUILD_ID__"/.test(s)) { console.error("FAIL " + f + " has a hand-written version"); process.exit(1); } }
  if (!/\["sw\.js", "sos\/sw\.js", "phone\/sw\.js"\]/.test(readFileSync(new URL("../scripts/build.mjs", import.meta.url), "utf8"))) { console.error("FAIL the build does not stamp all three workers"); process.exit(1); }
  console.log("ok  all three offline workers are versioned by the build");
}

// Patent wording: "patent pending" only. "Patented" would claim a grant that does not exist.
{
  const { readFileSync, readdirSync, statSync } = await import("node:fs"); const root = new URL("../app/", import.meta.url).pathname; const bad = [];
  const walk = (d) => { for (const f of readdirSync(d)) { const p = d + f; if (statSync(p).isDirectory()) { if (!/vendor|ocr|vision/.test(f)) walk(p + "/"); } else if (/\.(html|js|json|md|css)$/.test(f) && /patented|international patent|worldwide patent/i.test(readFileSync(p, "utf8"))) bad.push(p.slice(root.length)); } };
  walk(root); if (bad.length) { console.error("FAIL patent wording in " + bad.join(", ")); process.exit(1); } console.log("ok  no page says patented");
}

// The three offline workers share one browser cache store: each may delete only its own old copies, never another's.
{
  const { readFileSync } = await import("node:fs"); const vm = await import("node:vm");
  const all = ["haq-old", "haq-t", "haq-sos-old", "haq-sos-t", "haq-phone-old", "haq-phone-t"];
  const own = { "sw.js": ["haq-old"], "sos/sw.js": ["haq-sos-old"], "phone/sw.js": ["haq-phone-old"] };
  for (const [f, want] of Object.entries(own)) {
    const deleted = [], h = {};
    vm.runInNewContext(readFileSync(new URL("../app/" + f, import.meta.url), "utf8").replace("__BUILD_ID__", "t").replace(/const CACHE = "haq-[0-9a-f]+"/, 'const CACHE = "haq-t"'),
      { self: { addEventListener: (n, fn) => (h[n] = fn), clients: { claim() {} }, location: { href: "https://x/" } }, location: { origin: "https://x" }, caches: { keys: async () => all, delete: async (k) => deleted.push(k) }, URL, Response, console });
    await new Promise((res) => h.activate({ waitUntil: (p) => p.then(res, res) }));
    assert.deepEqual(deleted, want, `${f}: deletes ${deleted.join(", ")} but may delete only ${want.join(", ")}`);
  }
  console.log("ok  each offline worker deletes only its own old copies");
}

// Each worker reads only its own copy, and Know your data never keeps a redirected page (#259): an old copy mixed old
// styles and icons into a new release, and browsers refuse a saved page that went through a redirect.
{
  const { readFileSync } = await import("node:fs"); const read = (f) => readFileSync(new URL("../app/" + f, import.meta.url), "utf8");
  for (const [f, name] of [["sw.js", "CACHE"], ["sos/sw.js", "VERSION"], ["phone/sw.js", "VERSION"]])
    for (const [line] of read(f).matchAll(/caches\.match\(.*$/gm)) assert.equal((line.match(/caches\.match\(/g) || []).length, (line.match(new RegExp(`cacheName: ${name}\\b`, "g")) || []).length, `${f}: a lookup reads every saved copy: ${line.slice(0, 90)}`);
  assert.match(read("phone/sw.js"), /c\.put\("\.\/phone\.html", page\.clone\(\)\)/, "phone/sw.js: the saved page must be stored without the redirect");
  assert.match(read("common.js"), /"\.\/phone\/sw\.js"/, "common.js: Know your data must be saved, and an old copy replaced, on any visit");
  console.log("ok  each offline worker reads only its own copy, and Know your data opens from it");
}
