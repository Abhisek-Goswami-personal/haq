// Haq Report engine (v0.4): turns what happened into the laws that may apply
// and an ordered route of where to go. Pure functions, no network, no storage.
// Tested in tests/test_report.mjs.
//
// Every law, note and route in a report pack has a "when" condition made of
// tokens, for example {"all": ["victim:woman"], "any": ["type:sexual", "type:online"]}.
//   all:  every token must be present
//   any:  at least one token must be present (if the list is given)
//   none: no token may be present
// Tokens come from the person's answers:
//   place:in_person | place:app       where it happened
//   type:sexual | type:physical | type:verbal | type:online | type:other
//   victim:woman | victim:child | victim:transgender | victim:lgbtq
//   q:<question id>                    each "yes" answer
//   platform:<id>, platform:intermediary, platform:ecommerce, platform:in_person

export function tokensFor({ place = null, types = [], victims = [], answers = {}, platform = null } = {}) {
  const t = new Set();
  if (place) t.add(`place:${place}`);
  types.forEach((x) => t.add(`type:${x}`));
  victims.forEach((x) => t.add(`victim:${x}`));
  Object.entries(answers).forEach(([k, v]) => v === true && t.add(`q:${k}`));
  if (platform) {
    t.add(`platform:${platform.id}`);
    if (platform.intermediary) t.add("platform:intermediary");
    if (platform.ecommerce) t.add("platform:ecommerce");
    if (platform.in_person) t.add("platform:in_person");
  }
  return t;
}

export function matches(when, tokens) {
  if (!when) return true;
  const { all = [], any = [], none = [] } = when;
  return all.every((x) => tokens.has(x))
    && (any.length === 0 || any.some((x) => tokens.has(x)))
    && none.every((x) => !tokens.has(x));
}

/** Laws only: used for the live panel while the person is still answering. */
export function lawsFor(pack, input) {
  const tokens = tokensFor(input);
  return pack.laws.filter((l) => matches(l.when, tokens));
}

/**
 * @param {object} o
 * @param {object} o.pack         report pack (packs/report/india.json)
 * @param {object|null} o.platform  platform pack, or null
 * @param {string} o.place        "in_person" or "app"
 * @param {string[]} o.types      abuse types
 * @param {string[]} o.victims    who was affected
 * @param {object} o.answers      { questionId: true|false }
 * @param {string} [o.service]    for platforms with services (Uber: rides, eats)
 */
export function buildReport({ pack, platform = null, place = "in_person", types = [], victims = [], answers = {}, service = null }) {
  if (!types.length) throw new Error("Choose at least one kind of abuse.");

  // A platform can list services (Uber: rides, eats). An unavailable service
  // (Uber Eats in India) drops the platform's own routes and explains why.
  const services = platform && platform.services;
  const svcId = services ? (service && services[service] ? service : Object.keys(services)[0]) : null;
  const svc = svcId ? services[svcId] : null;
  const svcUnavailable = Boolean(svc && svc.available === false);
  const activePlatform = svcUnavailable ? null : platform;

  const tokens = tokensFor({ place, types, victims, answers, platform: activePlatform });
  const laws = pack.laws.filter((l) => matches(l.when, tokens));
  const notes = (pack.notes || []).filter((n) => matches(n.when, tokens)).map((n) => n.text);
  const routes = [];

  for (const id of pack.route_order) {
    const base = pack.routes[id];
    if (!matches(base.when, tokens)) continue;
    const isPlatformRoute = id === "platform_report" || id === "platform_grievance";
    if (isPlatformRoute && svcUnavailable) continue;

    const route = {
      id, title: base.title, text: base.text, action: base.action || "info",
      url: base.url || null, phone: base.phone || null, email: null, emailNote: null,
      deadline: base.deadline || null, steps: [], extraUrl: null,
    };
    const name = activePlatform ? activePlatform.short_name || activePlatform.name : null;

    if (id === "platform_report") {
      if (activePlatform) {
        route.title = `Report it on ${name}`;
        route.steps = activePlatform.report.steps;
        route.url = activePlatform.report.url;
        if (svc && svc.safety_line) route.phone = svc.safety_line;
      } else {
        route.text = "Use the app's own report or help option first, and save any ticket or reference number.";
      }
    }

    if (id === "platform_grievance") {
      if (activePlatform) {
        const g = (svc && svc.grievance) || activePlatform.grievance;
        route.title = `Escalate to ${name}'s grievance officer`;
        route.text = g.text;
        route.url = g.url;
        route.email = g.email || null;
        route.emailNote = g.email_note || g.form_note || null;
        route.action = g.email ? "email" : "portal";
        route.deadline = activePlatform.intermediary ? base.deadline_intermediary
          : activePlatform.ecommerce ? base.deadline_ecommerce : null;
        if (activePlatform.intermediary) route.extraUrl = { label: "Official list of grievance officers", url: base.officer_list };
      } else {
        route.text = "If the app does not act, look for its grievance officer for India, usually linked from its help or legal pages. Social media and e-commerce platforms in India must publish one.";
        route.action = "portal";
        route.url = base.officer_list;
        route.extraUrl = null;
      }
    }

    routes.push(route);
  }

  return {
    place, types, victims,
    emergency: answers.in_danger === true,
    laws, notes, routes,
    platformRules: activePlatform ? activePlatform.rules : [],
    platformName: platform ? platform.short_name || platform.name : null,
    service: svc ? { id: svcId, label: svc.label, available: !svcUnavailable, note: svc.note || null } : null,
    legalAid: pack.legal_aid,
    evidence: pack.evidence,
    title: titleFor(pack, types),
  };
}

