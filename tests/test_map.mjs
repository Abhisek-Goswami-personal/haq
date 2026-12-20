// Compliance map: the right laws and standards for an industry and region.
import { readFileSync } from "node:fs";
import { COUNTRIES, EU_STATES, checklistFor, clockFor, clockIcs, clockItems, homesFor, mapFor, mapMarkdown, noticePacksFor, notesFor, regionOf, regionsFor, whyFor } from "../app/map-engine.js";

const pack = JSON.parse(readFileSync(new URL("../packs/map/world.json", import.meta.url), "utf8"));
let failed = 0;
const test = (name, fn) => { try { fn(); console.log("ok  ", name); } catch (e) { failed++; console.log("FAIL", name, "\n     ", e.message); } };
const ids = (r) => [...r.laws, ...r.standards].map((x) => x.id);
const has = (list, id, what) => { if (!list.includes(id)) throw new Error(`${what}: ${id} missing from ${list.join(", ")}`); };
const not = (list, id, what) => { if (list.includes(id)) throw new Error(`${what}: ${id} should not be listed`); };

test("automotive in the EU: TISAX, ISO 27001, UN R155, NIS2, GDPR; no HIPAA", () => {
  const r = ids(mapFor(pack, ["automotive"], ["eu"]));
  for (const id of ["tisax", "iso-27001", "un-r155", "eu-nis2", "eu-gdpr", "iso-21434", "eu-ai-act", "eu-csa"]) has(r, id, "auto EU");
  not(r, "us-hipaa", "auto EU");
  not(r, "in-dpdp", "auto EU");
});
test("environment and sustainability: ISO 14001, GHG Protocol, CSRD in the EU, BRSR in India", () => {
  const r = ids(mapFor(pack, ["sustainability"], ["eu", "in"]));
  for (const id of ["iso-14001", "ghg-protocol", "eu-csrd", "in-brsr", "in-epa"]) has(r, id, "sustainability");
});
test("healthcare in the US: HIPAA and FDA; AI in the EU: AI Act and ISO 42001", () => {
  const h = ids(mapFor(pack, ["healthcare"], ["us"]));
  has(h, "us-hipaa", "health US"); has(h, "us-fda-cyber", "health US");
  const a = ids(mapFor(pack, ["ai"], ["eu"]));
  has(a, "eu-ai-act", "AI EU"); has(a, "iso-42001", "AI EU"); has(a, "eu-cra", "AI EU");
});
test("India for anyone: DPDP and CERT-In; banks get RBI, insurers IRDAI", () => {
  const r = mapFor(pack, ["finance"], ["in"]);
  const l = r.laws.map((x) => x.id);
  for (const id of ["in-dpdp", "in-certin", "in-rbi-it", "in-sebi-cscrf"]) has(l, id, "finance IN");
  has(ids(mapFor(pack, ["insurance"], ["in"])), "in-irdai", "insurance IN");
});
test("laws and standards are kept apart; nothing without a choice", () => {
  const r = mapFor(pack, ["tech"], ["uk"]);
  if (r.laws.some((x) => x.kind !== "law") || r.standards.some((x) => x.kind !== "standard")) throw new Error("mixed");
  if (ids(mapFor(pack, [], ["eu"])).length || ids(mapFor(pack, ["tech"], [])).length) throw new Error("matched without a choice");
});
test("other countries: standards that apply anywhere", () => {
  const r = mapFor(pack, ["tech"], ["other"]);
  has(r.standards.map((x) => x.id), "iso-27001", "other");
  if (r.laws.length) throw new Error("no laws expected for other countries in tech");
});
test("proposed rules are marked and listed after rules in force", () => {
  const l = mapFor(pack, ["automotive"], ["in"]).laws;
  const i = l.findIndex((x) => x.status === "proposed");
  if (i === -1 || l.slice(i).some((x) => x.status !== "proposed")) throw new Error(l.map((x) => x.id + ":" + x.status).join(", "));
});
test("checklist download: ticks, sources and the disclaimer", () => {
  const md = mapMarkdown(pack, { industries: ["automotive"], regions: ["eu"], ticks: ["0.0"] });
  if (!md.includes("- [x] Keep a list of your systems")) throw new Error("tick missing");
  if (!md.includes("- [ ] Keep a software bill")) throw new Error("open item missing");
  if (!md.includes("https://enx.com/en-US/TISAX/")) throw new Error("source missing");
  if (!/not legal advice/.test(md)) throw new Error("disclaimer missing");
  if (!md.includes("NIS2 24 and 72 hours") || md.includes("CERT-In 6 hours")) throw new Error("reporting clocks should be the EU ones");
});
test("every entry and checklist line is in every language", () => {
  const need = new Set([...pack.items.flatMap((x) => [x.name, x.what, x.applies, x.dates, x.evidence].filter(Boolean)),
    ...pack.industries.map((x) => x.label), ...pack.regions.map((x) => x.label), pack.other_note,
    ...pack.regions.map((x) => x.client_note), ...(pack.rules || []).map((x) => x.text),
    ...pack.checklist.flatMap((g) => [g.title, ...g.items]),
    ...pack.items.flatMap((x) => (x.deadlines || []).flatMap((d) => [d.to, d.do, d.after].filter(Boolean)))]);
  for (const lang of ["hi", "bn", "es", "fr", "de", "mr", "ta", "te", "ml", "kn", "ur"]) {
    const miss = [...need].filter((s) => !pack.i18n?.[lang]?.[s]);
    if (miss.length) throw new Error(`${lang}: ${miss.length} missing, e.g. ${miss[0]}`);
  }
});

