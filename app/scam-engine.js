// Haq Scam: where to report a scam in each country, what to do first, and a
// report ready to copy into an official form. Plain data in, plain data out:
// nothing is stored or sent. Used by scam.js and by integrators.

// The country's routes, or the general route for a country Haq doesn't list yet.
export function countryFor(pack, code) {
  const c = (pack.countries || []).find((x) => x.code === String(code || "").toUpperCase());
  return c || { code: "", name: pack.general.name, emergency: "", routes: pack.general.routes, sources: pack.general.sources || [], general: true };
}

// Routes in the order someone needs them: urgent calls first when money was lost.
export function routesFor(pack, code, answers = {}) {
  const c = countryFor(pack, code);
  const lost = answers.lost === "yes";
  const routes = c.routes.map((r) => ({ ...r, noteText: pack.notes[r.note] || "" }));
  return lost ? [...routes.filter((r) => r.urgent), ...routes.filter((r) => !r.urgent)] : routes;
}

// The first things to do, most urgent first. Each is plain English text; the page translates it.
export function firstSteps(pack, answers = {}) {
  const steps = [];
  const shared = new Set(answers.shared || []);
  if (answers.lost === "yes") steps.push({ id: "bank", text: "Call your bank or payment app now, on the number on your card or in its official app. Ask them to stop or recall the payment and to block the account you paid." });
  if (shared.has("otp") || shared.has("bank-login") || shared.has("card")) steps.push({ id: "secure", text: "Block your card, change your passwords and PINs, and turn on two-step login. Start with your email and bank." });
  if (shared.has("remote")) steps.push({ id: "remote", text: "Remove the app they asked you to install, or turn off the internet on that device, and do not log in to your bank on it until it is checked." });
  if (shared.has("id-doc")) steps.push({ id: "id", text: "Tell the office that issued your ID, and watch for loans, SIMs or accounts opened in your name." });
  if (answers.type === "extortion") steps.push({ id: "extortion", text: "Do not pay and stop replying. Keep the messages, then block and report the account on the app. If the person in the photos is under 18, tell the police." });
  if (answers.type === "account") steps.push({ id: "account", text: "Use the app's own account recovery, and tell your contacts not to send money to messages from your old account or number." });
  steps.push({ id: "stop", text: "Stop all contact with the scammer. Do not delete the chat; you need it as proof." });
  steps.push({ id: "recovery", text: "Anyone who asks for a fee to get your money back is another scammer, even if they say they are police or a lawyer." });
  return steps;
}

const nameOf = (list, id) => (list || []).find((x) => x.id === id)?.name || "";

// "2026-12-10T14:30" -> "2026-12-10 14:30". Anything else is kept as typed.
export function whenText(v) {
  const m = String(v || "").match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  return m ? `${m[1]} ${m[2]}` : String(v || "");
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
  add("When it happened", whenText(a.when));
  add("How they contacted me", (a.contact || []).map((id) => tr(nameOf(pack.contacts, id))).filter(Boolean).join(", "));
  if (a.lost === "yes") {
    add("Money lost", [a.amount, a.currency].filter(Boolean).join(" ") || tr("Yes"));
    add("How I paid", tr(nameOf(pack.payments, a.paid_by)));
    add("When I paid", whenText(a.paid_when));
    add("Transaction reference", a.reference);
    add("Account or wallet I paid", a.account);
  } else if (a.lost === "asked") add("Money lost", tr("No. They asked me to pay, but I did not."));
  else if (a.lost === "no") add("Money lost", tr("No"));
  add("What I shared with them", (a.shared || []).map((id) => tr(nameOf(pack.shared, id))).filter(Boolean).join("; "));
  add("Name they used", a.name);
  add("Their phone number", a.phone);
  add("Their email", a.email);
  add("Website or link", a.link);
  add("Their profile or username", a.profile);
  add("Their message", a.message);
  add("What happened", a.story);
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