function titleFor(pack, types) {
  const labels = types.map((t) => (pack.types.find((x) => x.id === t) || { label: t }).label.toLowerCase());
  return labels.length ? labels.join(", ").replace(/^./, (c) => c.toUpperCase()) : "Abuse";
}

// ----- Location helpers -----

/** Reads coordinates from a Google Maps link or a "lat, lng" pair. Returns null if none. */
export function parseCoords(text = "") {
  const s = decodeURIComponent(String(text)).trim();
  const patterns = [
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,              // place pin
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,                  // map centre
    /[?&](?:q|query|ll|destination|center)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/,
    /^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/,   // plain "lat, lng"
  ];
  for (const p of patterns) {
    const m = s.match(p);
    if (m) {
      const lat = Number(m[1]), lng = Number(m[2]);
      if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
    }
  }
  return null;
}

export const mapsLink = ({ lat, lng }) => `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;

// ----- Drafts: plain text the person copies, emails or prints -----

const line = (label, value) => (value ? `${label}: ${value}\n` : "");

// The SOS message a person can send to someone they trust (they press send).
export function sosMessage(c, name = "") {
  const hi = name ? `${name}, I need help.` : "I need help.";
  if (!c) return `${hi} I don't feel safe right now. Please call me, or call 112.`;
  const t = c.capturedAt ? new Date(c.capturedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
  const acc = c.accuracy ? `, accurate to about ${Math.round(c.accuracy)} m` : "";
  return `${hi} I don't feel safe right now. My location${t ? ` at ${t}` : ""}: https://maps.google.com/?q=${c.lat.toFixed(6)},${c.lng.toFixed(6)}${acc}. Please call me, or call 112.`;
}

// "22.572600, 88.363900, accurate to about 12 m, recorded 2026-12-05T03:25:10.000Z by device GPS"
export function locationText(c) {
  if (!c) return "";
  let t = `${c.lat.toFixed(6)}, ${c.lng.toFixed(6)}`;
  if (c.method === "city") return `${t} (approximate town centre)`;
  if (c.accuracy) t += `, accurate to about ${Math.round(c.accuracy)} m`;
  if (c.capturedAt) t += `, recorded ${c.capturedAt}${c.method === "gps" ? " by device GPS" : ""}`;
  return t;
}

function facts(report, d) {
  const loc = d.coords ? `${locationText(d.coords)} (${mapsLink(d.coords)})${d.coords.fingerprint ? `; location record fingerprint (SHA-256): ${d.coords.fingerprint}` : ""}` : "";
  return (
    line("Date and time", [d.date, d.time].filter(Boolean).join(" ")) +
    line("Place", d.place) +
    line("Location coordinates", loc) +
    line("App or platform", (report.platformName && `${report.platformName}${report.service ? ` (${report.service.label})` : ""}`) || d.appName) +
    line("The person affected", d.affected) +
    line("Trip, order, profile or message reference", d.reference) +
    line("Person involved", d.otherPerson) +
    line("Witnesses", d.witnesses)
  );
}

