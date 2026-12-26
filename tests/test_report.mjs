// Tests for the Report engine. Run: node tests/test_report.mjs
import { readFileSync } from "node:fs";
import { buildReport, drafts, lawsFor, matches, parseCoords, mailtoLink, EXAMPLES, textSuggestions, findApp, directoryPlatform, victimsFrom, whoText } from "../app/report-engine.js";

const load = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
const pack = load("packs/report/india.json");
const dir = load("packs/directory/india.json");
const P = Object.fromEntries(["instagram", "facebook", "linkedin", "uber", "ola", "rapido", "zomato", "swiggy", "blinkit", "zepto", "urbancompany"].map((id) => [id, load(`packs/platforms/${id}.json`)]));

let failed = 0;
function test(name, fn) {
  try { fn(); console.log(`ok   ${name}`); }
  catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.message}`); }
}
const eq = (a, b, what) => { if (a !== b) throw new Error(`${what}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const refs = (r) => r.laws.map((l) => l.ref);
const ids = (r) => r.routes.map((x) => x.id);
const has = (list, x, what) => { if (!list.includes(x)) throw new Error(`${what}: ${x} missing from ${JSON.stringify(list)}`); };
const hasNot = (list, x, what) => { if (list.includes(x)) throw new Error(`${what}: ${x} should not be in ${JSON.stringify(list)}`); };

test("conditions: all, any and none", () => {
  const t = new Set(["a", "b"]);
  eq(matches({ all: ["a"], any: ["x", "b"] }, t), true, "all+any");
  eq(matches({ any: ["x"] }, t), false, "any miss");
  eq(matches({ all: ["a"], none: ["b"] }, t), false, "none");
  eq(matches(undefined, t), true, "no condition");
});

test("verbal abuse in person: insult law, police and legal aid always", () => {
  const r = buildReport({ pack, place: "in_person", types: ["verbal"] });
  has(refs(r), "BNS 352", "laws"); has(ids(r), "police", "routes"); has(ids(r), "legal_aid", "routes");
  hasNot(ids(r), "platform_report", "routes");
});

test("woman + sexual harassment: BNS 74, 75, 79, NCW and 181", () => {
  const r = buildReport({ pack, place: "in_person", types: ["sexual"], victims: ["woman"] });
  ["BNS 74", "BNS 75", "BNS 79"].forEach((x) => has(refs(r), x, "laws"));
  has(ids(r), "shebox", "routes"); hasNot(ids(buildReport({ pack, place: "in_person", types: ["verbal"], victims: ["woman"] })), "shebox", "routes"); hasNot(ids(buildReport({ pack, place: "in_person", types: ["sexual"], victims: ["man"] })), "shebox", "routes");
  has(ids(r), "ncw", "routes"); has(ids(r), "women_helpline", "routes"); has(ids(r), "medical", "routes");
});

test("child under 18 + online sexual messages: POCSO 11, 12 and 1098, cyber crime", () => {
  const r = buildReport({ pack, place: "app", platform: P.instagram, types: ["online", "sexual"], victims: ["child"], answers: { images: true } });
  has(refs(r), "POCSO 11, 12", "laws"); has(refs(r), "IT Act 67B", "laws");
  has(ids(r), "child_helpline", "routes"); has(ids(r), "cybercrime", "routes"); has(ids(r), "gac", "routes");
});

test("laws that need a sexual element are not listed without one", () => {
  // POCSO 11 needs sexual intent; BNS 74 needs intent to outrage modesty. Bullying or a fight alone is not enough.
  const bullied = buildReport({ pack, place: "app", platform: P.instagram, types: ["online"], victims: ["child"], answers: {} });
  hasNot(refs(bullied), "POCSO 11, 12", "laws"); has(ids(bullied), "child_helpline", "routes");
  const fight = buildReport({ pack, place: "in_person", types: ["physical"], victims: ["woman"], answers: {} });
  hasNot(refs(fight), "BNS 74", "laws"); has(refs(fight), "BNS 131", "laws");
});

