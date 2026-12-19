// Where to send a request, and where to complain. Only official pages Haq opened or saw listed on 12 Dec 2026.
// No e-mail address is given for an app unless the company's own page was read for it (the Proof pack's COMPANIES list). For every other app Haq points to the company's own privacy page, where the contact lives.
import { normalize } from "./match.js";

export const CONTACTS_VERSION = "2026-12-15";

// App -> its own privacy page. A page, not a promise that it holds a contact; the contact is in the policy text.
export const APP_PAGES = [
  { names: ["whatsapp"], label: "WhatsApp privacy policy (has a Contact Us section)", url: "https://www.whatsapp.com/legal/privacy-policy" },
  { names: ["instagram", "facebook", "messenger", "meta"], label: "Meta privacy policy (says how to contact Meta)", url: "https://privacycenter.instagram.com/policy" },
  { names: ["phonepe"], label: "PhonePe privacy policy", url: "https://www.phonepe.com/en/policy.html" },
  { names: ["phonepe grievance"], label: "PhonePe grievance policy", url: "https://www.phonepe.com/grievance-policy/app" },
  { names: ["swiggy"], label: "Swiggy terms page (links its privacy policy)", url: "https://www.swiggy.com/terms-and-conditions" },
  { names: ["zomato", "eternal"], label: "Eternal (Zomato) privacy policy", url: "https://www.eternal.com/policies/privacy/" },
  { names: ["flipkart"], label: "Flipkart privacy policy (names a Grievance Officer)", url: "https://www.flipkart.com/pages/privacypolicy" },
  { names: ["meesho"], label: "Meesho privacy policy (names a Grievance Officer)", url: "https://meesho.com/legal/privacy" },
  { names: ["truecaller"], label: "Truecaller help: how to reach its Resident Grievance Officer", url: "https://truecallercare.freshdesk.com/support/solutions/articles/81000394039-what-should-i-do-if-i-have-a-grievance-" },
  { names: ["paytm"], label: "Paytm privacy policy (section: How can you contact us)", url: "https://paytm.com/company/privacy-policy" },
  { names: ["blinkit"], label: "Blinkit terms (names a Grievance Officer)", url: "https://blinkit.com/terms" },
];

// Law -> who to complain to. url "" where Haq has not opened the authority's own page.
export const AUTHORITIES = {
  dpdp: { name: "Data Protection Board of India", url: "https://dic.gov.in/dic_journey/dpdp-digital-office/", note: "It works as a digital office. You go to it only after the company's own grievance process (section 13)." },
  gdpr: { name: "your national data protection authority", url: "https://www.edpb.europa.eu/about-edpb/about-edpb/members_en", note: "The EDPB lists every national authority. The EDPB itself does not handle complaints." },
  uk: { name: "Information Commissioner's Office (ICO)", url: "", note: "UK GDPR Article 15(1)(f) names the Commissioner. Haq has not opened the ICO's own page, so search for it." },
  lgpd: { name: "ANPD (Brazil's data protection authority)", url: "https://www.gov.br/anpd/pt-br", note: "Article 18 paragraph 1 lets you petition the ANPD against the company." },
  ccpa: { name: "California Privacy Protection Agency", url: "https://cppa.ca.gov/", note: "Haq has not read the statute's complaint section, so check this page for how to file." },
};

export function pageFor(name = "") {
  const n = normalize(name); if (!n) return null;
  return APP_PAGES.find((p) => p.names.some((x) => n === x || n.includes(x) || (n.length >= 5 && x.includes(n)))) || null;
}
export const authorityFor = (lawId) => AUTHORITIES[lawId] || AUTHORITIES.dpdp;

// For an app with no page on the list: how to find the contact, in plain steps.
export const FIND_CONTACT = [
  "Open the app's own privacy policy (in the app under Settings or About, or on its website).",
  "Look for words like Contact us, Data Protection Officer, Grievance Officer or Privacy team.",
  "Use that contact. Haq never opens the website for you, and never guesses an address.",
];

// A page the person chose to check. Kept as a label and a tap-to-open link only; Haq never fetches it.
// Only a plain https address with no login part and no spaces is accepted.
export function safeLink(input = "") {
  const t = String(input).trim(); if (!t || t.length > 500 || /\s/.test(t)) return "";
  let u; try { u = new URL(t); } catch { return ""; }
  if (u.protocol !== "https:" || u.username || u.password || !u.hostname.includes(".")) return "";
  return u.href;
}