test("company in India with clients in the EU and UK: both sets of laws, and the outsourcing carve-out", () => {
  const reg = regionsFor("in", ["eu", "uk"]);
  const r = mapFor(pack, ["tech"], reg), l = r.laws.map((x) => x.id);
  for (const id of ["in-dpdp", "in-certin", "eu-gdpr", "uk-gdpr"]) has(l, id, "IN+EU+UK");
  if (whyFor(r.laws.find((x) => x.id === "eu-gdpr"), "in") !== "clients") throw new Error("GDPR should be listed for the clients");
  if (whyFor(r.laws.find((x) => x.id === "in-dpdp"), "in") !== "home") throw new Error("DPDP should be listed for the company");
  const n = notesFor(pack, "in", ["eu", "uk"]);
  if (!n.some((x) => x.rule === "in-outsourcing" && x.item === "in-dpdp" && /17\(1\)\(d\)/.test(x.text))) throw new Error("outsourcing rule missing");
  if (!n.some((x) => /Article 3\(2\)/.test(x.text))) throw new Error("GDPR reach note missing");
});
test("same region twice changes nothing: an EU company with EU clients is the same as EU alone", () => {
  if (JSON.stringify(regionsFor("eu", ["eu"])) !== JSON.stringify(["eu"])) throw new Error("not deduplicated");
  if (notesFor(pack, "eu", ["eu"]).length) throw new Error("no notes expected");
  if (notesFor(pack, "in", []).length) throw new Error("India only: no notes expected");
  const a = ids(mapFor(pack, ["finance"], regionsFor("eu", ["eu"]))), b = ids(mapFor(pack, ["finance"], ["eu"]));
  if (a.join() !== b.join()) throw new Error("different results");
});
test("company outside India with clients in India: DPDP listed for the clients, no carve-out", () => {
  const r = mapFor(pack, ["tech"], regionsFor("us", ["in"]));
  if (whyFor(r.laws.find((x) => x.id === "in-dpdp"), "us") !== "clients") throw new Error("DPDP should be listed for the clients");
  const n = notesFor(pack, "us", ["in"]);
  if (n.some((x) => x.rule) || !n.some((x) => /Section 3/.test(x.text))) throw new Error(JSON.stringify(n));
});
test("all regions: every region's laws, every reach note", () => {
  const all = pack.regions.map((r) => r.id);
  const n = notesFor(pack, "in", all);
  if (n.length !== 5) throw new Error(`${n.length} notes`); // other, eu, uk, us, outsourcing
});
test("registered countries: India, the 27 EU states, the UK and the US, each to its region", () => {
  if (EU_STATES.length !== 27 || new Set(EU_STATES).size !== 27) throw new Error("27 EU states expected");
  if (COUNTRIES.length !== 30) throw new Error(`${COUNTRIES.length} countries`);
  const cases = { IN: "in", DE: "eu", fr: "eu", GR: "eu", EU: "eu", GB: "uk", US: "us", CH: null, JP: null, "": null };
  for (const [c, want] of Object.entries(cases)) if (regionOf(c) !== want) throw new Error(`${c}: ${regionOf(c)}`);
  if (JSON.stringify(homesFor(["DE", "IN", "FR", "CH"])) !== JSON.stringify(["eu", "in"])) throw new Error("homes: " + homesFor(["DE", "IN", "FR", "CH"]));
  if (homesFor([]).length) throw new Error("no default region");
});
test("registered regions pick the notice checks; UK and US checks are planned", () => {
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (!eq(noticePacksFor(["in"]), { packs: ["dpdp"], planned: [] })) throw new Error("India");
  if (!eq(noticePacksFor(["eu", "in"]), { packs: ["gdpr", "dpdp"], planned: [] })) throw new Error("EU + India");
  if (!eq(noticePacksFor(["uk"]), { packs: ["gdpr"], planned: ["uk"] })) throw new Error("UK");
  if (!eq(noticePacksFor(["us"]), { packs: [], planned: ["us"] })) throw new Error("US");
});
test("registered in several regions: each one's laws count as the company's", () => {
  const r = mapFor(pack, ["tech"], regionsFor(["in", "eu"], ["us"]));
  if (whyFor(r.laws.find((x) => x.id === "eu-gdpr"), ["in", "eu"]) !== "home") throw new Error("GDPR is home");
  if (whyFor(r.laws.find((x) => x.id === "in-dpdp"), ["in", "eu"]) !== "home") throw new Error("DPDP is home");
  if (whyFor(r.laws.find((x) => x.id === "us-state-privacy"), ["in", "eu"]) !== "clients") throw new Error("US is clients");
  const n = notesFor(pack, ["in", "eu"], ["eu", "us"]);
  const note = (id) => pack.regions.find((x) => x.id === id).client_note;
  if (n.some((x) => x.text === note("eu"))) throw new Error("no EU reach note when registered in the EU");
  if (!n.some((x) => x.text === note("us"))) throw new Error("US reach note expected");
  const clk = clockItems(pack, [], regionsFor(["in", "eu"], []));
  if (!clk.some((x) => x.id === "in-dpdp") || !clk.some((x) => x.id === "eu-gdpr")) throw new Error("clock covers every registered region");
  const md = mapMarkdown(pack, { industries: ["tech"], home: ["in", "eu"], clients: ["us"], registered: "India, Germany" });
  if (!md.includes("Registered in: India, Germany") || !md.includes("Your company is based in: India, European Union")) throw new Error(md.slice(0, 400));
});
test("download names the company's region, the clients and why", () => {
  const md = mapMarkdown(pack, { industries: ["tech"], home: "in", clients: ["eu"] });
  for (const s of ["Your company is based in: India", "Your clients or users are in: European Union", "Section 17(1)(d)", "Where your clients are"]) if (!md.includes(s)) throw new Error(`missing: ${s}`);
});