test("physical assault with serious injury and weapon", () => {
  const r = buildReport({ pack, place: "in_person", types: ["physical"], answers: { injury: true, serious_injury: true, weapon: true } });
  ["BNS 115(2)", "BNS 117(2)", "BNS 118", "BNS 131"].forEach((x) => has(refs(r), x, "laws"));
  has(ids(r), "medical", "routes");
});

test("transgender person: Transgender Persons Act 18(d) with the 2026 note", () => {
  const r = buildReport({ pack, place: "in_person", types: ["verbal"], victims: ["transgender"] });
  const law = r.laws.find((l) => l.ref.startsWith("Transgender"));
  if (!law || !/2026/.test(law.note)) throw new Error("TG Act law with 2026 note missing");
});

test("LGBTQ+ targeted: general laws plus an explanatory note, no invented offence", () => {
  const r = buildReport({ pack, place: "in_person", types: ["verbal"], victims: ["lgbtq"], answers: { threat: true } });
  has(refs(r), "BNS 351", "laws");
  if (!r.notes.some((n) => /Navtej/.test(n))) throw new Error("LGBTQ+ note missing");
  hasNot(refs(r), "Transgender Persons Act 18(d)", "laws");
});

test("adult man + sexual harassment: note that BNS sexual sections protect women", () => {
  const r = buildReport({ pack, place: "in_person", types: ["sexual"] });
  hasNot(refs(r), "BNS 75", "laws");
  if (!r.notes.some((n) => /protect women/.test(n))) throw new Error("note missing");
});

test("Instagram: intermediary, 7-day deadline, Meta form (no email)", () => {
  const r = buildReport({ pack, place: "app", platform: P.instagram, types: ["online"] });
  const g = r.routes.find((x) => x.id === "platform_grievance");
  if (!/7 days/.test(g.deadline)) throw new Error("7-day deadline missing");
  eq(g.email, null, "email"); eq(g.action, "portal", "action");
  has(ids(r), "gac", "routes");
});

test("LinkedIn: India Grievance Officer form (no email listed any more)", () => {
  const g = buildReport({ pack, place: "app", platform: P.linkedin, types: ["online"] }).routes.find((x) => x.id === "platform_grievance");
  eq(g.email, null, "email"); eq(g.action, "portal", "action");
  if (!/linkedin\.com\/help\/linkedin\/ask\/LGO/.test(g.url || "")) throw new Error("form link missing");
});

test("Zomato and Rapido: e-commerce one-month deadline, consumer route, no GAC", () => {
  for (const p of [P.zomato, P.rapido]) {
    const r = buildReport({ pack, place: "app", platform: p, types: ["verbal"] });
    const g = r.routes.find((x) => x.id === "platform_grievance");
    if (!/one month/.test(g.deadline)) throw new Error(`${p.id}: one-month deadline missing`);
    has(ids(r), "consumer", p.id); hasNot(ids(r), "gac", p.id);
  }
});

test("Uber rides: grievance email and safety line", () => {
  const r = buildReport({ pack, place: "app", platform: P.uber, service: "rides", types: ["verbal"] });
  eq(r.routes.find((x) => x.id === "platform_grievance").email, "grievanceredressaloffice@uber.com", "email");
  eq(r.routes.find((x) => x.id === "platform_report").phone, "+918800688666", "safety line");
});

test("Uber Eats in India: no Uber routes or rules, a notice", () => {
  const r = buildReport({ pack, place: "app", platform: P.uber, service: "eats", types: ["verbal"] });
  hasNot(ids(r), "platform_report", "routes"); hasNot(ids(r), "platform_grievance", "routes");
  eq(r.platformRules.length, 0, "rules"); eq(r.service.available, false, "available");
});

test("in danger: emergency route comes first", () => {
  const r = buildReport({ pack, place: "in_person", types: ["physical"], answers: { in_danger: true } });
  eq(r.routes[0].id, "emergency", "first route");
});

