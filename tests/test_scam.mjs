// Scam page: the engine builds routes, first steps and the report, and every
// piece of English on the page and in the pack has text in all five languages.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { countryFor, routesFor, firstSteps, reportFields, reportText, fromLink, whenText } from "../app/scam-engine.js";
import { SCAM_TEXT } from "../app/scam-i18n.js";

const pack = JSON.parse(readFileSync(new URL("../packs/scam/world.json", import.meta.url), "utf8"));
const LANGS = ["hi", "bn", "es", "fr", "de"];

// Countries and routes
assert.equal(countryFor(pack, "in").name, "India");
assert.ok(countryFor(pack, "XX").general, "unknown country gets the general route");
assert.ok(countryFor(pack, "other").routes.some((r) => r.url === "https://www.econsumer.gov/"));
const lostIn = routesFor(pack, "IN", { lost: "yes" });
assert.equal(lostIn[0].tel, "1930", "money lost in India: 1930 first");
assert.ok(lostIn.every((r) => r.noteText), "every route has its note");
for (const c of pack.countries) {
  assert.ok(c.routes.length, `${c.code} has routes`);
  for (const r of c.routes) if (r.url) assert.match(r.url, /^https:\/\//, `${c.code} ${r.label}`);
}
assert.equal(pack.countries.length, 28, "28 countries, as the page and docs say");

// First steps
const ids = (a) => firstSteps(pack, a).map((s) => s.id);
assert.deepEqual(ids({}), ["stop", "recovery"]);
assert.deepEqual(ids({ lost: "yes", shared: ["otp", "remote"] }).slice(0, 3), ["bank", "secure", "remote"]);
assert.ok(ids({ type: "extortion" }).includes("extortion"));

// Report
const ex = pack.examples.find((x) => x.id === "kyc-sms-india").answers;
const fields = reportFields(pack, { ...ex, countryLabel: "India" });
const get = (l) => fields.find((f) => f.label === l)?.value;
assert.equal(get("Country"), "India");
assert.equal(get("When it happened"), "2026-12-08 19:40");
assert.equal(get("Money lost"), "24,500 INR");
assert.equal(get("How I paid"), "Instant payment (UPI, Pix, PayNow or similar)");
assert.ok(reportText(pack, ex).startsWith("Scam report\n"));
assert.equal(reportFields(pack, { country: "GB", lost: "asked" }).find((f) => f.label === "Money lost").value, "No. They asked me to pay, but I did not.");
assert.equal(whenText("not a date"), "not a date");
assert.deepEqual(reportFields(pack, {}), [], "nothing typed, nothing shown");
const hi = reportFields(pack, ex, (s) => SCAM_TEXT.hi[s] || s);
assert.ok(hi.some((f) => f.label === "ठगी का प्रकार"), "labels follow the language");

// Links: only known values
assert.deepEqual(fromLink(pack, new URLSearchParams("country=gb&type=phishing")), { country: "GB", type: "phishing" });
assert.deepEqual(fromLink(pack, new URLSearchParams("country=<img>&type=nope")), {});
assert.deepEqual(fromLink(pack, new URLSearchParams("country=other")), { country: "other" });

// Every English string has text in every language
const need = new Set([pack.note, pack.general.name, ...Object.values(pack.notes), ...pack.examples.map((x) => x.label)]);
for (const k of ["types", "contacts", "payments", "shared", "evidence"]) for (const it of pack[k]) for (const f of ["name", "hint", "how"]) if (it[f]) need.add(it[f]);
for (const r of [...pack.general.routes, ...pack.countries.flatMap((c) => c.routes)]) if (/^Your /.test(r.label)) need.add(r.label);
const page = readFileSync(new URL("../app/scam.html", import.meta.url), "utf8");
const main = page.slice(page.indexOf("<body>"), page.indexOf("<footer"));
assert.ok(!/<script/i.test(main), "the page body has no scripts before the footer");
for (const [, txt] of main.replace(/<[^>]*data-i18n="[^"]+"[^>]*>[^<]*</g, "<").matchAll(/>([^<>]*[A-Za-z][^<>]*)</g)) {
  const s = txt.trim();
  if (s && !/^(Haq|econsumer\.gov)$/.test(s)) need.add(s);
}
const js = readFileSync(new URL("../app/scam.js", import.meta.url), "utf8") + readFileSync(new URL("../app/scam-engine.js", import.meta.url), "utf8");
for (const [, s] of js.matchAll(/tr\("([^"]+)"\)/g)) need.add(s);
for (const [, s] of js.matchAll(/text: "([^"]+)"/g)) need.add(s);
for (const [, s] of js.matchAll(/(?<![.\w])add\("([^"]+)"/g)) need.add(s);
let missing = 0;
for (const s of need) for (const l of LANGS) if (!String(SCAM_TEXT[l]?.[s] || "").trim()) { missing++; console.error(`FAIL ${l} has no text for "${s.slice(0, 70)}"`); }
assert.equal(missing, 0, `${missing} missing translations`);
console.log(`scam: ${pack.countries.length} countries, ${need.size} strings in ${LANGS.length + 1} languages, all ok`);
