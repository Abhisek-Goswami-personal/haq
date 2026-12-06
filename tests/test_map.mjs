// Compliance map: the right laws and standards for an industry and region.
import { readFileSync } from "node:fs";
import { mapFor, mapMarkdown } from "../app/map-engine.js";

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
  if (!md.includes("CERT-In 6 hours")) throw new Error("reporting clocks missing");
});
test("every entry and checklist line has Hindi and Bengali", () => {
  const need = new Set([...pack.items.flatMap((x) => [x.name, x.what, x.applies, x.dates].filter(Boolean)),
    ...pack.industries.map((x) => x.label), ...pack.regions.map((x) => x.label), pack.other_note,
    ...pack.checklist.flatMap((g) => [g.title, ...g.items])]);
  for (const lang of ["hi", "bn"]) {
    const miss = [...need].filter((s) => !pack.i18n?.[lang]?.[s]);
    if (miss.length) throw new Error(`${lang}: ${miss.length} missing, e.g. ${miss[0]}`);
  }
});

console.log(failed ? `\n${failed} test(s) failed.` : "\nAll map tests passed.");
process.exit(failed ? 1 : 0);