test("live panel: lawsFor matches buildReport", () => {
  const input = { place: "in_person", types: ["sexual"], victims: ["woman"], answers: { repeated: true } };
  eq(lawsFor(pack, input).length, buildReport({ pack, ...input }).laws.length, "count");
});

test("no type chosen is an error", () => {
  let threw = false;
  try { buildReport({ pack, place: "in_person", types: [] }); } catch { threw = true; }
  eq(threw, true, "throws");
});

test("Google Maps links and plain coordinates", () => {
  eq(JSON.stringify(parseCoords("https://www.google.com/maps/@22.5726,88.3639,17z")), '{"lat":22.5726,"lng":88.3639}', "@");
  eq(JSON.stringify(parseCoords("https://www.google.com/maps/place/X/data=!3d12.9352!4d77.6245")), '{"lat":12.9352,"lng":77.6245}', "!3d");
  eq(JSON.stringify(parseCoords("https://maps.google.com/?q=28.6139,77.2090")), '{"lat":28.6139,"lng":77.209}', "q=");
  eq(JSON.stringify(parseCoords("19.0760, 72.8777")), '{"lat":19.076,"lng":72.8777}', "plain");
  eq(parseCoords("https://maps.app.goo.gl/abc"), null, "short link");
  eq(parseCoords("95.0, 10.0"), null, "out of range");
});

test("drafts: coordinates, lawyer review and laws appear", () => {
  const r = buildReport({ pack, place: "in_person", types: ["physical"] });
  const d = drafts(r, { yourName: "A", coords: { lat: 22.5, lng: 88.3 }, reviewer: "lawyer", lawyerName: "Adv. R. Sen", lawyerEnrolment: "WB/1/2015" });
  if (!/22\.500000, 88\.300000/.test(d.police.body)) throw new Error("coordinates missing");
  if (!/Adv\. R\. Sen \(enrolment no\. WB\/1\/2015\)/.test(d.police.body)) throw new Error("lawyer line missing");
  if (!/BNS 131/.test(d.police.body)) throw new Error("laws missing");
});

test("mailto link is encoded and trimmed", () => {
  const m = mailtoLink("a@b.com", { subject: "Hi & bye", body: "x".repeat(3000) });
  if (!m.startsWith("mailto:a@b.com?subject=Hi%20%26%20bye")) throw new Error(m.slice(0, 60));
  if (!/Shortened/.test(decodeURIComponent(m))) throw new Error("not trimmed");
});

test("every example builds a report with laws and routes", () => {
  for (const x of EXAMPLES) {
    const r = buildReport({ pack, platform: x.platform ? P[x.platform] : null, place: x.place, types: x.types, victims: x.victims, answers: x.answers, service: x.service });
    if (!r.laws.length || r.routes.length < 2 || !ids(r).includes("police")) throw new Error(`${x.id}: ${r.laws.length} laws, ${r.routes.length} routes`);
  }
});

test("unwanted touching of a man: BNS 131 criminal force", () => {
  const r = buildReport({ pack, place: "in_person", types: ["sexual"], victims: ["man"] });
  has(refs(r), "BNS 131", "laws");
});

test("drafts use only the laws the person chose, plus their own", () => {
  const r = buildReport({ pack, place: "in_person", types: ["physical"] });
  const chosen = [r.laws[0], { ref: "BNS 85", title: "BNS 85 (cruelty)", custom: true }];
  const d = drafts(r, { laws: chosen, appName: "Ola", affected: "A 74-year-old man" });
  if (!/BNS 85 \(cruelty\)/.test(d.police.body)) throw new Error("custom law missing");
  if (r.laws[1] && d.police.body.includes(r.laws[1].title)) throw new Error("unticked law included");
  if (!/The person affected: A 74-year-old man/.test(d.police.body)) throw new Error("affected missing");
});

