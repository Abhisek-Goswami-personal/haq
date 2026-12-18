import { test } from "node:test";
import assert from "node:assert/strict";
import { lawFor, cardsForReport, route, DPDP_RIGHTS_START, LAW_IDS, LAW_NAMES, LAW_TEXT, LAW_TEXT_MISSING } from "../../app/phone/lib/lawmap.js";
import { sampleReport } from "./fixtures.mjs";
import { parseText } from "../../app/phone/lib/report.js";
import { readFile } from "node:fs/promises";
test("every kind and law gives provisions, a question and steps", () => {
  for (const kind of ["access", "night", "tracker", "shared", "exposure", "background"]) for (const law of LAW_IDS) {
    const c = lawFor(kind, "location", law); assert.ok(c.provisions.length >= 2 && c.question && c.route.length >= 2, kind + law); }
});
test("India: grievance first, then the Board; early date says advance request", () => {
  const r = route("dpdp", new Date("2026-12-12")).join(" "); assert.match(r, /grievance process first/); assert.match(r, /Data Protection Board/); assert.match(r, /13 May 2027/);
  assert.doesNotMatch(route("dpdp", new Date("2027-06-01")).join(" "), /advance request/); assert.equal(DPDP_RIGHTS_START, "2027-05-13");
});
test("EU: complain to the authority, Article 77", () => { assert.match(route("gdpr").join(" "), /Article 77/); });
test("wording guard: never says illegal, scam, fraud, violates, verified", async () => {
  const s = await readFile(new URL("../../app/phone/lib/lawmap.js", import.meta.url), "utf8");
  assert.doesNotMatch(s.replace(/^\/\/.*$/gm, ""), /\billegal\b|\bscam\b|\bfraud\b|violat|\bverified\b/i);
});
test("report findings each get a law card with the app name", async () => {
  const rep = parseText(sampleReport()); const cards = cardsForReport(rep, "dpdp", { location: "Location" });
  assert.ok(cards.length > 0 && cards.every((c) => c.app && c.question && c.provisions.length));
  assert.ok(cards.some((c) => /midnight and 5am/.test(c.question)) || cards.some((c) => /tracker|ad or measurement/i.test(c.question)));
});

test("five laws are mapped, each with a name", () => { assert.deepEqual(LAW_IDS, ["dpdp", "gdpr", "uk", "lgpd", "ccpa"]); for (const id of LAW_IDS) assert.ok(LAW_NAMES[id]); });
test("UK: complain to the company (164A, 30 days to acknowledge), then the Commissioner", () => {
  const r = route("uk").join(" "); assert.match(r, /164A/); assert.match(r, /30 days/); assert.match(r, /Information Commissioner/);
  assert.ok(lawFor("access", "camera", "uk").provisions.some((p) => /Article 15/.test(p.ref)));
});
test("Brazil: 15 days from Article 19, ANPD from Article 18 paragraph 1", () => {
  assert.match(lawFor("access", "camera", "lgpd").deadline, /15 days/); assert.match(route("lgpd").join(" "), /Article 18 paragraph 1/);
});
test("California: 45 days plus one 45-day extension, complaint route marked as not read", () => {
  assert.match(lawFor("tracker", "", "ccpa").deadline, /45 days/); assert.match(route("ccpa").join(" "), /not yet read/);
  assert.ok(lawFor("tracker", "", "ccpa").provisions.some((p) => /1798\.120/.test(p.ref)));
});
test("a law with no read time limit says so instead of inventing one", () => {
  assert.match(lawFor("access", "x", "uk").deadline, /not read the exact time limit/); assert.equal(lawFor("access", "x", "dpdp").deadline, "");
});

test("statute links: https, official checked hosts, every law has one or is listed as missing", () => {
  const hosts = ["www.indiacode.nic.in", "eur-lex.europa.eu", "www.legislation.gov.uk", "www.planalto.gov.br"];
  for (const id of LAW_IDS) {
    if (LAW_TEXT_MISSING.includes(id)) { assert.equal(LAW_TEXT[id], undefined, id); continue; }
    const t = LAW_TEXT[id]; assert.ok(t && t.label && t.checked, id);
    const u = new URL(t.url); assert.equal(u.protocol, "https:"); assert.ok(hosts.includes(u.hostname), u.hostname);
  }
  for (const id of LAW_IDS) { const l = lawFor("access", "camera", id).links; assert.ok(Array.isArray(l)); assert.equal(l.length, LAW_TEXT[id] ? 1 : 0); }
});