test("the company's own region comes first", () => {
  const l = mapFor(pack, ["ai"], regionsFor("eu", ["in", "us"])).laws;
  if (!l[0].regions.includes("eu")) throw new Error(`first law is ${l[0].id}`);
  const lastEu = l.map((x) => x.regions.includes("eu")).lastIndexOf(true), firstIn = l.findIndex((x) => x.regions.includes("in"));
  if (firstIn < lastEu) throw new Error("India law listed before an EU law");
});


test("reporting clock: soonest first, later clocks apart, future duties marked, calendar file", () => {
  const items = clockItems(pack, [], regionsFor("in", ["eu", "uk"]));
  const ids = items.map((x) => x.id);
  for (const id of ["in-certin", "eu-gdpr", "uk-gdpr", "eu-nis2"]) if (!ids.includes(id)) throw new Error(`${id} missing`);
  if (!items.find((x) => x.id === "in-rbi-it")?.onlyIf) throw new Error("sector law without its industry tag");
  const aware = new Date("2026-12-06T10:00:00Z");
  const { timed, later } = clockFor(items, aware);
  const live = timed.filter((r) => !r.notYet);
  for (let i = 1; i < live.length; i++) if (live[i].due < live[i - 1].due) throw new Error("not soonest first");
  const certin = live.find((r) => r.id === "in-certin");
  if (certin.due.toISOString() !== "2026-12-06T16:00:00.000Z") throw new Error("CERT-In is not 6 hours");
  if (!timed.filter((r) => r.id === "in-dpdp").every((r) => r.notYet === "2027-05-13")) throw new Error("DPDP should start in May 2027");
  if (!later.some((r) => r.id === "eu-nis2")) throw new Error("NIS2 final report missing");
  const ics = clockIcs(timed);
  if (!ics.startsWith("BEGIN:VCALENDAR") || !ics.includes("DTSTART:20261206T160000Z") || ics.includes("in-dpdp")) throw new Error("calendar file wrong");
  const odd = clockIcs([{ id: "x", order: 0, due: aware, to: "a\\b; c", do: "one\r\ntwo", law: "L", source: "S" }]);
  if (!odd.includes("SUMMARY:Deadline: a\\\\b\\; c\r\n") || !odd.includes("DESCRIPTION:one\\ntwo") || /\r(?!\n)/.test(odd)) throw new Error("calendar file escaping wrong");
  const md = mapMarkdown(pack, { industries: ["tech"], home: "in", clients: ["eu"], ticks: [] });
  if (!md.includes("Reporting deadline")) throw new Error("deadlines missing from download");
});

test("security checklist: the reporting clocks follow the country", () => {
  const lines = (r) => checklistFor(pack, r).flatMap((g) => g.items.map((i) => i.x)).filter((x) => x.startsWith("Know your reporting clocks"));
  const one = (r, word, not_) => { const l = lines(r); if (l.length !== 1 || !l[0].includes(word) || l[0].includes(not_)) throw new Error(`${r}: ${l.join(" | ")}`); };
  one(["in"], "CERT-In", "GDPR"); one(["eu"], "NIS2", "CERT-In"); one(["uk"], "UK GDPR", "NIS2"); one(["us"], "SEC", "CERT-In");
  if (lines(["in", "us"]).length !== 2) throw new Error("two regions should show two clock lines");
  const all = (r) => checklistFor(pack, r).reduce((n, g) => n + g.items.length, 0);
  if (all(["in"]) !== all(["eu"])) throw new Error("other lines should show for every region");
  const md = mapMarkdown(pack, { industries: ["tech"], home: ["uk"], clients: [] });
  if (!md.includes("UK GDPR 72 hours") || md.includes("CERT-In 6 hours")) throw new Error("download should match the country");
});

console.log(failed ? `\n${failed} test(s) failed.` : "\nAll map tests passed.");
process.exit(failed ? 1 : 0);