test("typed words suggest answers and laws, never on their own", () => {
  const base = { place: "in_person", types: ["verbal"], victims: ["woman"], answers: {} };
  const s = textSuggestions(pack, base, "He slapped me, showed a knife and said he would kill me");
  const all = s.flatMap((h) => h.laws.map((l) => l.ref));
  for (const r of ["BNS 115(2)", "BNS 118", "BNS 351"]) has(all, r, "suggested");
  eq(textSuggestions(pack, base, "my business partner rode past").length, 0, "no false match on bus/rod");
for (const text of ["அவன் என்னை கத்தியால் மிரட்டினான்", "ఆయన నన్ను కత్తితో బెదిరించాడు", "ಅವನು ಚಾಕು ತೋರಿಸಿ ಬೆದರಿಕೆ ಹಾಕಿದ", "അയാൾ കത്തി കാണിച്ച് ഭീഷണിപ്പെടുത്തി", "اس نے چاقو دکھا کر دھمکی دی", "त्याने चाकू दाखवून धमकी दिली"]) {
  eq(textSuggestions(pack, base, text).length > 0, true, `newer language text matches: ${text}`);
}
  eq(textSuggestions(pack, base, "").length, 0, "empty text");
  has(textSuggestions(pack, base, "उसने थप्पड़ मारा").flatMap((h) => h.facts), "type:physical", "Hindi");
  has(textSuggestions(pack, base, "সে আমাকে চড় মেরেছে").flatMap((h) => h.facts), "type:physical", "Bengali");
  // Spanish, French and German, with or without accents.
  const laws = (t) => textSuggestions(pack, base, t).flatMap((h) => h.laws.map((l) => l.ref));
  for (const [lang, t] of [["Spanish", "Me dio una bofetada, sacó un cuchillo y dijo que me iba a matar"], ["Spanish without accents", "me dio un punetazo con un cuchillo y me amenazo"], ["French", "Il m'a giflée, a sorti un couteau et m'a menacée de me tuer"], ["German", "Er hat mich geschlagen, ein Messer gezeigt und gedroht, mich umzubringen"]]) {
    const got = laws(t);
    for (const r of ["BNS 115(2)", "BNS 118", "BNS 351"]) has(got, r, lang);
  }
  has(laws("Alguien hackeó mi cuenta de Instagram"), "IT Act 66C", "Spanish account");
  has(laws("Quelqu'un a piraté mon compte"), "IT Act 66C", "French account");
  has(laws("Jemand hat mein Konto gehackt"), "IT Act 66C", "German account");
  eq(textSuggestions(pack, base, "Je suis allé au parcours de golf avec ma tante").length, 0, "no false match in French");
  eq(textSuggestions(pack, base, "Ich habe einen Stockwerk-Plan gelesen").length, 0, "no false match in German");
  has(textSuggestions(pack, base, "someone hacked my account").flatMap((h) => h.laws.map((l) => l.ref)), "IT Act 66C", "IT Act");
  const done = textSuggestions(pack, { ...base, types: ["verbal", "physical"] }, "he slapped me");
  eq(done.some((h) => h.facts.includes("type:physical")), false, "already answered");
});

test("IT Act: account misuse, impersonation and the 66A note", () => {
  const r = buildReport({ pack, place: "app", platform: P.instagram, types: ["online"], answers: { account: true, impersonation: true } });
  for (const x of ["IT Act 66", "IT Act 66C", "IT Act 66D", "BNS 319(2)"]) has(refs(r), x, "laws");
  has(ids(r), "cybercrime", "routes");
  if (!r.notes.some((n) => n.includes("66A"))) throw new Error("66A note missing");
});

test("workers on delivery, ride and home-service apps get partner routes", () => {
  for (const id of ["zomato", "swiggy", "blinkit", "zepto", "urbancompany", "ola", "rapido"]) {
    const w = buildReport({ pack, place: "app", platform: P[id], service: "partner", types: ["physical"] });
    const c = buildReport({ pack, place: "app", platform: P[id], service: "customer", types: ["physical"] });
    eq(w.service.worker, true, `${id} worker`);
    hasNot(ids(w), "consumer", `${id} worker routes`); has(ids(c), "consumer", `${id} customer routes`);
    eq(w.routes.find((x) => x.id === "platform_grievance").deadline, null, `${id} worker deadline`);
    if (!/partner app/.test(w.routes.find((x) => x.id === "platform_report").steps.join(" "))) throw new Error(`${id}: partner steps missing`);
    if (!P[id].rules.length || P[id].rules.some((x) => /misconduct by a delivery partner|captain misconduct/i.test(x.title))) throw new Error(`${id}: rules should cover anyone`);
  }
  eq(buildReport({ pack, place: "app", platform: P.uber, service: "driver", types: ["verbal"] }).service.worker, true, "uber driver");
});

