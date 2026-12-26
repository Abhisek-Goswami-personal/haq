// Scam page: the engine builds routes, first steps and the report, and every
// piece of English on the page and in the pack has text in all five languages.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { countryFor, routesFor, firstSteps, reportFields, reportText, fromLink, whenText, lawsFor, typesFromText, isFuture, nowIn, phoneText } from "../app/scam-engine.js";
import { SCAM_TEXT } from "../app/scam-i18n.js";
// Hindi to German live in scam-i18n.js; the other languages keep theirs in their own file.
for (const l of ["mr", "ta", "te", "ml", "kn", "ur"]) SCAM_TEXT[l] = (await import(`../app/i18n-${l}.js`)).default.text;

const pack = JSON.parse(readFileSync(new URL("../packs/scam/world.json", import.meta.url), "utf8"));
const LANGS = ["hi", "bn", "es", "fr", "de", "mr", "ta", "te", "ml", "kn", "ur"];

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
assert.ok(ids({ type: "job" }).includes("job"), "job scams get their own first step");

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

// Laws: every country has at least one, the ones that fit come first, ticked ones go in the report
for (const c of pack.countries) assert.ok((c.laws || []).length, `${c.code} has laws`);
const phish = lawsFor(pack, { country: "IN", type: "phishing", contact: ["sms"], shared: ["otp"] });
assert.ok(phish.suggested.some((l) => l.ref.includes("66C")), "OTP shared: IT Act 66C suggested");
assert.ok(phish.suggested.some((l) => l.ref.includes("section 318")), "fraud always suggested");
assert.ok(phish.others.some((l) => l.ref.includes("308")), "extortion is not suggested for a phishing text");
const usLaws = lawsFor(pack, { country: "US", type: "extortion" });
assert.ok(usLaws.suggested.some((l) => l.ref.includes("875")) && usLaws.note, "US extortion law and the state-law note");
assert.ok(!lawsFor(pack, { country: "DE", type: "phishing" }).suggested.some((l) => /India|BNS/.test(l.ref)), "no Indian law for another country");
// "Other": what the person wrote points to laws
assert.deepEqual(typesFromText(pack, "They said they were police and I was under digital arrest"), ["impersonation-gov"]);
assert.ok(typesFromText(pack, "उसने मुझे ब्लैकमेल किया").includes("extortion"), "Hindi words work");
// The newer languages: one typed sentence each (words to be checked by native speakers).
for (const [text, type] of [["त्यांनी मला ब्लॅकमेल केले", "extortion"], ["எனக்கு ஓடிபி கேட்டு ஒரு லிங்க் வந்தது", "phishing"], ["నాకు ఉద్యోగం పేరుతో టాస్క్ ఇచ్చారు", "job"], ["ನನಗೆ ಕಸ್ಟಮರ್ ಕೇರ್ ಎಂದು ಕರೆ ಬಂತು", "impersonation-company"], ["എനിക്ക് ലോട്ടറി സമ്മാനം എന്ന് സന്ദേശം വന്നു", "prize"], ["انہوں نے مجھے سرمایہ کاری کا کہا", "investment"]]) {
  assert.ok(typesFromText(pack, text).includes(type), `${type} found in: ${text}`);
}
const other = lawsFor(pack, { country: "GB", type: "other", story: "He threatened to leak my photos unless I paid" });
assert.ok(other.inferred.includes("extortion") && other.suggested.some((l) => l.ref.includes("blackmail")), "other: blackmail suggested from the story");
assert.equal(lawsFor(pack, { country: "other" }).suggested.length, 0, "another country: no laws listed");
const ticked = reportFields(pack, { country: "IN", laws: ["in-1", "in-6"] });
assert.match(ticked.find((f) => f.label === "Laws that may apply").value, /318[\s\S]*66C/);
// Dates can't be in the future, in the chosen time zone
const at = new Date("2026-12-10T08:00:00Z"); // 13:30 in India
assert.equal(nowIn("Asia/Kolkata", at), "2026-12-10T13:30");
assert.ok(isFuture("2026-12-10T13:31", "Asia/Kolkata", at) && !isFuture("2026-12-10T13:30", "Asia/Kolkata", at), "future check uses the zone");
assert.ok(!isFuture("2026-12-10T07:30", "Europe/London", at) && isFuture("2026-12-10T08:30", "Europe/London", at));
assert.equal(whenText("2026-12-08T19:40", "Asia/Kolkata"), "2026-12-08 19:40 (Asia/Kolkata, UTC+05:30)");
// The scammer's number gets the country code unless it has one
assert.equal(phoneText("09876 543210", "+91"), "+91 9876 543210");
assert.equal(phoneText("+44 7700 900000", "+91"), "+44 7700 900000");
assert.equal(reportFields(pack, { country: "IN", lost: "yes", currency: "INR" }).find((f) => f.label === "Money lost").value, "Yes", "no amount: just Yes, not the currency alone");
// The Other box: what's typed there always counts, in any language, even with a type chosen
const box = lawsFor(pack, { country: "IN", type: "shopping", contact: ["other"], other_text: "उसने फ़ोटो लीक करने की धमकी दी" });
assert.ok(box.inferred.includes("extortion") && box.suggested.some((l) => l.ref.includes("308")), "box text adds extortion laws");
assert.ok(!typesFromText(pack, "किसी ने पैसे माँगे").includes("family"), "माँगे (asked) is not माँ (mother)");
assert.equal(reportFields(pack, { country: "IN", other_text: "A fake courier" }).find((f) => f.label === "In my own words").value, "A fake courier");
// Samples: every sample names its own country
for (const x of pack.examples) assert.ok(pack.countries.some((c) => c.code === x.answers.country), `${x.id} has a country`);

