// The proof pack: a polite request letter to a company, with its published contact and the law.
// The letter asks questions. It never accuses. It names facts only if the person chose to include them.
export const DPDP_RIGHTS_START = "2027-05-13";
export const COMPANIES = [
  { id: "zomato", country: "IN", name: "Eternal Limited (Zomato)", contact: "privacy@zomato.com", role: "Data Protection Officer", source: "https://www.eternal.com/policies/privacy/", checked: "2026-12-12",
    note: "Its privacy page lists a Data Protection Officer contact and no grievance officer or postal address. Check the live page before you send." },
  // Added 15 Dec 2026. Each contact below was read on the company's own page that day. Where the page gives a form or a
  // support link and no e-mail, contact is "" and the person is sent to the page.
  { id: "flipkart", country: "IN", name: "Flipkart Internet Pvt Ltd (Flipkart)", contact: "privacy.grievance@flipkart.com", role: "Grievance Officer", source: "https://www.flipkart.com/pages/privacypolicy", checked: "2026-12-15",
    note: "Its privacy policy names a Grievance Officer with this address. Check the live page before you send." },
  { id: "meesho", country: "IN", name: "Meesho", contact: "legalsupport@meesho.com", role: "Grievance Officer", source: "https://meesho.com/legal/privacy", checked: "2026-12-15",
    note: "Its privacy policy names a Grievance Officer with this address. Check the live page before you send." },
  { id: "truecaller", country: "IN", name: "Truecaller International LLP (Truecaller)", contact: "rgo.india@truecaller.com", role: "Resident Grievance Officer", source: "https://truecallercare.freshdesk.com/support/solutions/articles/81000394039-what-should-i-do-if-i-have-a-grievance-", checked: "2026-12-15",
    note: "Its help centre names a Resident Grievance Officer for India with this address. Check the live page before you send." },
  { id: "paytm", country: "IN", name: "One97 Communications Ltd (Paytm)", contact: "privacy.grievance@paytm.com", role: "privacy and grievance contact", source: "https://paytm.com/company/privacy-policy", checked: "2026-12-15",
    note: "Its privacy policy gives this address under How can you contact us. The page hides the address from simple readers, so check it on the live page before you send." },
  { id: "blinkit", country: "IN", name: "Blink Commerce Pvt Ltd (Blinkit)", contact: "", role: "Grievance Officer", source: "https://blinkit.com/terms", checked: "2026-12-15",
    note: "Its terms page names a Grievance Officer and gives the e-mail there. Haq could not read the address reliably, so copy it from the page." },
  { id: "phonepe", country: "IN", name: "PhonePe", contact: "", role: "Privacy Officer", source: "https://www.phonepe.com/en/policy.html", checked: "2026-12-15",
    note: "Its privacy policy says to write to the Privacy Officer through a support link on that page. There is no e-mail address, so open the page and use its link." },
  { id: "whatsapp", name: "WhatsApp LLC (WhatsApp)", contact: "", role: "privacy contact form", source: "https://www.whatsapp.com/legal/privacy-policy", checked: "2026-12-15",
    note: "Its privacy policy gives a contact form and a postal address (WhatsApp LLC, Privacy Policy, 1 Meta Way, Menlo Park, CA 94025, USA). There is no e-mail address, so paste the letter into the form." },
];
export const LAWS = {
  dpdp: { label: "India: Digital Personal Data Protection Act 2023", regulator: "the Data Protection Board of India" },
  gdpr: { label: "EU: GDPR (Article 15, right of access)", regulator: "your national data protection authority" },
  uk: { label: "UK: UK GDPR (right of access)", regulator: "the Information Commissioner's Office" },
  lgpd: { label: "Brazil: LGPD (Lei 13.709/2018, Article 18)", regulator: "the national data protection authority (ANPD)" },
  ccpa: { label: "California: CCPA/CPRA (right to know and delete)", regulator: "the California Privacy Protection Agency" },
};