test("another app: search by name, official contacts, and one question when unknown", () => {
  eq(findApp(dir, "  Snap Chat ").name, "Snapchat", "spaces and case");
  eq(findApp(dir, "twitter").name, "X (Twitter)", "alias");
  eq(directoryPlatform(dir, "instamart").pack, "swiggy", "full pack used");
  const snap = buildReport({ pack, place: "app", platform: directoryPlatform(dir, "snapchat").platform, types: ["online"] });
  const sg = snap.routes.find((x) => x.id === "platform_grievance");
  eq(sg.email, "grievance-officer-in@snap.com", "GAC email"); has(ids(snap), "gac", "routes"); has(ids(snap), "cybercrime", "routes");
  if (!/7 days/.test(sg.deadline)) throw new Error("social media deadline missing");
  eq(snap.platformRules.length, 0, "no guessed rules");
  const paid = buildReport({ pack, place: "app", platform: directoryPlatform(dir, "Some new shop", "yes").platform, types: ["verbal"] });
  has(ids(paid), "consumer", "paid unknown app gets the consumer helpline"); hasNot(ids(paid), "gac", "paid routes");
  const pg = paid.routes.find((x) => x.id === "platform_grievance");
  eq(pg.action, "info", "no contact known"); if (!/one month/.test(pg.deadline)) throw new Error("e-commerce deadline missing");
  const social = buildReport({ pack, place: "app", platform: directoryPlatform(dir, "Some new chat", "no").platform, types: ["verbal"] });
  has(ids(social), "gac", "social unknown app"); has(ids(social), "cybercrime", "social unknown app"); hasNot(ids(social), "consumer", "social");
  eq(directoryPlatform(dir, "Some new chat", "unsure"), null, "not sure keeps the general route");
  eq(directoryPlatform(dir, "", "yes"), null, "no name");
  for (const a of dir.apps) if (a.pack && !P[a.pack]) throw new Error(`${a.name}: missing pack ${a.pack}`);
});

// Written information for an FIR follows Section 173 BNSS and the FIR form's order.
{
  const { firInformation } = await import("../app/report-engine.js");
  const h = firInformation({ informant: { name: "Asha <b>" }, occurrence: { date: "2026-12-05" }, laws: ["BNS 351: Criminal intimidation"], what: "He threatened me.", womanSexual: true });
  for (const must of ["Section 173(1)", "Zero FIR", "173(2)", "173(4)", "<b>three days</b>", "For police", "FIRST INFORMATION REPORT", "Section 173 B.N.S.S.", "12.", "First Information contents", "Reasons for delay", "Inquest", "digitalpolice.gov.in", "cybercrime.gov.in", "Informant's draft", "woman police officer", "BNS 351"]) {
    if (!h.includes(must)) throw new Error("FIR information is missing: " + must);
  }
  if (h.includes("Asha <b>") || !h.includes("Asha &lt;b&gt;")) throw new Error("FIR information must escape what people type");
  const plain = firInformation({});
  if (!firInformation({}, new Date(), "hi").includes("प्रथम सूचना रिपोर्ट")) throw new Error("FIR labels should add Hindi when Hindi is chosen");
  if (plain.includes("woman police officer</p>")) throw new Error("Woman-officer request should appear only when chosen");
  console.log("ok - FIR information (Section 173 BNSS)");
}

