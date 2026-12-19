import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluate, URGENT, ROUTES } from "../../app/phone/lib/rules.js";
import { COMPANIES, LAWS, buildLetter, observedLines, mailtoUrl, makePdf, MAILTO_MAX } from "../../app/phone/lib/proof.js";
import { CHECKS, COMBOS } from "../../app/phone/lib/risk.js";
import { parseText } from "../../app/phone/lib/report.js";
import { sampleReport } from "./fixtures.mjs";

const BANNED = /\billegal\b|\bscam(mer)?s?\b|\bfraud(ulent)?\b|violat|break(s|ing)? the law|crimin|guilty|\bsafe\b(?! )|\bverified\b/i;
const strings = (o, out = []) => { if (typeof o === "string") out.push(o); else if (Array.isArray(o)) o.forEach((x) => strings(x, out)); else if (o && typeof o === "object") Object.values(o).forEach((x) => strings(x, out)); return out; };

test("worst case loan app: differs, red flags, never a verdict word", () => {
  const r = evaluate({ source: "link", lender: "no", directory: "notfound", asked: { contacts: true, media: true, call_log: true, location_always: true }, kfs: "no", grievance: "no", pressure: true });
  assert.ok(r.flags.length >= 6); assert.equal(r.urgent, true);
  assert.equal(r.cards.find((c) => c.id === "IN-RBI-DL-12-data").status, "differs");
  for (const s of strings([r.cards, r.flags, r.verdict, r.routes, URGENT])) assert.doesNotMatch(s, BANNED, s);
});
test("clean answers: matches, and the verdict still says it is not a safety check", () => {
  const r = evaluate({ source: "store", lender: "yes", directory: "listed", asked: { contacts: false, media: false, call_log: false, location_always: false }, kfs: "yes", grievance: "yes" });
  assert.equal(r.flags.length, 0); assert.match(r.verdict, /not a safety check/i);
  assert.ok(r.cards.every((c) => c.status === "matches" || c.status === "cannot tell"));
});
test("nothing answered: every card says 'cannot tell'", () => {
  const r = evaluate({}); assert.ok(r.cards.every((c) => c.status === "cannot tell")); assert.equal(r.flags.length, 0);
});
test("a directory listing is only 'listed', and not-found is never a verdict", () => {
  const r = evaluate({ directory: "notfound" }); const c = r.cards.find((x) => x.id === "IN-RBI-DL-17-directory"); assert.equal(c.status, "cannot tell"); assert.match(c.you_may, /may lag/);
});
test("every rule card has a dated source link", () => { for (const c of evaluate({ source: "store" }).cards) { assert.match(c.source, /^https:\/\//); assert.match(c.asOf, /^\d{4}-\d\d-\d\d$/); } });
test("risk wording elsewhere obeys the same guard", () => {
  for (const s of strings([CHECKS.map((c) => [c.why, c.fix]), COMBOS.map((c) => c.text)])) assert.doesNotMatch(s, BANNED, s);
});

test("letter: has contact, date, law, questions; asks, never accuses", () => {
  const t = buildLetter({ company: COMPANIES[0].name, contact: COMPANIES[0].contact, lawId: "gdpr", name: "A Person", account: "a@b.example", date: new Date("2026-12-12T00:00:00Z") });
  assert.match(t, /privacy@zomato\.com/); assert.match(t, /2026-12-12/); assert.match(t, /GDPR/); assert.match(t, /not a complaint/); assert.match(t, /A Person/);
  assert.doesNotMatch(t, BANNED);
});
test("India: advance request before 13 May 2027, none after", () => {
  assert.match(buildLetter({ company: "X", lawId: "dpdp", date: new Date("2026-12-12") }), /advance request/);
  assert.doesNotMatch(buildLetter({ company: "X", lawId: "dpdp", date: new Date("2027-06-01") }), /advance request/);
  assert.doesNotMatch(buildLetter({ company: "X", lawId: "gdpr", date: new Date("2026-12-12") }), /advance request/);
});
test("letter promises no reply deadline and cites no section numbers we have not checked", () => {
  for (const id of Object.keys(LAWS)) { const t = buildLetter({ company: "X", lawId: id }); assert.doesNotMatch(t, /\b(\d+|ninety|thirty) (calendar )?days\b|within a month|\bs\.\s?\d+|section \d+/i, id); }
});
test("phone facts are counts only by default; app names only when asked", () => {
  const r = parseText(sampleReport(Date.parse("2026-12-12T12:00:00Z")), { tzOffsetMin: 0 });
  const plain = observedLines(r).join("\n"); assert.match(plain, /across \d+ apps/); assert.doesNotMatch(plain, /com\.sample|doubleclick|203\.0\.113/);
  assert.match(observedLines(r, { includeApps: true }).join("\n"), /com\.sample/);
});
test("never includes passwords, ids, location in the template", () => { assert.doesNotMatch(buildLetter({ company: "X" }), /password|passport|aadhaar|otp|latitude|\d{2}\.\d{4}/i); });
test("mailto stays short and says when it was cut", () => {
  const long = "line of text\n".repeat(400); const m = mailtoUrl("a@b.example", "Hi", long);
  assert.equal(m.truncated, true); assert.ok(decodeURIComponent(m.url.split("body=")[1]).length < 1800); assert.ok(encodeURIComponent(decodeURIComponent(m.url.split("body=")[1])).length < MAILTO_MAX + 200);
  assert.equal(mailtoUrl("a@b.example", "Hi", "short").truncated, false);
});
test("simple PDF is structurally valid: header, correct xref offsets, trailer", () => {
  const pdf = makePdf("Hello (world) \\ back\n" + "word ".repeat(2000) + "\n₹ rupee", { title: "T" });
  assert.match(pdf, /^%PDF-1\.4\n/); assert.match(pdf, /%%EOF\n$/);
  const xr = Number(/startxref\n(\d+)/.exec(pdf)[1]); assert.equal(pdf.slice(xr, xr + 4), "xref");
  const lines = pdf.slice(xr).split("\n"); const n = Number(lines[1].split(" ")[1]);
  for (let i = 1; i < n; i++) { const off = Number(lines[2 + i].slice(0, 10)); assert.ok(pdf.slice(off).startsWith(`${i} 0 obj`), `obj ${i}`); }
  assert.ok((pdf.match(/\/Type \/Page /g) || []).length >= 2); assert.ok(![...pdf].some((c) => c.charCodeAt(0) > 255)); assert.match(pdf, /\?/);
});
test("routes list the lender's grievance officer first", () => { assert.match(ROUTES[0].name, /grievance officer/i); });
