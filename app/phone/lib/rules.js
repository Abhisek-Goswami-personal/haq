// Rule cards for an instant-loan app (India). Each card: the published rule, what the person
// told Haq, and a status: "matches", "differs" (from this published rule) or "cannot tell".
// Wording guard: no verdicts. Legal questions are for a court or regulator. Not legal advice.
export const RULES_AS_OF = "2026-12-12";
export const SOURCES = {
  rbi: "https://www.rbi.org.in/Scripts/FS_Notification.aspx?Id=12848",
  play: "https://support.google.com/googleplay/android-developer/answer/9876821",
  pib: "https://pib.gov.in/PressReleasePage.aspx?PRID=2287195",
};
export const ROUTES = [
  { name: "The lender's grievance officer (named in the app, on its website and in the Key Fact Statement)", note: "Start here. If there is no reply in 30 days, use the RBI complaint portal (CMS)." },
  { name: "RBI Sachet portal", note: "For complaints about lenders or apps that are not authorised." },
  { name: "National Cybercrime Helpline 1930 and cybercrime.gov.in", note: "For threats, harassment, money lost or misuse of your photos and contacts." },
];

// answers: source ("store"|"link"|"unsure"), lender ("yes"|"no"|"unsure"), directory ("listed"|"notfound"|"notchecked"),
// asked: { contacts, media, call_log, location_always } each true/false/undefined, kfs, grievance ("yes"|"no"|"unsure"), pressure (bool)
export function evaluate(a = {}) {
  const asked = a.asked || {};
  const cards = []; const flags = [];
  const card = (id, rule, source, observed, status, you_may) => cards.push({ id, rule, source, observed, status, you_may, asOf: RULES_AS_OF });

  const sensitive = ["contacts", "media", "call_log"].filter((k) => asked[k] === true);
  const sensitiveKnown = ["contacts", "media", "call_log"].some((k) => asked[k] !== undefined);
  card("IN-RBI-DL-12-data", "Digital lending apps of regulated lenders should not access the contact list, file and media, or call logs.", SOURCES.rbi,
    sensitive.length ? `You said the app asked for: ${sensitive.map((k) => ({ contacts: "contacts", media: "files, photos or media", call_log: "call logs" }[k])).join(", ")}.` : sensitiveKnown ? "You said it did not ask for these." : "Not answered.",
    sensitive.length ? "differs" : sensitiveKnown ? "matches" : "cannot tell",
    "Ask the lender's grievance officer why it needs this. A permission that is asked for is not proof it was used.");
  if (sensitive.length) flags.push("It asked for contacts, files or call logs.");

  card("IN-RBI-DL-12-onetime", "Camera, microphone and location may be used once, with your clear consent, for sign-up and identity checks only.", SOURCES.rbi,
    asked.location_always === true ? "You said the app wants your location all the time." : asked.location_always === false ? "You said location is not set to all the time." : "Not answered.",
    asked.location_always === true ? "differs" : asked.location_always === false ? "matches" : "cannot tell",
    "Set location to While Using or Ask Next Time. You can change it any time in Settings.");
  if (asked.location_always === true) flags.push("It wants your location all the time.");

  card("IN-RBI-DL-8-kfs", "The lender must give you a Key Fact Statement with the full cost (APR) before you accept.", SOURCES.rbi,
    a.kfs === "yes" ? "You said you were shown one." : a.kfs === "no" ? "You said you were not shown one." : "Not answered.",
    a.kfs === "yes" ? "matches" : a.kfs === "no" ? "differs" : "cannot tell", "Ask for it in writing before you go further. A cooling-off exit rule also exists; the lender must explain it.");
  if (a.kfs === "no") flags.push("No Key Fact Statement was shown.");

  card("IN-RBI-DL-11-grievance", "The lender's grievance officer's details must be on the app, the website and the Key Fact Statement.", SOURCES.rbi,
    a.grievance === "yes" ? "You said you can see them." : a.grievance === "no" ? "You said you cannot find them." : "Not answered.",
    a.grievance === "yes" ? "matches" : a.grievance === "no" ? "differs" : "cannot tell", "Check the app's menu and the lender's website. Keep a screenshot with the date.");
  if (a.grievance === "no") flags.push("No grievance officer could be found.");

  card("IN-RBI-DL-17-directory", "Regulated lenders report each lending app to RBI, which publishes a list. RBI says it does not verify the list.", SOURCES.pib,
    a.directory === "listed" ? "You said you found the exact app name under the lender in RBI's list." : a.directory === "notfound" ? "You said the exact app name was not found in RBI's list, on the date you checked." : "You have not checked yet.",
    a.directory === "listed" ? "matches" : "cannot tell",
    "Search the lender and the exact app name on the RBI website (Citizen's Corner, “DLA's deployed by Regulated Entities”). The list may lag, and a fake app can copy a lender's name.");
  if (a.directory === "notfound") flags.push("The exact app name was not found in RBI's list.");
  if (a.lender === "no") flags.push("No lender is named.");
  if (a.source === "link") flags.push("It was installed from a link, not a store.");
  if (a.pressure) flags.push("You are being pressured or contacted in a way that worries you.");

  if (a.source === "store") {
    const banned = ["contacts", "media"].filter((k) => asked[k] === true);
    card("PLAY-PERSONAL-LOAN", "Google Play's policy for personal-loan apps does not allow reading contacts, photos, files or exact location.", SOURCES.play,
      banned.length ? "You said the app asked for contacts, photos or files." : "Nothing you told Haq conflicts with this.", banned.length ? "differs" : "cannot tell",
      "You can report an app on its Play page. Declared permissions are listed under About this app.");
  }
  return { cards, flags, urgent: !!a.pressure, verdict: flags.length ? `${flags.length} red flag${flags.length === 1 ? "" : "s"} found in what you told Haq.` : "No red flags in what you told Haq. This is not a safety check.", asOf: RULES_AS_OF, routes: ROUTES };
}

export const URGENT = [
  "You do not have to pay under pressure or threats. Take screenshots of every message and call with the date.",
  "Do not send more photos, documents or money to stop the messages.",
  "Tell someone you trust. If you feel unsafe, Haq SOS can help you reach 112 and your trusted contacts.",
  "Report it: 1930 or cybercrime.gov.in. Also write to the lender's grievance officer.",
];