test("who it happened to: one choice, groups in any mix, LGBTQ+ on top", () => {
  eq(victimsFrom("man").join(), "man", "man");
  eq(victimsFrom("woman", ["child"]).join(), "woman", "group ticks ignored unless a group");
  eq(victimsFrom("group", ["woman", "child"], true).join(), "group,woman,child,lgbtq", "group mix");
  eq(victimsFrom(null).length, 0, "nothing chosen");
  eq(whoText(pack, ["group", "woman", "child"]), "A group of people: women, children", "group text");
  eq(whoText(pack, ["man", "lgbtq"]), "A man; targeted for being LGBTQ+", "lgbtq text");
  eq(whoText(pack, ["unsaid"]), "", "prefer not to say adds nothing to complaints");
  eq(whoText(pack, ["man"], "A 74-year-old man"), "A man (A 74-year-old man)", "description");
});

test("a man gets no women-only laws; a group with women or children gets theirs", () => {
  const woman = (r) => r.laws.some((l) => /BNS 7[4-9]\b/.test(l.ref));
  const man = buildReport({ pack, place: "in_person", types: ["sexual", "verbal"], victims: ["man"] });
  if (woman(man)) throw new Error("women-only law for a man");
  const grp = buildReport({ pack, place: "in_person", types: ["sexual", "verbal"], victims: victimsFrom("group", ["woman", "child"]) });
  if (!woman(grp)) throw new Error("group with women: no women's laws");
  if (!refs(grp).some((x) => /POCSO/.test(x))) throw new Error("group with children: no POCSO");
  const men = buildReport({ pack, place: "in_person", types: ["sexual"], victims: victimsFrom("group", ["man"]) });
  if (woman(men) || refs(men).some((x) => /POCSO/.test(x))) throw new Error("group of men got women/child laws");
});

console.log(failed ? `\n${failed} test(s) failed.` : "\nAll report tests passed.");
// SOS message follows the chosen language; the link stays on its own line.
{
  const { sosMessage } = await import("../app/report-engine.js");
  const assert = (await import("node:assert/strict")).default;
  const c = { lat: 22.5726, lng: 88.3639, accuracy: 12, capturedAt: "2026-12-08T10:00:00Z" };
  for (const lang of ["hi", "bn", "es", "fr", "de", "mr", "ta", "te", "ml", "kn", "ur"]) {
    const m = sosMessage(c, "Asha", lang);
    assert.ok(m.startsWith("Asha, "), lang);
    assert.ok(m.includes("\nhttps://maps.google.com/?q=22.572600,88.363900\n"), lang);
    assert.ok(m.includes("112"), lang);
    assert.ok(!m.includes("I need help"), lang);
    assert.ok(sosMessage(null, "", lang).includes("112"), lang);
  }
  assert.ok(sosMessage(c, "", "en").startsWith("I need help."));
  console.log("ok - SOS message in every language");
}

process.exit(failed ? 1 : 0);

// Location record text used in complaints and the evidence pack
{
  const { locationText } = await import("../app/report-engine.js");
  const gps = locationText({ lat: 22.5867, lng: 88.4171, accuracy: 9.4, capturedAt: "2026-12-05T03:24:37.004Z", method: "gps" });
  if (!gps.includes("accurate to about 9 m") || !gps.includes("recorded 2026-12-05T03:24:37.004Z by device GPS")) throw new Error("GPS location text: " + gps);
  const city = locationText({ lat: 23.83, lng: 91.29, method: "city" });
  if (!city.includes("approximate town centre")) throw new Error("City location text: " + city);
  console.log("ok - location record text");
}

// SOS message the person can send to someone they trust
{
  const { sosMessage } = await import("../app/report-engine.js");
  const m = sosMessage({ lat: 22.5867, lng: 88.4171, accuracy: 9, capturedAt: "2026-12-05T03:24:37Z", method: "gps" }, "Didi");
  if (!m.startsWith("Didi, I need help.") || !m.includes("https://maps.google.com/?q=22.586700,88.417100") || !m.includes("about 9 m") || !m.includes("112")) throw new Error("SOS message: " + m);
  const n = sosMessage(null);
  if (!n.includes("call 112") || n.includes("maps.google")) throw new Error("SOS message without location: " + n);
  console.log("ok - SOS message");
}
