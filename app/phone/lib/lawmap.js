// Maps what a person finds (a use, a tracker, a night use, a shared company) to the law it touches,
// what they can ask the company, and where to go next. Wording is "could" and "may", never "illegal":
// only a court or the regulator decides. Provisions below were read on 12 Dec 2026 from:
//  - India: DPDP Act 2023, India Code official PDF (indiacode.nic.in/bitstream/123456789/22037/2/a2023-22.pdf)
//  - EU: GDPR, EUR-Lex official text (eur-lex.europa.eu, CELEX:32016R0679)
//  - UK: UK GDPR Articles 5, 7, 15, 17, 21 on legislation.gov.uk, and Data Protection Act 2018 section 164A (read 12 Dec 2026)
//  - Brazil: LGPD (Lei 13.709/2018), Articles 6, 8, 9, 18, 19, 20, planalto.gov.br compiled text (read 12 Dec 2026)
//  - California: CCPA sections 1798.100 to 1798.135, text posted at cppa.ca.gov (version effective 15 Jul 2024, read 12 Dec 2026)
// Not yet read from an official page (so not mapped): the California complaint route (1798.199.45), ePrivacy, other countries.

export const DPDP_RIGHTS_START = "2027-05-13"; // 18 months from 13 Nov 2025, per the Act's section 1 footnote

const DPDP = {
  purpose: { ref: "Sections 4 and 6", says: "A company may use your data only for a lawful purpose, with your free, specific, informed consent limited to what that purpose needs, unless a listed legitimate use applies (section 7)." },
  notice: { ref: "Section 5", says: "When it asks for consent it must first tell you what data it wants, why, how to use your rights and how to complain to the Board." },
  withdraw: { ref: "Section 6", says: "You can withdraw consent at any time, as easily as you gave it. The company must then stop and (section 8) erase the data unless a law requires it to keep it." },
  access: { ref: "Section 11", says: "You can ask for a summary of your data and its processing, and a list of the other companies and processors it was shared with." },
  erase: { ref: "Section 12", says: "You can ask for correction and erasure. It must erase unless it needs to keep the data for the stated purpose or by law." },
  complain: { ref: "Section 13", says: "Use the company's grievance process first. Only if that fails can you go to the Data Protection Board of India." },
};
const GDPR = {
  purpose: { ref: "Articles 5(1)(b), 5(1)(c) and 6(1)(a)", says: "Data must be collected for clear, legitimate purposes, limited to what is necessary for them, and processed on a lawful basis such as your consent for specific purposes." },
  withdraw: { ref: "Article 7(3)", says: "You can withdraw consent at any time and it must be as easy as giving it." },
  access: { ref: "Article 15", says: "You can ask whether your data is processed and get a copy, with the purposes, recipients and how long it is kept." },
  erase: { ref: "Article 17", says: "You can ask for erasure without undue delay in several situations, such as consent withdrawn or data no longer needed." },
  object: { ref: "Article 21(2)-(3)", says: "You can object at any time to your data being used for direct marketing, including profiling linked to it, and it must stop." },
  design: { ref: "Article 25", says: "Companies must build data protection in from the start and, by default, process only the data each purpose needs." },
  complain: { ref: "Article 77", says: "You can complain to a data protection authority in the country where you live, work or where it happened." },
};

const UK = {
  purpose: { ref: "UK GDPR Article 5(1)(b) and (c)", says: "Data must be collected for clear, stated and lawful purposes, and be adequate, relevant and limited to what is necessary for them." },
  withdraw: { ref: "UK GDPR Article 7(3)", says: "You can withdraw consent at any time and it must be as easy to withdraw as to give." },
  access: { ref: "UK GDPR Article 15", says: "You can ask whether your data is used and get a copy, with why it is used, who it is shared with, how long it is kept and where it came from. The company must make a reasonable and proportionate search (Article 15(1A))." },
  erase: { ref: "UK GDPR Article 17(1)", says: "You can ask for erasure without undue delay in several situations, such as data no longer needed, consent withdrawn, or an objection to direct marketing." },
  object: { ref: "UK GDPR Article 21(2)-(3)", says: "You can object at any time to your data being used for direct marketing, including profiling linked to it, and the company must then stop." },
  complain: { ref: "Data Protection Act 2018 section 164A, UK GDPR Article 15(1)(f)", says: "You can complain to the company, which must make that easy, acknowledge your complaint within 30 days and tell you the outcome. You can also complain to the Information Commissioner." },
};
const LGPD = {
  purpose: { ref: "LGPD Article 6 (finalidade, necessidade)", says: "Data may be used only for legitimate, specific, explicit purposes told to you, and limited to the minimum needed for them." },
  notice: { ref: "LGPD Article 9", says: "You can easily get clear information about the use of your data: the purpose, how, for how long, who the controller is, who it is shared with, and your rights." },
  withdraw: { ref: "LGPD Article 8 paragraph 5 and Article 18 IX", says: "You can revoke consent at any time by an express request, free and easy. Earlier use under that consent stays valid until you ask for deletion." },
  access: { ref: "LGPD Article 18 I, II and VII", says: "You can ask to confirm that your data is used, get access to it, and learn which public and private bodies it was shared with." },
  erase: { ref: "LGPD Article 18 IV and VI", says: "You can ask for anonymisation, blocking or deletion of data that is unnecessary or used unlawfully, and for deletion of data used on your consent, with exceptions in Article 16." },
  complain: { ref: "LGPD Article 18 paragraph 1", says: "You can petition the national authority (ANPD) against the controller." },
};
const CCPA = {
  notice: { ref: "CCPA section 1798.100", says: "At or before collection a business must tell you the kinds of data, the purposes, whether it is sold or shared, and how long it is kept." },
  delete: { ref: "CCPA section 1798.105", says: "You can ask a business to delete your personal information. It must also tell its service providers and the third parties it sold or shared it with, with exceptions." },
  know: { ref: "CCPA section 1798.110", says: "You can ask what personal information was collected, from what sources, for what purpose, and for the specific pieces collected." },
  sold: { ref: "CCPA section 1798.115", says: "You can ask what personal information was sold or shared, and to which kinds of third parties." },
  optout: { ref: "CCPA section 1798.120", says: "You can tell a business that sells or shares your data to stop. For people under 16 the business needs consent first." },
  limit: { ref: "CCPA section 1798.121", says: "You can ask a business to limit its use of your sensitive personal information." },
};