export function buildLetter({ company, contact, lawId = "dpdp", name = "", account = "", observed = null, base = [], cites = [], date = new Date() }) {
  const d = date.toISOString().slice(0, 10);
  const law = LAWS[lawId] || LAWS.dpdp;
  const co = company || "the company";
  const L = [];
  L.push(`To: ${contact || "[the company's privacy or data protection contact]"}`);
  L.push(`Date: ${d}`);
  L.push(`Subject: Request for information about my personal data`);
  L.push("");
  L.push(`Dear ${co} team,`);
  L.push("");
  L.push(`I use your app${account ? ` with the account ${account}` : ""}. I would like to understand what personal data you hold about me and why. I am writing under ${law.label}.`);
  if (lawId === "dpdp" && d < DPDP_RIGHTS_START) L.push(`I understand that people's rights under this Act start on 13 May 2027. I am asking now as an advance request, and I would be grateful for a reply.`);
  L.push("");
  L.push("Please tell me:");
  L.push("1. What personal data you hold about me, with a copy.");
  L.push("2. Why you collect each kind of data.");
  L.push("3. Who you share it with.");
  L.push("4. How long you keep it.");
  L.push("5. Where it came from, if not from me.");
  L.push("6. Whether the app reads my contacts, photos, files or location, and if so why.");
  L.push("7. Whether you share information about what I do in the app with other companies, including advertising, analytics or attribution (ad measurement) companies, and whether that relies on my consent or on another basis.");
  if (base.length) { L.push(""); L.push(`The provisions I rely on for this request (${law.label}):`); for (const b of base) L.push(`- ${b.ref}: ${b.says}`); }
  if (cites.length) {
    L.push(""); L.push("About what my device showed, and the provisions that may apply. I am asking, not accusing:");
    for (const c of cites) { L.push(`- On ${c.what}: ${c.question}`); for (const p of c.provisions) L.push(`  ${p.ref}: ${p.says}`); }
  }
  if (observed && observed.length) {
    L.push("");
    L.push("For context, my device's own App Privacy Report showed this (counts only, as reported by the device):");
    for (const o of observed) L.push(`- ${o}`);
  }
  L.push("");
  L.push("If there is data you no longer need, I would ask you to delete it, and to tell me when that is done.");
  L.push("I will confirm who I am using the email address or phone number already on my account. Please do not ask for a copy of my ID unless it is truly needed.");
  L.push("");
  L.push(`This is a request for information, not a complaint. If I do not get an answer I may write to ${law.regulator}.`);
  L.push("");
  L.push("Thank you.");
  L.push(name || "[your name]");
  return L.join("\n");
}

export const observedLines = (report, { includeApps = false, appId = "" } = {}) => {
  if (!report) return [];
  if (appId) {
    const app = report.apps.find((a) => a.id === appId); if (!app) return [];
    const cos = new Map(); for (const d of report.domains) if (d.apps.includes(appId) && d.company.name !== "unknown" && !d.company.name.startsWith("unnamed")) cos.set(d.company.name, d.company.role);
    const acc = Object.entries(app.access).filter(([, c]) => c.count).map(([k, c]) => `${k} ${c.count}`).join(", ");
    return [`${app.name}: ${acc ? "uses of " + acc + "." : "no camera, microphone, location, photos or contacts use shown."}`, cos.size ? `${app.name} contacted these companies (a best guess from a short list, not a statement of what was sent): ${[...cos].map(([n, r]) => `${n} (${r})`).join(", ")}.` : `${app.name} contacted no company on Haq's short list.`];
  }
  const lines = [`${report.totals.accessEvents} uses of camera, microphone, location, photos or contacts across ${report.totals.apps} apps in ${report.window?.days || 7} days.`, `${report.totals.trackerDomains} domains flagged by the device as tracking.`];
  if (includeApps) for (const a of report.apps) { const n = Object.values(a.access).reduce((m, c) => m + c.count, 0); if (n) lines.push(`${a.name}: ${n} uses.`); }
  return lines;
};

export const MAILTO_MAX = 1500;
export function mailtoUrl(to, subject, body) {
  let b = body, truncated = false;
  while (encodeURIComponent(b).length > MAILTO_MAX) { truncated = true; b = b.slice(0, Math.floor(b.length * 0.9)); }
  if (truncated) b = b.replace(/\n[^\n]*$/, "") + "\n[Cut short. Paste the full text from Haq.]";
  return { url: `mailto:${encodeURIComponent(to || "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(b)}`, truncated };
}

// A small PDF: plain text, Helvetica, Latin-1 only (other letters become "?"). No library.
export function makePdf(text, { title = "Letter", pageW = 595, pageH = 842, margin = 56, size = 11, lead = 15 } = {}) {
  const clean = (s) => [...s].map((ch) => (ch.charCodeAt(0) < 256 ? ch : "?")).join("");
  const maxChars = Math.floor((pageW - 2 * margin) / (size * 0.5));
  const lines = [];
  for (const para of clean(text).split("\n")) {
    if (!para) { lines.push(""); continue; }
    let cur = "";
    for (const w of para.split(" ")) { if ((cur + " " + w).trim().length > maxChars) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
    lines.push(cur);
  }
  const perPage = Math.floor((pageH - 2 * margin) / lead);
  const pages = []; for (let i = 0; i < lines.length; i += perPage) pages.push(lines.slice(i, i + perPage));
  if (!pages.length) pages.push([""]);
  const esc = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const objs = [];
  const n = pages.length;
  objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objs[2] = `<< /Type /Pages /Kids [${pages.map((_, i) => `${5 + 2 * i} 0 R`).join(" ")}] /Count ${n} >>`;
  objs[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objs[4] = `<< /Title (${esc(clean(title))}) /Producer (Haq) >>`;
  pages.forEach((pl, i) => {
    const stream = `BT /F1 ${size} Tf ${lead} TL ${margin} ${pageH - margin} Td ${pl.map((l) => `(${esc(l)}) '`).join(" ")} ET`;
    objs[5 + 2 * i] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${6 + 2 * i} 0 R >>`;
    objs[6 + 2 * i] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });
  let out = "%PDF-1.4\n"; const offs = [];
  for (let i = 1; i < objs.length; i++) { offs[i] = out.length; out += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
  const xref = out.length;
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n` + offs.slice(1).map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objs.length} /Root 1 0 R /Info 4 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return out; // every character is < 256, so write it as Latin-1 bytes
}
