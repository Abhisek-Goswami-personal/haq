// Guards offline use: every file a page fetches on a tap is cached on install,
// and a file that is not cached fails instead of quietly turning into the Home page.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const sw = readFileSync(new URL("../app/sw.js", import.meta.url), "utf8");
const shell = sw.slice(sw.indexOf("const SHELL = ["), sw.indexOf("];", sw.indexOf("const SHELL = [")));
for (const f of ["compliance.js", "report.js", "benefits.js", "home.js"]) {
  const src = readFileSync(new URL(`../app/${f}`, import.meta.url), "utf8");
  for (const [, url] of src.matchAll(/fetch\("\.\.\/(examples\/[^"]+)"\)/g)) {
    assert.ok(shell.includes(`"./${url}"`), `sw.js: ${url} (fetched by ${f}) is not cached for offline use`);
  }
}
assert.match(sw, /mode === "navigate"/, "sw.js: only page loads may fall back to Home when offline");
console.log("service worker ok");
