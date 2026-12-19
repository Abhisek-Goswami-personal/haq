// Reads a company's reply to a request letter. It checks which of the letter's questions the reply MENTIONS and
// flags phrases that often mean "not answered yet". Matching is KMP / Boyer-Moore on the text you give Haq;
// a mention is not proof of a real answer, so every result is worded "reported as per the text you gave Haq".
import { find } from "./match.js";
import { DEADLINE_DAYS } from "./lawmap.js";

export const REPLY_NOTE = "Reported as per the text you gave Haq. A word appearing in the reply does not prove the question was answered. Read it yourself.";

export const QUESTIONS = [
  { id: "copy", label: "A copy of your data", terms: ["copy of your data", "attached", "enclosed", "data export", "download your data", "your data is available"] },
  { id: "purpose", label: "Why each kind of data is collected", terms: ["purpose", "purposes", "we use your data", "why we collect"] },
  { id: "shared", label: "Who it is shared with", terms: ["shared with", "recipients", "third part", "service providers", "processors", "partners"] },
  { id: "keep", label: "How long it is kept", terms: ["retain", "retention", "kept for", "stored for", "delete after", "years", "months"] },
  { id: "source", label: "Where it came from", terms: ["collected from", "obtained from", "source of", "sources"] },
  { id: "ads", label: "Sharing for ads, analytics or attribution", terms: ["advertising", "analytics", "attribution", "measurement", "marketing"] },
  { id: "delete", label: "Deleting data you no longer need", terms: ["delete", "deleted", "erase", "erased", "removed"] },
];

// Phrases that often mean the question was not really answered, or that more is being asked of you.
export const FLAGS = [
  { terms: ["proof of identity", "copy of your id", "government id", "government-issued", "passport", "aadhaar"], plain: "It asks for ID. You asked it to confirm you using the account details it already has. You can say so." },
  { terms: ["unable to verify", "cannot verify", "could not verify"], plain: "It says it could not confirm who you are. Ask what it needs, and whether the account email or phone is enough." },
  { terms: ["unable to share", "cannot share", "cannot disclose", "trade secret", "confidential"], plain: "It declines to share something. Ask which part and which rule it relies on." },
  { terms: ["see our privacy policy", "refer to our privacy policy", "please refer to"], plain: "It points you to its general privacy policy. Your letter asked about your own data, so ask again for that." },
  { terms: ["not applicable", "does not apply"], plain: "It says the request or law does not apply. Ask it to say why." },
];

const DAY = 86400000;
export function daysBetween(from, to) { return Math.floor((new Date(to) - new Date(from)) / DAY); }

// text: the reply. sentOn: "YYYY-MM-DD" the letter was sent (optional). lawId: for the time limit if one was read.
export function readReply(text = "", { sentOn = "", lawId = "dpdp", now = new Date() } = {}) {
  const t = String(text);
  const items = QUESTIONS.map((q) => {
    for (const term of q.terms) { const m = find(t, term, { fuzzy: false }); if (m) return { id: q.id, label: q.label, found: true, term, method: m.method, exact: m.exact }; }
    return { id: q.id, label: q.label, found: false };
  });
  const flags = FLAGS.flatMap((f) => { for (const term of f.terms) { const m = find(t, term, { fuzzy: false }); if (m) return [{ term, plain: f.plain, method: m.method }]; } return []; });
  const limit = DEADLINE_DAYS[lawId] || 0;
  let timing = null;
  if (sentOn && /^\d{4}-\d{2}-\d{2}$/.test(sentOn)) {
    const days = daysBetween(sentOn, now);
    timing = limit
      ? { days, limit, over: days > limit, plain: days > limit ? `It has been ${days} days since you sent it. This law gives ${limit} days (with the extension rules in the section), so you can write a short follow-up.` : `It has been ${days} days. This law gives ${limit} days, so it may still be in time.` }
      : { days, limit: 0, over: false, plain: `It has been ${days} days. Haq has not read a time limit for this law, so check the section before you chase.` };
  }
  const missing = items.filter((i) => !i.found).map((i) => i.label);
  return { items, flags, timing, missing, mentioned: items.length - missing.length, note: REPLY_NOTE, empty: !t.trim() };
}

// A short, polite follow-up that asks again only about what the reply did not mention.
export function followUp({ company = "", missing = [], flags = [], lawLabel = "", name = "", date = new Date() } = {}) {
  const L = [`Date: ${date.toISOString().slice(0, 10)}`, `Subject: Following up on my request about my personal data`, "", `Dear ${company || "privacy"} team,`, "",
    `Thank you for your reply. ${lawLabel ? `I am writing under ${lawLabel}. ` : ""}I could not find an answer to some of my questions and would be grateful if you could address them:`];
  missing.forEach((m, i) => L.push(`${i + 1}. ${m}.`));
  if (!missing.length) L.push("1. Please confirm that your reply covers everything I asked in my first letter.");
  if (flags.length) { L.push("", "On identity, I can confirm who I am with the account details you already hold."); }
  L.push("", "This is a request for information, not a complaint. If I do not receive an answer I may use the complaint route that applies to me.", "", "Thank you.", name || "[your name]");
  return L.join("\n");
}
