// Haq Scam: where to report a scam in each country, what to do first, and a
// report ready to copy into an official form. Plain data in, plain data out:
// nothing is stored or sent. Used by scam.js and by integrators.

// The country's routes, or the general route for a country Haq doesn't list yet.
export function countryFor(pack, code) {
  const c = (pack.countries || []).find((x) => x.code === String(code || "").toUpperCase());
  return c || { code: "", name: pack.general.name, calls: [], routes: pack.general.routes, sources: pack.general.sources || [], general: true };
}

// Routes in the order someone needs them: urgent calls first when money was lost.
export function routesFor(pack, code, answers = {}) {
  const c = countryFor(pack, code);
  const lost = answers.lost === "yes";
  const routes = c.routes.filter((r) => (lost || !r.lost_only) && (!r.type_only || r.type_only === answers.type)).map((r) => ({ ...r, noteText: pack.notes[r.note] || "" }));
  return lost ? [...routes.filter((r) => r.urgent), ...routes.filter((r) => !r.urgent)] : routes;
}

// The first things to do, most urgent first. Each is plain English text; the page translates it.
export function firstSteps(pack, answers = {}) {
  const steps = [];
  const shared = new Set(answers.shared || []);
  if (answers.lost === "yes") steps.push({ id: "bank", text: "Call your bank or payment app now, on the number on your card or in its official app. Ask them to stop or recall the payment and to block the account you paid." });
  if (shared.has("otp") || shared.has("bank-login") || shared.has("card")) steps.push({ id: "secure", text: "Block your card, change your passwords and PINs, and turn on two-step login. Start with your email and bank." });
  if (shared.has("remote")) steps.push({ id: "remote", text: "Remove the app you installed, or turn off the internet on that device, and do not log in to your bank on it until it is checked." });
  if (shared.has("id-doc")) steps.push({ id: "id", text: "Tell the office that issued your ID, and watch for loans, SIMs or accounts opened in your name." });
  if (answers.type === "impersonation-gov") steps.push({ id: "official", text: "Real police and courts do not arrest anyone over a video call, and do not ask for money to clear a case. Hang up, then call the police yourself on the official number, not one they gave you." });
  if (answers.type === "extortion") steps.push({ id: "extortion", text: "Do not pay and stop replying. Keep the messages, then block and report the account on the app. If the person in the photos is under 18, tell the police." });
  if (answers.type === "job") steps.push({ id: "job", text: "Do not pay anything more: not to get the job, to unlock tasks or to withdraw your earnings. A real employer does not ask you to pay. Report the job post, recruiter or group on the site or app where you found it." });
  if (answers.type === "account") steps.push({ id: "account", text: "Use the app's own account recovery, and tell your contacts not to send money to messages from your old account or number." });
  steps.push({ id: "stop", text: "Stop all contact with the scammer. Do not delete the chat; you need it as proof." });
  steps.push({ id: "recovery", text: "Anyone who asks for a fee to get your money back is another scammer, even if they say they are police or a lawyer." });
  return steps;
}

const nameOf = (list, id) => (list || []).find((x) => x.id === id)?.name || "";

// The offset of a time zone at a moment, as "UTC+05:30". Empty if the zone is unknown.
export function zoneOffset(zone, at = new Date()) {
  try {
    const p = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longOffset" }).formatToParts(at).find((x) => x.type === "timeZoneName")?.value || "";
    return p === "GMT" ? "UTC+00:00" : p.replace("GMT", "UTC");
  } catch { return ""; }
}

// "Now" in a time zone, as a datetime-local value ("2026-12-10T14:30"), for the field's max.
export function nowIn(zone, at = new Date()) {
  try {
    const f = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: zone || undefined, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(at).map((x) => [x.type, x.value]));
    return `${f.year}-${f.month}-${f.day}T${f.hour}:${f.minute}`;
  } catch { return ""; }
}

// True when a datetime-local value is later than now in that time zone.
export function isFuture(value, zone, at = new Date()) {
  const v = String(value || "").slice(0, 16), now = nowIn(zone, at);
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) && now !== "" && v > now;
}

// "2026-12-10T14:30" -> "2026-12-10 14:30", with the time zone when one is given. Anything else is kept as typed.
export function whenText(v, zone) {
  const m = String(v || "").match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  if (!m) return String(v || "");
  const off = zone ? zoneOffset(zone, new Date(`${m[1]}T${m[2]}:00Z`)) : "";
  return `${m[1]} ${m[2]}${zone ? ` (${zone}${off ? `, ${off}` : ""})` : ""}`;
}

// The scammer's number with its country code, unless the number already starts with one.
export function phoneText(number, code) {
  const n = String(number || "").trim();
  if (!n) return "";
  return n.startsWith("+") || !code ? n : `${code} ${n.replace(/^0+/, "")}`;
}

// A page can hand over a function that reads what a whole sentence means; it is asked only when no word matches.
let guess = () => "";
export const useMeaning = (fn) => { guess = fn; };