function reviewLine(d) {
  if (d.reviewer === "lawyer") {
    return `This complaint was reviewed by ${d.lawyerName || "my lawyer"}${d.lawyerEnrolment ? ` (enrolment no. ${d.lawyerEnrolment})` : ""}.\n\n`;
  }
  return "";
}

export function drafts(report, d = {}) {
  const what = (d.whatHappened || "[Describe what happened, in your own words]").trim();
  // The person can untick laws or add their own; only the chosen ones go into the complaints.
  const chosen = d.laws || report.laws;
  const laws = chosen.map((l) => (l.custom ? l.title : `${l.ref}${l.old ? ` (earlier ${l.old})` : ""}: ${l.title}`)).join("\n");
  const ticket = d.ticket ? `My earlier report reference is ${d.ticket}.\n\n` : "";
  const name = d.yourName || "[Your name]";
  const contact = d.contact ? `Contact: ${d.contact}` : "[Your phone number and address]";
  const evidence = "I have kept the original screenshots and files, with SHA-256 fingerprints, and can share the evidence pack on request.";
  const subject = report.title;

  return {
    platform: {
      subject: `Safety report: ${subject}`,
      body: `${facts(report, d)}\nWhat happened:\n${what}\n\n${evidence}\n\nI request that you investigate, take action under your policies, and tell me the outcome.\n\n${name}`,
    },
    grievance: {
      subject: `Grievance: ${subject}${d.ticket ? ` (ref. ${d.ticket})` : ""}`,
      body: `Dear Grievance Officer,\n\nI am writing to escalate a complaint that has not been resolved.\n\n${ticket}${facts(report, d)}\nWhat happened:\n${what}\n\n${evidence}\n\nPlease acknowledge this grievance and tell me the action taken, within the time allowed under the rules that apply to your platform.\n\n${reviewLine(d)}Regards,\n${name}\n${contact}`,
    },
    authority: {
      subject: `Complaint: ${subject}`,
      body: `${facts(report, d)}\nWhat happened:\n${what}\n\n${laws ? `The facts above may relate to:\n${laws}\n\n` : ""}${evidence}\n\n${reviewLine(d)}${name}\n${contact}`,
    },
    police: {
      subject: `Complaint regarding ${subject.toLowerCase()}`,
      body: `To the Station House Officer,\n\nSubject: Complaint regarding ${subject.toLowerCase()}\n\n${facts(report, d)}\nWhat happened:\n${what}\n\n${laws ? `The facts above may relate to:\n${laws}\n\n` : ""}${evidence}\n\nI request that you register my complaint and take action as per law, and give me a copy of what is recorded.\n\n${reviewLine(d)}${name}\n${contact}\nDate: ${new Date().toISOString().slice(0, 10)}\n\nSignature: ____________________`,
    },
  };
}

/** A mailto: link with the draft filled in. Long bodies are trimmed for mail apps. */
export function mailtoLink(to, { subject, body }, max = 1800) {
  const b = body.length > max ? `${body.slice(0, max)}\n\n[Shortened: paste the full draft from Haq]` : body;
  return `mailto:${encodeURIComponent(to).replace(/%40/g, "@")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(b)}`;
}