const PICK = (m, ids) => ids.map((i) => m[i]);

// kind -> which provisions apply, and the question to put to the company.
const KINDS = {
  access: { // an app used camera, microphone, location, photos, contacts
    question: (what) => `Why does the app need your ${what}, and is that use covered by the consent you gave?`,
    dpdp: ["purpose", "notice", "withdraw"], gdpr: ["purpose", "withdraw", "design"],
    uk: ["purpose", "withdraw", "access"], lgpd: ["purpose", "notice", "withdraw"], ccpa: ["notice", "know", "delete"],
  },
  night: {
    question: (what) => `Why was your ${what} used between midnight and 5am, and what feature needed it then?`,
    dpdp: ["purpose", "withdraw"], gdpr: ["purpose", "design"],
    uk: ["purpose", "withdraw"], lgpd: ["purpose", "withdraw"], ccpa: ["notice", "delete"],
  },
  tracker: {
    question: () => "Which ad or measurement companies does the app send your activity to, and on what basis?",
    dpdp: ["purpose", "notice", "access"], gdpr: ["purpose", "object", "access"],
    uk: ["purpose", "object", "access"], lgpd: ["purpose", "notice", "access"], ccpa: ["notice", "sold", "optout"],
  },
  shared: {
    question: () => "Which companies receive your data from this app, and why?",
    dpdp: ["access", "purpose", "complain"], gdpr: ["access", "purpose", "complain"],
    uk: ["access", "purpose", "complain"], lgpd: ["access", "purpose", "complain"], ccpa: ["sold", "know", "optout"],
  },
  exposure: { // the live read: what any site can read without asking
    question: () => "Does this site need these details from your device, and does it combine them to recognise you?",
    dpdp: ["purpose", "notice", "withdraw"], gdpr: ["purpose", "design", "object"],
    uk: ["purpose", "object", "access"], lgpd: ["purpose", "notice", "withdraw"], ccpa: ["notice", "optout", "limit"],
  },
  background: { // permission granted that works while the app is closed
    question: (what) => `Does the app need your ${what} while it is closed, and where is it written in its notice?`,
    dpdp: ["purpose", "withdraw", "erase"], gdpr: ["purpose", "withdraw", "erase"],
    uk: ["purpose", "withdraw", "erase"], lgpd: ["purpose", "withdraw", "erase"], ccpa: ["notice", "delete", "optout"],
  },
};

