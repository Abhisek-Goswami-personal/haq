// The emergency bar (emerg-bar.js) on every page opened on its own: SOS, Cyber fraud, Data breach, and no phone number.
// The Intelligent SOS screen stays without it.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const read = (p) => readFileSync(new URL(`../app/${p}`, import.meta.url), "utf8");
for (const [page, pre] of [["benefits.html", ""], ["community.html", ""], ["compliance.html", ""], ["report.html", ""], ["scam.html", ""], ["privacy.html", ""], ["phone/phone.html", "../"], ["404.html", "/"]]) {
  const html = read(page), bar = html.match(/<nav class="emergency em-bar"[^>]*>(.*?)<\/nav>/s);
  assert.ok(bar, `${page} has the emergency bar`);
  assert.match(bar[1], new RegExp(`class="em-sos" href="${pre}sos/sos.html">SOS<`), `${page}: SOS opens Intelligent SOS`);
  assert.match(bar[1], />Cyber fraud</, `${page}: Cyber fraud`);
  assert.match(bar[1], />Data breach</, `${page}: Data breach`);
  assert.doesNotMatch(bar[1], /tel:|\b(112|1930|181|1098)\b/, `${page}: no phone number in the bar`);
  assert.ok(html.includes(`<script type="module" src="${pre}emerg-bar.js">`), `${page} loads the bar module`);
}
assert.doesNotMatch(read("sos/sos.html"), /em-bar/, "Intelligent SOS has no bar");
assert.doesNotMatch(read("emerg-bar.js").match(/const label = "([^"]*)"/)[1], /\d/, "the India label shows no number");
console.log("emergency bar: ok");
