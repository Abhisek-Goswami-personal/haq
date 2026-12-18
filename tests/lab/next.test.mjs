// The new-look prototype (app/next/): assets exist, no inline styles (the CSP forbids them), only brand colours,
// every feature's tour and questions are there.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { FAQ } from "../../app/next/faq-data.js";

const dir = new URL("../../app/next/", import.meta.url).pathname;
const read = (f) => readFileSync(dir + (f === "index.html" ? "../index.html" : f), "utf8"); // the new look is the home page now

test("the page has no inline style attributes or inline scripts", () => {
  const h = read("index.html");
  assert.ok(!/\sstyle="/.test(h));
  assert.ok(!/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/.test(h)); // the search-engine data block is not code and never runs
});

test("the stylesheet uses only Haq's colours", () => {
  const ok = new Set("e3165b ff3d7f c7144e ff4d8d ff6b9c f5f5f7 fff ffffff 1d1d1f 6e6e73 e3e3e8 1c1c1e 2c2c2e f2f2f7 aeaeb2 3a3a3c c4161c ff4a55 ff6961 4cd97b 1f7a36 ffeef0 111 d9d9de b9b9c0 4a4a50 2e2e33 000 efeef0".split(" "));
  const bad = [...read("next.css").matchAll(/#([0-9a-f]{3,6})\b/gi)].map((m) => m[1].toLowerCase()).filter((c) => !ok.has(c));
  assert.deepEqual(bad, []);
});

test("search and tips are the app's own, and every search style is kept", () => {
  assert.ok(existsSync(dir + "shared.css"));
  assert.match(read("next.js"), /import "..\/tips.js"/);
  assert.match(read("next.js"), /..\/search.js/);
  assert.match(read("shared.css"), /srch/);
  assert.match(read("index.html"), /data-search/);
});

test("there is no Open button on a feature page", () => {
  assert.ok(!/class="f-act"/.test(read("next.js")) && !/sub-open/.test(read("next.js")));
});

test("every tour has its screenshots, for phone and laptop", () => {
  for (const shot of ["home", "report", "scam", "schemes", "laws", "clock", "community", "sos"]) for (const k of ["phone", "web"]) {
    const j = JSON.parse(read(`tours/${shot}-${k}.json`));
    assert.ok(j.steps.length > 0, shot);
    for (const s of j.steps) assert.ok(existsSync(dir + "tours/" + s.img), s.img);
  }
});

test("each feature has questions, and no answer carries markup", () => {
  for (const k of ["report", "scam", "compliance", "breach", "sos", "general"]) assert.ok(FAQ[k].length >= 2, k);
  for (const [, list] of Object.entries(FAQ)) for (const [q, a] of list) assert.ok(q && a && !/[<>]/.test(q + a));
});

test("the footer keeps every link the old home page had", () => {
  const foot = (h) => [...h.slice(h.indexOf("<footer")).matchAll(/href="(https?:[^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(foot(read("index.html")), ["https://abhisek-goswami.com", "https://abhisek-goswami.com/haq/brand/", "https://abhisek-goswami.com/haq/kb/", "https://abhisek-goswami.com/haq/kb/", "https://abhisek-goswami.com/haq/kb/#help", "https://abhisek-goswami.com/haq/roadmap/#request", "https://abhisek-goswami.com/legal/", "https://feedback.abhisek-goswami.com/?product=app&amp;page=home", "https://github.com/Abhisek-Goswami-personal/haq/discussions", "https://github.com/Abhisek-Goswami-personal/haq/issues/new/choose"]);
});

test("inside the new look a tool keeps its own controls: only the page's bars, title, footer and danger strip are hidden", () => {
  const css = read("embed.css");
  for (const keep of ["tab-faq", "page-title+.sub", "#next", "#back", "#go"]) assert.ok(!css.includes(keep), keep + " must stay visible");
  assert.ok(!/\.wizard-nav[^{]*\{[^}]*display:none/.test(css) && !/\.stepper[^{]*\{[^}]*display:none/.test(css), "Next and the steps are never hidden");
  assert.ok(!/^[^@]*\.tab-feats[^{]*\{display:none/m.test(css.split("@media")[0]), "the feature chips are only folded away on phones");
  assert.match(css, /\.appnav:not\(\.tabsnav\)/, "Know your data keeps its tabs");
  assert.ok(!/ResizeObserver/.test(read("next.js")), "the tool scrolls itself, so sticky bars and pop-ups work");
});

test("the dock shows the features, and every feature opens its tool first", () => {
  const html = read("index.html");
  for (const f of ["report", "scam", "schemes", "compliance"]) assert.match(html, new RegExp(`href="#/f/${f}" data-dk="${f}"`));
  assert.match(read("next.js"), /function feature\(id, mode = "use"/);
});

test("a law about children never matches unless the person chose a child, for every kind of event and person", async () => {
  const { lawsFor } = await import("../../app/report-engine.js");
  const pack = JSON.parse(readFileSync(new URL("../../packs/report/india.json", import.meta.url), "utf8"));
  const childLaws = pack.laws.filter((l) => /POCSO|child/i.test(l.ref + " " + l.title));
  assert.ok(childLaws.length >= 2);
  const answers = Object.fromEntries(pack.questions.map((q) => [q.id, true]));
  for (const place of pack.places.map((p) => p.id)) for (const type of pack.types.map((t) => t.id)) for (const who of pack.victims.map((v) => v.id).filter((v) => v !== "child")) {
    const got = lawsFor(pack, { place, types: [type], victims: [who], answers }).filter((l) => childLaws.includes(l));
    assert.deepEqual(got.map((l) => l.ref), [], `${type} + ${who} must not show child laws`);
  }
});

test("the tool stays loaded when the person opens How it works or Questions, and search opens inside the new look", () => {
  const js = read("next.js");
  assert.match(js, /box\.hidden = mode !== "use"/, "the tool is hidden, not removed");
  assert.match(read("index.html"), /id="toolbox"/);
  assert.ok(!/location\.assign\("\.\.\/" \+ h\);\n/.test(js.split("const [file, frag]")[0].slice(-200)), "search no longer jumps to the old page first");
});

test("search matches whole word starts, so 'man' does not match 'woman'", () => {
  const s = readFileSync(new URL("../../app/search.js", import.meta.url), "utf8");
  assert.match(s, /e\.hay\.startsWith\(w\) \|\| e\.hay\.includes\(` \$\{w\}`\)/);
  assert.match(s, /e\.g === "laws" \? 0 : misses/, "a law is listed only when every typed word fits");
  assert.ok(!s.includes('"Laws that may apply"],'), "the law list in search is not labelled as applying to the person");
});