/** Ready-made examples for testing and for showing how a report looks. */
export const EXAMPLES = [
  {
    id: "uber-driver", label: "Uber driver abused my mother",
    place: "app", platform: "uber", service: "rides", types: ["verbal"], victims: ["woman"],
    answers: { threat: true, public_place: true },
    details: { yourName: "Asha Verma", contact: "98xxxxxx10, Sector 21, Gurugram", date: "2026-12-01", time: "21:40", place: "Outside Galleria Market, DLF Phase 4, Gurugram", reference: "Uber trip ID 7f3a-21c9", otherPerson: "Driver Ramesh (as shown in the app), white Dzire HR 26 XX 1234", witnesses: "Security guard at Galleria gate", ticket: "Uber support ticket 449128", whatHappened: "When we asked the driver to follow the app route, he shouted obscene words at my mother, then stopped the car and said he would come to our house and 'teach us a lesson'. We got out and he drove off." },
  },
  {
    id: "instagram-teen", label: "Instagram harassment of a 15-year-old",
    place: "app", platform: "instagram", types: ["online", "sexual"], victims: ["child"],
    answers: { repeated: true, images: true },
    details: { yourName: "Parent of the child", contact: "98xxxxxx22", date: "2026-11-28", time: "", place: "Instagram direct messages", reference: "Profile instagram.com/fake.account.123", otherPerson: "Unknown person using several new accounts", witnesses: "", ticket: "", whatHappened: "An unknown account keeps sending my 15-year-old daughter sexual messages and asks for photos. He threatened to share an edited picture of her if she blocks him. He created new accounts after she blocked him." },
  },
  {
    id: "street-assault", label: "Street fight, man injured",
    place: "in_person", types: ["physical", "verbal"], victims: [],
    answers: { injury: true, serious_injury: true, public_place: true, threat: true },
    details: { yourName: "Imran Sheikh", contact: "98xxxxxx31", date: "2026-11-30", time: "19:15", place: "Near platform 3, Andheri station (west), Mumbai", reference: "", otherPerson: "Two men, around 25, one in a red jacket", witnesses: "Tea stall owner near platform 3", ticket: "", whatHappened: "Two men pushed me after I asked them not to smoke near my child. One punched me; I fell and fractured my wrist (X-ray at Cooper Hospital). They said they would find me again." },
  },
  {
    id: "trans-workplace", label: "Transgender person abused at work",
    place: "in_person", types: ["verbal", "physical"], victims: ["transgender"],
    answers: { repeated: true },
    details: { yourName: "Meera", contact: "98xxxxxx45", date: "2026-11-25", time: "11:00", place: "Office, 2nd floor, Salt Lake Sector V, Kolkata", reference: "", otherPerson: "Team supervisor", witnesses: "Two colleagues", ticket: "", whatHappened: "My supervisor mocks my identity in front of the team every week and last Monday pushed me out of the pantry, saying people like me should not use it." },
  },
  {
    id: "zomato-delivery", label: "Zomato delivery partner threatened me",
    place: "app", platform: "zomato", types: ["verbal"], victims: ["lgbtq"],
    answers: { threat: true },
    details: { yourName: "Rahul", contact: "98xxxxxx58", date: "2026-12-02", time: "22:05", place: "My building gate, Koramangala 5th Block, Bengaluru", reference: "Zomato order ID 51230987", otherPerson: "Delivery partner shown in the app as 'Suresh'", witnesses: "Building security", ticket: "Zomato chat reference 88213", whatHappened: "When my partner and I collected the order together, the delivery partner used slurs about us being gay and said he knew where we lived and would come back." },
  },
  {
    id: "linkedin-recruiter", label: "LinkedIn recruiter sent sexual messages",
    place: "app", platform: "linkedin", types: ["online", "sexual"], victims: ["woman"],
    answers: { repeated: true },
    details: { yourName: "Neha Kapoor", contact: "98xxxxxx71", date: "2026-11-20", time: "23:10", place: "LinkedIn messages", reference: "linkedin.com/in/fake-recruiter-xyz", otherPerson: "Person claiming to be a recruiter at a staffing firm", witnesses: "", ticket: "LinkedIn report 2291", whatHappened: "After I applied for a job, a 'recruiter' sent me sexual comments about my profile photo and asked to meet at a hotel for the 'interview'. He kept messaging after I said no." },
  },
  {
    id: "facebook-fake-profile", label: "Fake Facebook profile spreading lies",
    place: "app", platform: "facebook", types: ["online"], victims: ["anyone"],
    answers: { false_claims: true, repeated: true },
    details: { yourName: "Suresh Iyer", contact: "98xxxxxx83", date: "2026-11-18", time: "", place: "Facebook", reference: "facebook.com/profile-impersonating-me", otherPerson: "Unknown; profile uses my name and photos", witnesses: "Friends who received the messages", ticket: "", whatHappened: "Someone made a profile with my name and photos and is messaging my friends and customers that I cheat people. Several have stopped dealing with me." },
  },
  {
    id: "morphed-images", label: "Morphed photos of a woman shared online",
    place: "app", platform: "instagram", types: ["online", "sexual"], victims: ["woman"],
    answers: { images: true, threat: true },
    details: { yourName: "Ananya", contact: "98xxxxxx94", date: "2026-11-27", time: "08:00", place: "Instagram stories and DMs", reference: "instagram.com/anon.page.999", otherPerson: "Anonymous page", witnesses: "", ticket: "", whatHappened: "An anonymous page posted edited nude images made from my real photos and threatened to send them to my family unless I pay." },
  },
  {
    id: "school-bullying", label: "Child hit and bullied by older students",
    place: "in_person", types: ["physical", "verbal"], victims: ["child"],
    answers: { injury: true, repeated: true },
    details: { yourName: "Parent of the child", contact: "98xxxxxx05", date: "2026-11-24", time: "13:30", place: "School playground, Lucknow", reference: "", otherPerson: "Two students of Class 10", witnesses: "Class teacher was informed", ticket: "", whatHappened: "My 12-year-old son was pushed down and kicked by two senior students during lunch, and they call him names every day. He has bruises on his back." },
  },
  {
    id: "man-workplace", label: "Man sexually harassed by a colleague",
    place: "in_person", types: ["sexual", "verbal"], victims: ["anyone"],
    answers: { repeated: true },
    details: { yourName: "Arjun", contact: "98xxxxxx16", date: "2026-11-21", time: "18:45", place: "Office, Hinjewadi Phase 1, Pune", reference: "", otherPerson: "A senior colleague", witnesses: "A teammate saw one incident", ticket: "", whatHappened: "A senior colleague keeps touching me without consent and makes sexual comments in meetings. When I objected, he said he would ruin my appraisal." },
  },
  {
    id: "couple-attacked", label: "Gay couple attacked in a park",
    place: "in_person", types: ["physical", "verbal"], victims: ["lgbtq"],
    answers: { injury: true, public_place: true, threat: true },
    details: { yourName: "Vikram", contact: "98xxxxxx27", date: "2026-11-30", time: "20:00", place: "Lodhi Garden, gate 1, New Delhi", reference: "", otherPerson: "Group of four men", witnesses: "A jogger who called for help", ticket: "", whatHappened: "Four men shouted slurs at my partner and me for holding hands, then slapped and pushed us. They said they would beat us if they saw us again." },
  },
  {
    id: "elderly-neighbour", label: "Elderly man threatened by a neighbour",
    place: "in_person", types: ["verbal"], victims: ["other"], affected: "A 74-year-old man living alone",
    answers: { threat: true, restrained: true },
    details: { yourName: "Mohan Das", contact: "98xxxxxx38", date: "2026-11-26", time: "07:30", place: "Outside my house, Agartala", reference: "", otherPerson: "Neighbour in the next house", witnesses: "Milk vendor", ticket: "", whatHappened: "My neighbour blocked my gate with his car, abused me and said he would break my legs if I complain about the drain again." },
  },
  {
    id: "uber-eats", label: "Uber Eats order (shows India note)",
    place: "app", platform: "uber", service: "eats", types: ["verbal"], victims: ["anyone"],
    answers: {},
    details: { yourName: "Test", contact: "", date: "", time: "", place: "", reference: "", otherPerson: "", witnesses: "", ticket: "", whatHappened: "Testing what Haq shows for Uber Eats in India." },
  },
  {
    id: "rapido-touching", label: "Rapido captain touched a woman",
    place: "app", platform: "rapido", types: ["sexual"], victims: ["woman"],
    answers: { in_danger: false, repeated: true },
    details: { yourName: "Priya", contact: "98xxxxxx67", date: "2026-11-29", time: "18:30", place: "Town Hall to Electronics City, Bengaluru", reference: "Rapido ride ID RD1777", otherPerson: "Captain shown in the app as 'Kumar', bike KA 01 XX 4321", witnesses: "", ticket: "", whatHappened: "During the bike ride the captain kept touching my leg and made sexual remarks. After the ride he messaged me on WhatsApp several times." },
  },
];