const PACKS = { gdpr: GDPR, uk: UK, lgpd: LGPD, ccpa: CCPA };
export const LAW_NAMES = { dpdp: "India: DPDP Act 2023", gdpr: "EU: GDPR", uk: "UK: UK GDPR", lgpd: "Brazil: LGPD", ccpa: "California: CCPA" };
export const LAW_IDS = Object.keys(LAW_NAMES);
// Official statute text, each page opened on 2026-12-12. California is left out on purpose: leginfo.legislature.ca.gov did not open.
export const LAW_TEXT = {
  dpdp: { label: "Read the Act on India Code", url: "https://www.indiacode.nic.in/bitstream/123456789/22037/2/a2023-22.pdf", checked: "2026-12-12" },
  gdpr: { label: "Read the Regulation on EUR-Lex", url: "https://eur-lex.europa.eu/eli/reg/2016/679/oj", checked: "2026-12-12" },
  uk: { label: "Read the UK GDPR on legislation.gov.uk", url: "https://www.legislation.gov.uk/eur/2016/679/contents", checked: "2026-12-12" },
  lgpd: { label: "Read the Lei 13.709/2018 on planalto.gov.br", url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm", checked: "2026-12-12" },
};
export const LAW_TEXT_MISSING = ["ccpa"];
// Days the law gives, only where the section was read (used by the reply reader).
export const DEADLINE_DAYS = { lgpd: 15, ccpa: 45 };
// How long the law gives a company to answer, only where the section was read. India and the EU: not mapped yet.
const DEADLINES = {
  lgpd: "LGPD Article 19: a simple answer at once, or a full declaration within 15 days.",
  ccpa: "CCPA section 1798.130: within 45 days, extendable once by 45 days if you are told in time.",
  uk: "UK GDPR Article 15: the law says the company must act without undue delay. Haq has not read the exact time limit, so check gov.uk or the ICO.",
};

// Where to go, in order. Only steps that come from the sections read above.
export function route(lawId = "dpdp", now = new Date()) {
  if (lawId === "uk") return [
    "Ask the company in writing (Haq writes the letter for you).",
    "You can complain to the company. Under section 164A it must make that easy, acknowledge within 30 days and tell you the outcome.",
    "If you are not satisfied, you can complain to the Information Commissioner (UK GDPR Article 15(1)(f)).",
  ];
  if (lawId === "lgpd") return [
    "Ask the company in writing (Haq writes the letter for you). Article 18 paragraph 3 says the request is made to the company that handles your data, and is free.",
    "Article 19 says it must give a simple answer at once or a full declaration within 15 days.",
    "You can petition the national authority, the ANPD (Article 18 paragraph 1). The ANPD deals with a petition after you first complained to the company and it was not resolved in time (Article 55-J V).",
  ];
  if (lawId === "ccpa") return [
    "Ask the business in writing (Haq writes the letter for you). Section 1798.130 says it must reply free of charge within 45 days, and may extend once by 45 days if it tells you within the first 45.",
    "It need not give you the same information more than twice in 12 months.",
    "For how to complain, see the California Privacy Protection Agency at cppa.ca.gov. Haq has not yet read that part of the statute, so check the page.",
  ];
  if (lawId === "gdpr") return [
    "Ask the company in writing (Haq writes the letter for you).",
    "If you are not satisfied, complain to your data protection authority (Article 77).",
  ];
  const early = now.toISOString().slice(0, 10) < DPDP_RIGHTS_START;
  return [
    "Ask the company in writing (Haq writes the letter for you)." + (early ? " The rights in sections 11 to 13 start on 13 May 2027, so this is an advance request until then." : ""),
    "Use the company's grievance process first (section 13). You must do this before the Data Protection Board.",
    "If it is not resolved, you can then take the complaint to the Data Protection Board of India (section 13 and section 27).",
  ];
}

export function lawFor(kind, what = "data", lawId = "dpdp", now = new Date()) {
  const k = KINDS[kind] || KINDS.access;
  const set = PICK(PACKS[lawId] ? PACKS[lawId] : DPDP, k[PACKS[lawId] ? lawId : "dpdp"]);
  return {
    kind, law: LAW_NAMES[lawId] || LAW_NAMES.dpdp, question: k.question(what),
    provisions: set, route: route(lawId, now), deadline: DEADLINES[lawId] || "",
    links: LAW_TEXT[lawId] ? [LAW_TEXT[lawId]] : [],
    note: "This shows what the law says and what you can ask. It does not say the company broke it: only the company's answer, a regulator or a court can decide that.",
  };
}

// The sections a letter relies on for the basic request (a copy of your data, and deleting what is not needed), per law.
const BASE = { dpdp: ["access", "erase"], gdpr: ["access", "erase"], uk: ["access", "erase"], lgpd: ["access", "erase"], ccpa: ["know", "delete"] };
export function baseCites(lawId = "dpdp") { const m = PACKS[lawId] || DPDP, ids = BASE[lawId] || BASE.dpdp; return ids.map((i) => m[i]).filter(Boolean); }
// Citations for a letter: one entry per kind of finding (what it is and the question), with the sections that apply. Wording stays "could" and "may".
export function citesFor(findings = [], lawId = "dpdp") {
  const seen = new Set(), out = [];
  for (const f of findings) { const k = `${f.kind}|${f.what}`; if (seen.has(k)) continue; seen.add(k); const L = lawFor(f.kind, f.what, lawId); out.push({ what: f.what, kind: f.kind, question: L.question, provisions: L.provisions }); }
  return out.slice(0, 6);
}

// Card list for a parsed iPhone report: one law card per finding family.
export function cardsForReport(report, lawId = "dpdp", labels = {}) {
  const out = [], L = (c) => (labels[c] || c).toLowerCase();
  for (const a of report.apps || []) {
    for (const [cat, c] of Object.entries(a.access || {})) {
      if (!c.count) continue;
      if (c.night >= 2) out.push({ app: a.name, id: a.id, ...lawFor("night", L(cat), lawId) });
      else out.push({ app: a.name, id: a.id, ...lawFor("access", L(cat), lawId) });
    }
    if (a.trackers) out.push({ app: a.name, id: a.id, ...lawFor("tracker", "", lawId) });
  }
  return out;
}