// Every English string has text in every language
const need = new Set([pack.note, pack.general.name, ...Object.values(pack.notes), ...Object.values(pack.law_kinds), ...pack.examples.map((x) => x.label)]);
for (const k of ["types", "contacts", "payments", "shared", "evidence"]) for (const it of pack[k]) for (const f of ["name", "hint", "how"]) if (it[f]) need.add(it[f]);
for (const r of [...pack.general.routes, ...pack.countries.flatMap((c) => c.routes)]) if (/^Your /.test(r.label)) need.add(r.label);
const page = readFileSync(new URL("../app/scam.html", import.meta.url), "utf8");
const main = page.slice(page.indexOf("<body>"), page.indexOf("<footer"));
assert.ok(!/<script/i.test(main), "the page body has no scripts before the footer");
for (const [, txt] of main.replace(/<[^>]*data-i18n="[^"]+"[^>]*>[^<]*</g, "<").matchAll(/>([^<>]*[A-Za-z][^<>]*)</g)) {
  const s = txt.trim();
  if (s && !/^(Haq|econsumer\.gov|English|Español|Français|Deutsch)$/.test(s)) need.add(s); // language names stay in their own language
}
const js = readFileSync(new URL("../app/scam.js", import.meta.url), "utf8") + readFileSync(new URL("../app/scam-engine.js", import.meta.url), "utf8");
for (const [, s] of js.matchAll(/tr\("([^"]+)"\)/g)) need.add(s);
for (const [, s] of js.matchAll(/text: "([^"]+)"/g)) need.add(s);
for (const [, s] of js.matchAll(/(?<![.\w])add\("([^"]+)"/g)) need.add(s);
let missing = 0;
for (const s of need) for (const l of LANGS) if (!String(SCAM_TEXT[l]?.[s] || "").trim()) { missing++; console.error(`FAIL ${l} has no text for "${s.slice(0, 70)}"`); }
assert.equal(missing, 0, `${missing} missing translations`);
console.log(`scam: ${pack.countries.length} countries, ${need.size} strings in ${LANGS.length + 1} languages, all ok`);

// "Digital arrest": the fake-official type starts with one plain line, translated everywhere.
{
  const steps = firstSteps(pack, { type: "impersonation-gov", lost: "no", shared: [] });
  assert.ok(steps.some((s) => s.id === "official" && /do not arrest anyone over a video call/.test(s.text)), "official step present");
  assert.ok(!firstSteps(pack, { type: "phishing", lost: "no", shared: [] }).some((s) => s.id === "official"), "only for the fake-official type");
}

// RBI's list of lending apps: only for a loan scam in India, and never as a place to report (no "copy my report").
{
  const rbi = (code, a) => routesFor(pack, code, a).some((r) => r.note === "loan_app_list");
  assert.ok(rbi("IN", { type: "loan" })); assert.ok(!rbi("IN", { type: "phishing" })); assert.ok(!rbi("IN")); assert.ok(!rbi("GB", { type: "loan" }));
}

// India's Money Restoration Portal: only for someone who lost money, after 1930 and the complaint, never as a place to report.
{
  const lost = routesFor(pack, "IN", { lost: "yes" }).map((r) => r.url || r.tel), portal = "https://mrm-ncrp.mha.gov.in/";
  assert.equal(lost[0], "1930");
  assert.ok(lost.indexOf(portal) > lost.indexOf("https://cybercrime.gov.in/"));
  assert.ok(!routesFor(pack, "IN", { lost: "no" }).some((r) => r.url === portal));
  assert.ok(!routesFor(pack, "IN").some((r) => r.url === portal));
}
