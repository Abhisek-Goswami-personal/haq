// Guards the translation dictionaries. A dictionary that was emptied or cut
// short by a bad edit would quietly show English to everyone in that language,
// so this fails instead: every language must be present, non-empty, and carry
// the same labels as Hindi, and every data-i18n label in the pages must exist.
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import ES from "../app/i18n-es.js";
import FR from "../app/i18n-fr.js";
import DE from "../app/i18n-de.js";
import MR from "../app/i18n-mr.js";
import TA from "../app/i18n-ta.js";
import TE from "../app/i18n-te.js";
import ML from "../app/i18n-ml.js";
import KN from "../app/i18n-kn.js";
import UR from "../app/i18n-ur.js";
import { TEXT, STRINGS } from "../app/i18n-text.js";

const app = fileURLToPath(new URL("../app/", import.meta.url));

const labels = { hi: STRINGS.hi, bn: STRINGS.bn, es: ES.strings, fr: FR.strings, de: DE.strings, mr: MR.strings, ta: TA.strings, te: TE.strings, ml: ML.strings, kn: KN.strings, ur: UR.strings };
const text = { hi: TEXT.hi, bn: TEXT.bn, es: ES.text, fr: FR.text, de: DE.text, mr: MR.text, ta: TA.text, te: TE.text, ml: ML.text, kn: KN.text, ur: UR.text };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k);
let failures = 0;
const check = (ok, msg) => { if (!ok) { failures++; console.error("FAIL", msg); } };

const ref = Object.keys(labels.hi);
check(ref.length > 200, `hi labels: only ${ref.length}`);
for (const [lang, d] of Object.entries(labels)) {
  check(d && Object.keys(d).length >= ref.length, `${lang} labels: ${d ? Object.keys(d).length : 0} of ${ref.length}`);
  for (const k of ref) check(String(d?.[k] ?? "").trim(), `${lang} label missing or empty: ${k}`);
}
// Hindi is the reference: every language needs its text too (some also carry the Scam page's).
const refText = Object.keys(text.hi);
for (const [lang, d] of Object.entries(text)) {
  const miss = refText.filter((k) => !own(d, k));
  check(refText.length > 500 && miss.length <= refText.length * 0.02, `${lang} text: ${miss.length} of ${refText.length} missing, e.g. ${miss[0]?.slice(0, 60)}`);
  for (const [k, v] of Object.entries(d || {})) check(String(v).trim(), `${lang} text empty: ${k.slice(0, 60)}`);
}
for (const f of readdirSync(app).filter((f) => f.endsWith(".html"))) {
  for (const [, key] of readFileSync(app + f, "utf8").matchAll(/data-i18n="([^"]+)"/g)) {
    for (const lang of Object.keys(labels)) check(labels[lang][key], `${f}: ${lang} has no label "${key}"`);
  }
  // Fixed aria-label, title and placeholder text is read out by screen readers,
  // so it needs a translation too ("e.g. ..." samples are translated by pattern).
  for (const [, attr, en] of readFileSync(app + f, "utf8").matchAll(/\s(aria-label|title|placeholder)="([^"$]*[A-Za-z][^"$]*)"/g)) {
    if (/^e\.g\. /.test(en)) continue;
    for (const lang of Object.keys(text)) check(text[lang][en.trim()], `${f}: ${lang} has no text for ${attr} "${en}"`);
  }
}
// Messages the Compliance page writes itself (sample loaded, errors) are shown in every language.
for (const [, en] of readFileSync(app + "compliance.js", "utf8").matchAll(/(?:showError\(|textContent = )"([^"]+)"/g)) {
  for (const lang of Object.keys(text)) check(text[lang][en], `compliance.js: ${lang} has no text for "${en}"`);
}
// Sample-case placeholders (<your name>, <your phone number>) are shown in the
// person's language: the notes about them must not keep the English ones, and
// report.js must have a translation of every placeholder the samples use.
for (const [lang, d] of Object.entries(text)) {
  for (const [k, v] of Object.entries(d || {})) {
    if (/<your (name|phone number)>/.test(k)) check(!/<your |<name in the app>|<vehicle number>/.test(v), `${lang}: English placeholder left in "${k.slice(0, 50)}"`);
  }
}
{
  const rjs = readFileSync(app + "report.js", "utf8");
  const used = new Set(readFileSync(app + "report-engine.js", "utf8").match(/<(?:your [a-z ]+|name in the app|vehicle number)>(?: \([a-z ]+\))?/g));
  // Plain text search (no RegExp built from text): the placeholder's entry, then this language inside it.
  for (const ph of used) for (const lang of Object.keys(text)) {
    const at = rjs.indexOf(`"${ph}": {`);
    const entry = at < 0 ? "" : rjs.slice(at, rjs.indexOf("}", at));
    check(entry.includes(` ${lang}: "<`), `report.js: no ${lang} placeholder for ${ph}`);
  }
}
// A browser set to any built-in language gets the in-page offer in that language, not the English "other" box.
const { offerFor } = await import("../app/i18n.js");
for (const lang of Object.keys(labels)) check(offerFor([`${lang}-IN`]) === lang, `offerFor: ${lang} browsers get "${offerFor([lang])}"`);
// "Clear data" removes the language choice, so its message must be translated before that (it showed English to everyone).
{ const src = readFileSync(`${app}next/next.js`, "utf8"); const m = src.indexOf('mt("Cleared. Reloading…")'), c = src.indexOf("localStorage).filter(mine)"); check(m > 0 && m < c, "next.js: the Clear data message is translated before the language choice is cleared"); }
assert.equal(failures, 0, `${failures} translation problem(s)`);
console.log(`i18n ok: ${ref.length} labels and ${refText.length} texts in ${Object.keys(text).length} languages`);