// Scam types that words in the story point to (for "Other"). Lower-case match at the start
// of a word ("rent" not in "parent"), any language in the pack.
export function typesFromText(pack, text) {
  const t = ` ${String(text || "").toLowerCase()}`;
  if (!t.trim()) return [];
  const at = (w) => { for (let i = t.indexOf(w); i > 0; i = t.indexOf(w, i + 1)) if (!/[\p{L}\p{M}\p{N}]/u.test(t[i - 1])) return true; return false; };
  const seen = (pack.text_hints || []).filter((h) => h.words.some((w) => at(w.toLowerCase()))).map((h) => h.type);
  if (seen.length) return seen;
  const kind = /\s/.test(t.trim()) ? guess(text) : "";
  return kind ? [kind] : [];
}

// The country's laws: the ones that fit the answers first ("suggested"), then the rest.
export function lawsFor(pack, answers = {}) {
  const c = countryFor(pack, answers.country);
  const laws = c.laws || [];
  const said = `${answers.other_text || ""} ${answers.type === "other" || !answers.type ? `${answers.story || ""} ${answers.message || ""}` : ""}`;
  const fromText = typesFromText(pack, said);
  const types = new Set([answers.type, ...fromText].filter(Boolean));
  const facts = new Set([...[...types].map((x) => `type:${x}`), ...(answers.contact || []).map((x) => `contact:${x}`), ...(answers.shared || []).map((x) => `shared:${x}`)]);
  const fits = (kind) => (pack.law_rules?.[kind] || []).some((r) => r === "*" || facts.has(r));
  const out = laws.map((l) => ({ ...l, kindText: pack.law_kinds?.[l.kind] || "" }));
  return { suggested: out.filter((l) => fits(l.kind)), others: out.filter((l) => !fits(l.kind)), inferred: fromText.filter((x) => x !== answers.type && x !== "other"), note: c.laws_note ? pack.notes[c.laws_note] || "" : "" };
}

// Every answer as a labelled field, in the order most official forms ask for them.
// tr translates a label or a choice name; values the person typed are kept as typed.
export function reportFields(pack, answers = {}, tr = (s) => s) {
  const a = answers;
  const c = countryFor(pack, a.country);
  const f = [];
  const add = (label, value) => { if (value != null && String(value).trim()) f.push({ label: tr(label), value: String(value).trim() }); };
  add("Country", a.countryLabel || (c.general ? "" : c.name));
  add("Type of scam", tr(nameOf(pack.types, a.type)));
  add("When it happened", whenText(a.when, a.tz));
  add("How they contacted me", (a.contact || []).map((id) => tr(nameOf(pack.contacts, id))).filter(Boolean).join(", "));
  add("App or site", nameOf(pack.platforms, a.platform));
  add("In my own words", a.other_text);
  if (a.lost === "yes") {
    add("Money lost", Number(String(a.amount || "").replace(/,/g, "")) > 0 ? [a.amount, a.currency].filter(Boolean).join(" ") : tr("Yes")); // only a positive number
    add("How I paid", tr(nameOf(pack.payments, a.paid_by)));
    add("When I paid", whenText(a.paid_when, a.tz));
    add("Transaction reference", a.reference);
    add("Account or wallet I paid", a.account);
  } else if (a.lost === "asked") add("Money lost", tr("No. They asked me to pay, but I did not."));
  else if (a.lost === "no") add("Money lost", tr("No"));
  add("What I shared with them", (a.shared || []).map((id) => tr(nameOf(pack.shared, id))).filter(Boolean).join("; "));
  add("Name they used", a.name);
  add("Their phone number", phoneText(a.phone, a.phone_cc));
  add("Their email", a.email);
  add("Website or link", a.link);
  add("Their profile or username", a.profile);
  add("Their message", a.message);
  add("What happened", a.story);
  const lawRefs = (a.laws || []).map((id) => (c.laws || []).find((l) => l.id === id)?.ref).filter(Boolean);
  add("Laws that may apply", lawRefs.join("\n"));
  add("Proof I have", (a.evidence || []).map((id) => tr(nameOf(pack.evidence, id))).filter(Boolean).join("; "));
  add("My contact for this report", a.me);
  return f;
}

export function reportText(pack, answers = {}, tr = (s) => s) {
  const lines = [tr("Scam report"), ""];
  for (const { label, value } of reportFields(pack, answers, tr)) {
    lines.push(value.includes("\n") ? `${label}:\n${value}` : `${label}: ${value}`);
  }
  lines.push("", tr("Prepared with Haq on my own device. I checked every detail."));
  return lines.join("\n");
}

// Values from a link (#country=IN&type=phishing): only known ids are kept.
export function fromLink(pack, params) {
  const out = {};
  const code = String(params.get("country") || "").toUpperCase();
  if (pack.countries.some((c) => c.code === code)) out.country = code;
  else if (code === "OTHER") out.country = "other";
  const type = params.get("type");
  if (pack.types.some((x) => x.id === type)) out.type = type;
  return out;
}

