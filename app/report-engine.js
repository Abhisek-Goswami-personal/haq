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
//   victim:man | victim:woman | victim:child | victim:transgender
//   victim:group (with the people the group includes) | victim:unsaid | victim:lgbtq
//   q:<question id>                    each "yes" answer
//   platform:<id>, platform:intermediary, platform:ecommerce, platform:in_person

// "Who it happened to" is one choice (a man, a woman, a child, a transgender
// person, a group, or prefer not to say). A group also lists who it includes,
// any mix of men, women, children and transgender persons. "Targeted for being
// LGBTQ+" can be added to any choice. The result is the list of victim tokens.
export function victimsFrom(who, group = [], lgbtq = false) {
  const v = !who ? [] : who === "group" ? ["group", ...group] : [who];
  if (lgbtq) v.push("lgbtq");
  return [...new Set(v)];
}

// "A group of people: women, children; targeted for being LGBTQ+"
export function whoText(pack, victims = [], affected = "", tr = (x) => x) {
  const by = Object.fromEntries((pack.victims || []).map((v) => [v.id, v]));
  const lc = (x) => (/^[A-Z][a-z]/.test(x) ? x.charAt(0).toLowerCase() + x.slice(1) : x);
  const parts = [];
  if (victims.includes("group")) {
    const members = (pack.victims || []).filter((v) => v.group_label && victims.includes(v.id)).map((v) => lc(tr(v.group_label)));
    parts.push(tr(by.group.label) + (members.length ? `: ${members.join(", ")}` : ""));
  } else {
    const one = victims.find((x) => by[x] && !by[x].extra && x !== "group" && x !== "unsaid");
    if (one) parts.push(tr(by[one].label));
  }
  if (victims.includes("lgbtq") && by.lgbtq) parts.push(parts.length ? lc(tr(by.lgbtq.label)) : tr(by.lgbtq.label));
  const text = parts.join("; ");
  return affected ? (text ? `${text} (${affected})` : affected) : text;
}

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
 * Apps not in Haq's full list: find a typed name in the directory pack
 * (packs/directory/india.json), ignoring case, spaces and punctuation.
 */
const appKey = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
export function findApp(dir, name) {
  const k = appKey(name);
  if (!dir || !k) return null;
  return dir.apps.find((a) => [a.name, ...(a.aliases || [])].some((n) => appKey(n) === k)) || null;
}

/**
 * A platform built from the directory, or from one answer for an unknown app:
 * paid = "yes" (an order, ride, booking or service) or "no" (social, messaging).
 * Returns { pack } when Haq has a full pack, { platform, entry } otherwise, or
 * null when nothing is known yet. Rules stay empty: Haq doesn't guess an app's rules.
 */
export function directoryPlatform(dir, name, paid = null) {
  const entry = findApp(dir, name);
  if (entry && entry.pack) return { pack: entry.pack, entry };
  const kind = entry ? entry.kind : paid === "yes" ? "ecommerce" : paid === "no" ? "social" : null;
  if (!dir || !kind || !String(name || "").trim()) return null;
  const g = entry && entry.grievance;
  const gacList = (dir.sources || []).find((s) => /gac\.gov\.in/.test(s.url))?.url;
  const label = entry ? entry.name : String(name).trim();
  return {
    entry,
    platform: {
      id: "other", name: label, short_name: label, directory: true, known: Boolean(entry),
      category: entry ? entry.category : kind === "ecommerce" ? "Paid service" : "Social media or messaging",
      intermediary: kind === "social", ecommerce: kind === "ecommerce", in_person: Boolean(entry && entry.in_person),
      version: dir.version, status: dir.status, review: dir.review, rules: [],
      report: { steps: dir.steps, url: entry ? entry.url : null },
      grievance: g
        ? { text: dir.grievance_text, email: g.email || null, url: g.url || entry.url, email_note: g.source === gacList ? dir.grievance_gac_note : g.source ? "From the company's own grievance page." : null }
        : { text: dir.grievance_find, email: null, url: entry ? entry.url : null },
    },
  };
}

/**
 * Words in what the person typed can point to answers they haven't given yet,
 * and so to more laws. Runs on the device; nothing is decided for the person.
 * A word ending in "=" must stand alone; other words match the start of a word
 * (English, Spanish, French, German; accents optional) or anywhere (Hindi,
 * Bengali). Returns [{facts, words, laws}].
 */
// Lowercase, without accents, so "agresión" and "agresion" match the same word.
// Hindi and Bengali are unchanged: only Latin accent marks are removed.
const fold = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘]/g, "'").toLowerCase();

export function textSuggestions(pack, input, text = "") {
  const low = ` ${fold(text).replace(/\s+/g, " ")} `;
  if (!low.trim() || !pack.text_hints) return [];
  const tokens = tokensFor(input);
  const have = new Set(pack.laws.filter((l) => matches(l.when, tokens)).map((l) => l.ref));
  const found = (w) => {
    if (w.endsWith("~")) w = w.slice(0, -1);
    const exact = w.endsWith("=");
    const word = fold(exact ? w.slice(0, -1) : w);
    if (!/^[a-z0-9ß '()-]+$/.test(word)) return low.includes(word);
    const re = new RegExp(`(^|[^a-z0-9ß])${word.replace(/[\\^$.*+?()[\]{}|-]/g, "\\$&")}${exact ? "(?![a-z0-9ß])" : ""}`);
    // "he did not hit me", "nobody touched me": a word right after a "not" is not an answer ("never stops following" still is).
    const m = re.exec(low);
    return !!m && !/(?:^|[^a-z])(?:not|never|nobody|no one|didn't|didnt|doesn't|don't|wasn't|isn't|nahi|nahin)\s+(?!stop)(?:[a-z']+\s+){0,2}$/.test(low.slice(0, m.index + m[1].length));
  };
  // Look at every matched word together (a knife and a slap together point to
  // BNS 118), then credit each new law to the words whose answer it relies on.
  // A loose word (marked "~", such as "online" or "whatsapp") is not enough by itself: it counts only next to a
  // firm word about what happened, or when two loose words of the same answer appear ("online order" suggests nothing).
  const loose = (w) => w.endsWith("~");
  const firm = pack.text_hints.some((h) => h.facts.join() !== "q:public_place" && h.words.some((w) => !loose(w) && found(w))); // a place name says where, not what happened
  const hits = pack.text_hints
    .filter((h) => !h.facts.every((f) => tokens.has(f)))
    .map((h) => ({ facts: h.facts, words: h.words.filter(found) }))
    .filter((h) => h.words.length && (firm || h.words.some((w) => !loose(w)) || h.words.length > 1));
  const all = new Set([...tokens, ...hits.flatMap((h) => h.facts)]);
  const out = hits.map((h) => ({ facts: h.facts, words: h.words.map((w) => w.replace(/[=~]+$/, "").trim()), laws: [] }));
  for (const l of pack.laws) {
    if (have.has(l.ref) || !matches(l.when, all)) continue;
    const pick = (list) => out.find((x) => x.facts.some((f) => (list || []).includes(f) && !tokens.has(f)));
    const h = pick(l.when.all) || pick(l.when.any) || out[0];
    h.laws.push(l);
  }
  return out.filter((h) => h.laws.length);
  return out;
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
  // A person who works on the app (delivery partner, driver, professional)
  // gets the partner routes; consumer-only routes and deadlines don't apply.
  const worker = Boolean(svc && svc.worker && !svcUnavailable);
  if (worker) tokens.add("platform:worker");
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
        route.steps = (svc && svc.report && svc.report.steps) || activePlatform.report.steps;
        route.url = (svc && svc.report && svc.report.url) || activePlatform.report.url;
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
        route.action = g.email ? "email" : g.url ? "portal" : "info";
        route.deadline = worker ? null : activePlatform.intermediary ? base.deadline_intermediary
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
    service: svc ? { id: svcId, label: svc.label, available: !svcUnavailable, note: svc.note || null, worker } : null,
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
// Other languages put the location link on its own line, so no punctuation sticks to it.
const SOS_TEXT = {
  hi: { help: "मुझे मदद चाहिए।", unsafe: "मुझे अभी सुरक्षित महसूस नहीं हो रहा।", loc: "मेरी लोकेशन", at: (t) => `समय ${t}`, acc: (m) => `लगभग ${m} मीटर तक सटीक`, call: "कृपया मुझे कॉल करें, या 112 पर कॉल करें।" },
  bn: { help: "আমার সাহায্য দরকার।", unsafe: "আমি এখন নিরাপদ বোধ করছি না।", loc: "আমার অবস্থান", at: (t) => `সময় ${t}`, acc: (m) => `প্রায় ${m} মিটার পর্যন্ত নির্ভুল`, call: "দয়া করে আমাকে ফোন করুন, বা 112-এ ফোন করুন।" },
  es: { help: "Necesito ayuda.", unsafe: "No me siento a salvo ahora mismo.", loc: "Mi ubicación", at: (t) => `a las ${t}`, acc: (m) => `precisión de unos ${m} m`, call: "Llámame, por favor, o llama al 112." },
  fr: { help: "J'ai besoin d'aide.", unsafe: "Je ne me sens pas en sécurité en ce moment.", loc: "Ma position", at: (t) => `à ${t}`, acc: (m) => `précise à environ ${m} m`, call: "Appelle-moi, s'il te plaît, ou appelle le 112." },
  de: { help: "Ich brauche Hilfe.", unsafe: "Ich fühle mich gerade nicht sicher.", loc: "Mein Standort", at: (t) => `um ${t}`, acc: (m) => `auf etwa ${m} m genau`, call: "Bitte ruf mich an oder wähl die 112." },
  mr: { help: "मला मदत हवी आहे.", unsafe: "मला आत्ता सुरक्षित वाटत नाही.", loc: "माझे लोकेशन", at: (t) => `${t} वाजता`, acc: (m) => `सुमारे ${m} m पर्यंत अचूक`, call: "कृपया मला कॉल करा, किंवा 112 वर कॉल करा." },
  ur: { help: "مجھے مدد چاہیے۔", unsafe: "میں ابھی محفوظ محسوس نہیں کر رہا/رہی۔", loc: "میری لوکیشن", at: (t) => `${t} بجے`, acc: (m) => `تقریباً ${m} میٹر تک درست`, call: "براہ کرم مجھے کال کریں، یا 112 پر کال کریں۔" },
  te: { help: "నాకు సహాయం కావాలి.", unsafe: "ప్రస్తుతం నేను సురక్షితంగా లేను.", loc: "నా లొకేషన్", at: (t) => `${t} కు`, acc: (m) => `సుమారు ${m} మీటర్ల కచ్చితత్వంతో`, call: "దయచేసి నాకు కాల్ చేయండి, లేదా 112 కు కాల్ చేయండి." },
  ta: { help: "எனக்கு உதவி தேவை.", unsafe: "நான் இப்போது பாதுகாப்பாக உணரவில்லை.", loc: "என் இருப்பிடம்", at: (t) => `நேரம் ${t}`, acc: (m) => `சுமார் ${m} m வரை துல்லியம்`, call: "தயவுசெய்து என்னை அழையுங்கள், அல்லது 112-ஐ அழையுங்கள்." },
  ml: { help: "എനിക്ക് സഹായം വേണം.", unsafe: "എനിക്ക് ഇപ്പോൾ സുരക്ഷിതത്വം തോന്നുന്നില്ല.", loc: "എന്റെ ലൊക്കേഷൻ", at: (t) => `${t}-ന്`, acc: (m) => `ഏകദേശം ${m} മീറ്റർ വരെ കൃത്യത`, call: "ദയവായി എന്നെ വിളിക്കൂ, അല്ലെങ്കിൽ 112-ൽ വിളിക്കൂ." },
  kn: { help: "ನನಗೆ ಸಹಾಯ ಬೇಕು.", unsafe: "ನಾನು ಈಗ ಸುರಕ್ಷಿತವಾಗಿಲ್ಲ ಎನಿಸುತ್ತಿದೆ.", loc: "ನನ್ನ ಸ್ಥಳ", at: (t) => `${t} ಕ್ಕೆ`, acc: (m) => `ಸುಮಾರು ${m} m ವರೆಗೆ ನಿಖರ`, call: "ದಯವಿಟ್ಟು ನನಗೆ ಕರೆ ಮಾಡಿ, ಅಥವಾ 112 ಗೆ ಕರೆ ಮಾಡಿ." },
};

export function sosMessage(c, name = "", lang = "en") {
  const L = SOS_TEXT[lang];
  if (L) {
    const head = `${name ? `${name}, ` : ""}${L.help} ${L.unsafe}`;
    if (!c) return `${head}\n${L.call}`;
    const t = c.capturedAt ? new Date(c.capturedAt).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }) : "";
    const extra = [t && L.at(t), c.accuracy && L.acc(Math.round(c.accuracy))].filter(Boolean).join(", ");
    return `${head}\n${L.loc}${extra ? ` (${extra})` : ""}:\nhttps://maps.google.com/?q=${c.lat.toFixed(6)},${c.lng.toFixed(6)}\n${L.call}`;
  }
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
// The FIR form, filled in by the informant, under Section 173 of the
// Bharatiya Nagarik Suraksha Sanhita, 2023. It follows the numbered items of the
// standard FIR form (NCRB Integrated Investigation Form-I) so the police can copy
// it straight across. The police register the FIR: items only they fill in are
// left blank and marked. Page 2 has the request, the person's rights and the
// steps to report online. Labels show English plus Hindi or Bengali when chosen.
const escH = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const FL = {
  title: ["FIRST INFORMATION REPORT", "प्रथम सूचना रिपोर्ट", "প্রাথমিক তথ্য রিপোর্ট"],
  under: ["(Under Section 173 B.N.S.S.)", "(भा.ना.सु.सं. की धारा 173 के तहत)", "(ভা.না.সু.স.-এর ধারা 173 অনুযায়ী)"],
  draft: ["Informant's draft: filled in by the informant for the police to register. It becomes an FIR only when the police register it.", "सूचनाकर्ता का मसौदा: पुलिस के दर्ज करने के लिए सूचनाकर्ता ने भरा। पुलिस के दर्ज करने पर ही यह FIR बनता है।", "তথ্যদাতার খসড়া: পুলিশের নথিভুক্ত করার জন্য তথ্যদাতা পূরণ করেছেন। পুলিশ নথিভুক্ত করলেই এটি FIR হয়।"],
  police: ["For police", "पुलिस भरेगी", "পুলিশ পূরণ করবে"],
  i1: ["District / P.S. / Year / FIR No. / Date", "ज़िला / थाना / वर्ष / FIR सं. / तारीख", "জেলা / থানা / বছর / FIR নং / তারিখ"],
  i2: ["Acts and Sections", "अधिनियम और धाराएँ", "আইন ও ধারা"],
  i3a: ["(a) Occurrence of offence: day, date and time", "(क) अपराध की घटना: दिन, तारीख और समय", "(ক) অপরাধের ঘটনা: দিন, তারিখ ও সময়"],
  i3b: ["(b) Information received at P.S.: date and time", "(ख) थाने में सूचना मिली: तारीख और समय", "(খ) থানায় তথ্য পাওয়া: তারিখ ও সময়"],
  i3c: ["(c) General Diary reference: entry no. and time", "(ग) जनरल डायरी संदर्भ: प्रविष्टि सं. और समय", "(গ) জেনারেল ডায়েরি: এন্ট্রি নং ও সময়"],
  i4: ["Type of information", "सूचना का प्रकार", "তথ্যের ধরন"],
  written: ["Written", "लिखित", "লিখিত"],
  i5a: ["(a) Direction and distance from P.S., beat no.", "(क) थाने से दिशा और दूरी, बीट सं.", "(ক) থানা থেকে দিক ও দূরত্ব, বিট নং"],
  i5b: ["(b) Address of the place of occurrence", "(ख) घटनास्थल का पता", "(খ) ঘটনাস্থলের ঠিকানা"],
  i5c: ["(c) If outside the limits of this P.S.: name of that P.S. and district (Zero FIR)", "(ग) अगर इस थाने की सीमा से बाहर: उस थाने और ज़िले का नाम (ज़ीरो FIR)", "(গ) এই থানার এলাকার বাইরে হলে: সেই থানা ও জেলার নাম (জিরো FIR)"],
  i6: ["Complainant / Informant", "शिकायतकर्ता / सूचनाकर्ता", "অভিযোগকারী / তথ্যদাতা"],
  name: ["(a) Name", "(क) नाम", "(ক) নাম"],
  rel: ["(b) Father's / husband's name", "(ख) पिता / पति का नाम", "(খ) বাবা / স্বামীর নাম"],
  dob: ["(c) Date / year of birth", "(ग) जन्म तिथि / वर्ष", "(গ) জন্ম তারিখ / বছর"],
  nat: ["(d) Nationality", "(घ) राष्ट्रीयता", "(ঘ) জাতীয়তা"],
  id: ["(e) Identity document (optional)", "(ङ) पहचान पत्र (वैकल्पिक)", "(ঙ) পরিচয়পত্র (ঐচ্ছিক)"],
  occ: ["(f) Occupation", "(च) व्यवसाय", "(চ) পেশা"],
  addr: ["(g) Address", "(छ) पता", "(ছ) ঠিকানা"],
  phone: ["(h) Phone / mobile", "(ज) फ़ोन / मोबाइल", "(জ) ফোন / মোবাইল"],
  i7: ["Details of known / suspected / unknown accused, with full particulars", "ज्ञात / संदिग्ध / अज्ञात आरोपी का पूरा विवरण", "পরিচিত / সন্দেহভাজন / অজানা অভিযুক্তের পূর্ণ বিবরণ"],
  i8: ["Reasons for delay in reporting by the complainant / informant", "शिकायतकर्ता / सूचनाकर्ता द्वारा देर से रिपोर्ट करने के कारण", "অভিযোগকারী / তথ্যদাতার দেরিতে জানানোর কারণ"],
  i9: ["Particulars of properties stolen / involved", "चोरी हुई / शामिल संपत्ति का विवरण", "চুরি যাওয়া / জড়িত সম্পত্তির বিবরণ"],
  i10: ["Total value of property (in ₹)", "संपत्ति का कुल मूल्य (₹ में)", "সম্পত্তির মোট মূল্য (₹)"],
  i11: ["Inquest report / U.D. case no., if any", "मृत्यु समीक्षा रिपोर्ट / यू.डी. केस सं., यदि कोई हो", "সুরতহাল রিপোর্ট / ইউ.ডি. কেস নং, যদি থাকে"],
  i12: ["First Information contents", "प्रथम सूचना की विषय-वस्तु", "প্রাথমিক তথ্যের বিষয়বস্তু"],
  i13: ["Action taken", "की गई कार्रवाई", "গৃহীত ব্যবস্থা"],
  i14: ["Signature / thumb impression of the complainant / informant", "शिकायतकर्ता / सूचनाकर्ता के हस्ताक्षर / अँगूठे का निशान", "অভিযোগকারী / তথ্যদাতার স্বাক্ষর / টিপছাপ"],
  officer: ["Signature, name and rank of the officer in charge", "थाना प्रभारी के हस्ताक्षर, नाम और पद", "থানার ভারপ্রাপ্ত আধিকারিকের স্বাক্ষর, নাম ও পদ"],
  i15: ["Date and time of dispatch to the court", "अदालत को भेजने की तारीख और समय", "আদালতে পাঠানোর তারিখ ও সময়"],
  laws_note: ["Suggested by the informant; the police decide the sections.", "सूचनाकर्ता का सुझाव; धाराएँ पुलिस तय करेगी।", "তথ্যদাতার পরামর্শ; ধারা পুলিশ ঠিক করবে।"],
};
// Page 2 of the FIR information: the request stays in English (for the police)
// with the chosen language under it; the rights and steps are in the chosen language.
const P2 = {
  req_h: ["Request to the officer in charge", "थाना प्रभारी से अनुरोध", "থানার ভারপ্রাপ্ত আধিকারিকের কাছে অনুরোধ"],
  req: [
    "I give this information under Section 173(1) of the Bharatiya Nagarik Suraksha Sanhita, 2023, and request that it be registered as an FIR. If the place of occurrence is outside this police station's limits, please register it as a Zero FIR and transfer it to the police station concerned. Please give me a copy of the information as recorded, free of cost, as Section 173(2) requires.",
    "मैं यह सूचना भारतीय नागरिक सुरक्षा संहिता, 2023 की धारा 173(1) के तहत दे रहा/रही हूँ और अनुरोध करता/करती हूँ कि इसे FIR के रूप में दर्ज किया जाए। अगर घटना की जगह इस थाने की सीमा से बाहर है, तो कृपया इसे ज़ीरो FIR के रूप में दर्ज करके संबंधित थाने को भेज दें। धारा 173(2) के अनुसार, कृपया दर्ज की गई सूचना की एक कॉपी मुझे मुफ़्त दें।",
    "আমি এই তথ্য ভারতীয় নাগরিক সুরক্ষা সংহিতা, 2023-এর ধারা 173(1) অনুযায়ী দিচ্ছি এবং অনুরোধ করছি যে এটি FIR হিসেবে নথিভুক্ত করা হোক। ঘটনার জায়গা এই থানার এলাকার বাইরে হলে, দয়া করে এটি জিরো FIR হিসেবে নথিভুক্ত করে সংশ্লিষ্ট থানায় পাঠিয়ে দিন। ধারা 173(2) অনুযায়ী, নথিভুক্ত তথ্যের একটি কপি আমাকে বিনামূল্যে দিন।",
  ],
  woman: [
    "The information concerns a sexual offence against a woman. I request that it be recorded by a woman police officer, as the proviso to Section 173(1) requires.",
    "यह सूचना एक महिला के ख़िलाफ़ यौन अपराध के बारे में है। धारा 173(1) के परंतुक के अनुसार, कृपया इसे महिला पुलिस अधिकारी दर्ज करें।",
    "এই তথ্য একজন মহিলার বিরুদ্ধে যৌন অপরাধ সম্পর্কে। ধারা 173(1)-এর শর্ত অনুযায়ী, দয়া করে একজন মহিলা পুলিশ আধিকারিক এটি নথিভুক্ত করুন।",
  ],
  rights_h: ["Your rights (keep this page)", "आपके अधिकार (यह पन्ना अपने पास रखें)", "আপনার অধিকার (এই পাতাটি নিজের কাছে রাখুন)"],
  rights: [
    [
      'You can give this at <b>any police station</b>, even if it happened somewhere else (Section 173(1), BNSS: a "Zero FIR").',
      "The police must give you a <b>copy free of cost</b> (Section 173(2)).",
      "For a sexual offence against a woman, a <b>woman police officer</b> should record it.",
      "If the police refuse, send the substance of this information <b>in writing, by post, to the Superintendent of Police</b> (Section 173(4)). If that fails, you can apply to the Magistrate.",
      "In danger right now: call <b>112</b>. Free legal aid: <b>15100</b>.",
    ],
    [
      "आप यह <b>किसी भी थाने</b> में दे सकते हैं, भले घटना कहीं और हुई हो (BNSS धारा 173(1): \"ज़ीरो FIR\")।",
      "पुलिस को आपको इसकी <b>मुफ़्त कॉपी</b> देनी होगी (धारा 173(2))।",
      "महिला के ख़िलाफ़ यौन अपराध की सूचना <b>महिला पुलिस अधिकारी</b> दर्ज करें।",
      "अगर पुलिस मना करे, तो यह सूचना <b>लिखकर, डाक से, पुलिस अधीक्षक (SP)</b> को भेजें (धारा 173(4))। फिर भी कुछ न हो, तो आप मजिस्ट्रेट के पास अर्ज़ी दे सकते हैं।",
      "अभी ख़तरे में हैं: <b>112</b> पर कॉल करें। मुफ़्त कानूनी मदद: <b>15100</b>।",
    ],
    [
      "আপনি এটি <b>যে কোনও থানায়</b> দিতে পারেন, ঘটনা অন্য কোথাও ঘটলেও (BNSS ধারা 173(1): \"জিরো FIR\")।",
      "পুলিশকে আপনাকে এর <b>বিনামূল্যে কপি</b> দিতে হবে (ধারা 173(2))।",
      "মহিলার বিরুদ্ধে যৌন অপরাধের তথ্য একজন <b>মহিলা পুলিশ আধিকারিক</b> নথিভুক্ত করবেন।",
      "পুলিশ রাজি না হলে, এই তথ্য <b>লিখে, ডাকে, পুলিশ সুপার (SP)-এর</b> কাছে পাঠান (ধারা 173(4))। তাতেও কাজ না হলে ম্যাজিস্ট্রেটের কাছে আবেদন করতে পারেন।",
      "এখনই বিপদে থাকলে: <b>112</b>-এ ফোন করুন। বিনামূল্যে আইনি সাহায্য: <b>15100</b>।",
    ],
  ],
  online_h: ["Report it online (digital FIR)", "ऑनलाइन शिकायत (डिजिटल FIR)", "অনলাইনে অভিযোগ (ডিজিটাল FIR)"],
  online: [
    [
      "Online abuse, threats, morphed photos or money fraud: report on <b>cybercrime.gov.in</b>. For money fraud, call <b>1930</b> at once.",
      "Anything else: open <b>digitalpolice.gov.in</b>, choose your state, and use the state police citizen portal to file a complaint. Attach this form or copy its details.",
      "Note the complaint number they give you.",
      "Within <b>three days</b>, go to the police station and <b>sign</b> the information. The law needs your signature for information given electronically (Section 173(1)(ii), BNSS).",
      "Ask for your free copy of the FIR. Many state portals also let you check the status and download the FIR.",
    ],
    [
      "ऑनलाइन गाली-गलौज, धमकी, बदली हुई (मॉर्फ़्ड) फ़ोटो या पैसों की ठगी: <b>cybercrime.gov.in</b> पर शिकायत करें। पैसों की ठगी में तुरंत <b>1930</b> पर कॉल करें।",
      "बाकी सब के लिए: <b>digitalpolice.gov.in</b> खोलें, अपना राज्य चुनें, और राज्य पुलिस के नागरिक पोर्टल पर शिकायत करें। यह फ़ॉर्म लगाएँ या इसकी जानकारी कॉपी करें।",
      "जो शिकायत नंबर मिले, उसे लिख लें।",
      "<b>तीन दिन</b> के अंदर थाने जाकर सूचना पर <b>हस्ताक्षर</b> करें। ऑनलाइन दी गई सूचना पर कानून आपका हस्ताक्षर माँगता है (BNSS धारा 173(1)(ii))।",
      "FIR की मुफ़्त कॉपी माँगें। कई राज्य पोर्टल पर आप स्थिति देख सकते हैं और FIR डाउनलोड कर सकते हैं।",
    ],
    [
      "অনলাইনে গালিগালাজ, হুমকি, বিকৃত (মর্ফড) ছবি বা টাকার প্রতারণা: <b>cybercrime.gov.in</b>-এ অভিযোগ করুন। টাকার প্রতারণায় সঙ্গে সঙ্গে <b>1930</b>-এ ফোন করুন।",
      "বাকি সবকিছুর জন্য: <b>digitalpolice.gov.in</b> খুলুন, আপনার রাজ্য বাছুন, আর রাজ্য পুলিশের নাগরিক পোর্টালে অভিযোগ করুন। এই ফর্মটি যোগ করুন বা এর তথ্য কপি করুন।",
      "যে অভিযোগ নম্বর পান, তা লিখে রাখুন।",
      "<b>তিন দিনের</b> মধ্যে থানায় গিয়ে তথ্যে <b>সই</b> করুন। অনলাইনে দেওয়া তথ্যে আইন আপনার সই চায় (BNSS ধারা 173(1)(ii))।",
      "FIR-এর বিনামূল্যে কপি চান। অনেক রাজ্যের পোর্টালে অবস্থা দেখা আর FIR ডাউনলোড করা যায়।",
    ],
  ],
  foot: [
    "Prepared by the informant with Haq. Legal information as per law, not legal advice.",
    "सूचनाकर्ता ने हक़ की मदद से तैयार किया। कानून के अनुसार जानकारी, कानूनी सलाह नहीं।",
    "তথ্যদাতা হক-এর সাহায্যে তৈরি করেছেন। আইন অনুযায়ী তথ্য, আইনি পরামর্শ নয়।",
  ],
};
const LI = { en: 0, hi: 1, bn: 2 };
export function firInformation(f = {}, now = new Date(), lang = "en") {
  const k = LI[lang] ?? 0;
  const L = (key) => (k ? `${FL[key][0]} <span class="loc">/ ${FL[key][k]}</span>` : FL[key][0]);
  const blank = (v, n = 26) => (v ? escH(v) : `<span class="line">${"&nbsp;".repeat(n)}</span>`);
  const P = `<span class="police">${L("police")}</span>`;
  const i = f.informant || {};
  const o = f.occurrence || {};
  const laws = (f.laws || []).filter(Boolean);
  const day = o.date ? new Date(`${o.date}T00:00`).toLocaleDateString("en-IN", { weekday: "long" }) : "";
  const place = [o.place, o.coords && `GPS ${locationText(o.coords)}`, o.coords && mapsLink(o.coords)].filter(Boolean).map(escH).join("<br>");
  const r = (n, label, v) => `<tr><td class="n">${n}</td><th>${label}</th><td>${v}</td></tr>`;
  return `<div class="fir">
  <p class="draft">${L("draft")}</p>
  <h1>${L("title")}</h1><p class="under">${L("under")}</p>
  <table>
    ${r("1.", L("i1"), P)}
    ${r("2.", L("i2"), laws.length ? `${laws.map(escH).join("<br>")}<br><span class="small">${L("laws_note")}</span>` : P)}
    ${r("3.", L("i3a"), `${day ? escH(day) + ", " : ""}${blank(o.date, 14)} &nbsp; ${blank(o.time, 10)}`)}
    ${r("", L("i3b"), P)}
    ${r("", L("i3c"), P)}
    ${r("4.", L("i4"), L("written"))}
    ${r("5.", L("i5a"), P)}
    ${r("", L("i5b"), place || `${blank("", 40)}<br>${blank("", 40)}`)}
    ${r("", L("i5c"), blank(f.outsidePs, 30))}
    ${r("6.", L("i6"), `${L("name")}: ${blank(i.name)}<br>${L("rel")}: ${blank(i.relation)}<br>${L("dob")}: ${blank(i.dob, 12)}<br>${L("nat")}: ${blank(i.nationality || "Indian", 10)}<br>${L("id")}: ${blank("", 18)}<br>${L("occ")}: ${blank(i.occupation)}<br>${L("addr")}: ${blank(i.address, 36)}<br>${L("phone")}: ${blank(i.phone, 14)}`)}
    ${r("7.", L("i7"), f.accused ? escH(f.accused) : `${blank("", 40)}<br>${blank("", 40)}`)}
    ${r("8.", L("i8"), f.delay ? escH(f.delay) : blank("", 40))}
    ${r("9.", L("i9"), f.property ? escH(f.property) : blank("", 40))}
    ${r("10.", L("i10"), blank(f.value, 14))}
    ${r("11.", L("i11"), P)}
  </table>
  <h2>12. ${L("i12")}</h2>
  ${f.what ? `<p class="pre">${escH(f.what)}</p>` : `<p class="lines">${"<span></span>".repeat(10)}</p>`}
  <table>${r("13.", L("i13"), P)}</table>
  <table class="sign"><tr><td>14. ${L("i14")}<br><br>${blank("", 30)}<br>${blank(now.toLocaleDateString("en-IN"), 12)}</td><td>${L("officer")}<br><br>${blank("", 30)}</td></tr></table>
  <table>${r("15.", L("i15"), P)}</table>
  <div class="page2">
  <h2>${P2.req_h[0]}${k ? ` <span class="loc">/ ${P2.req_h[k]}</span>` : ""}</h2>
  <p>${P2.req[0]}</p>${k ? `<p>${P2.req[k]}</p>` : ""}
  ${f.womanSexual ? `<p>${P2.woman[0]}</p>${k ? `<p>${P2.woman[k]}</p>` : ""}` : ""}
  <div class="rights"><h2>${P2.rights_h[k]}</h2><ul>${P2.rights[k].map((x) => `<li>${x}</li>`).join("")}</ul>
  <h2>${P2.online_h[k]}</h2><ol>${P2.online[k].map((x) => `<li>${x}</li>`).join("")}</ol>
  <p class="small">${P2.foot[k]}</p></div></div>
</div>`;
}

export const EXAMPLES = [
  {
    id: "zepto-partner", label: "Customer slapped a Zepto delivery partner",
    place: "app", platform: "zepto", service: "partner", types: ["physical", "verbal"], victims: ["man"],
    answers: { injury: true, threat: true },
    details: { yourName: "<your name>", contact: "<your phone number>", date: "2026-12-03", time: "20:50", place: "Gate 2, Tower B, Sector 62, Noida", reference: "Zepto order ID 7731045", otherPerson: "Customer at flat 1204 (name shown in the app: <name in the app>)", witnesses: "Building guard at gate 2", ticket: "Zepto partner ticket 30219", whatHappened: "The order was four minutes late. The customer shouted abuses at me, slapped me and pushed me against the gate. My lip was bleeding. He said he would have me beaten if I came to the building again." },
  },
  {
    id: "urbancompany-pro", label: "Customer harassed an Urban Company beautician",
    place: "app", platform: "urbancompany", service: "partner", types: ["sexual", "verbal"], victims: ["woman"],
    answers: { repeated: true },
    details: { yourName: "<your name>", contact: "<your phone number>", date: "2026-11-29", time: "16:30", place: "Customer's flat, Salt Lake Sector 2, Kolkata", reference: "Urban Company booking ID UC-5582190", otherPerson: "Man who made the booking", witnesses: "", ticket: "Urban Company partner ticket 77410", whatHappened: "During a salon booking at home, the man who booked made sexual comments and touched my waist. Since then he keeps calling and messaging my personal number asking to meet, even after I told him to stop." },
  },
  {
    id: "uber-driver", label: "Uber driver abused my mother",
    place: "app", platform: "uber", service: "rides", types: ["verbal"], victims: ["woman"],
    answers: { threat: true, public_place: true },
    details: { yourName: "<your name>", contact: "<your phone number>, <your address>", date: "2026-12-01", time: "21:40", place: "Outside Galleria Market, DLF Phase 4, Gurugram", reference: "Uber trip ID 7f3a-21c9", otherPerson: "Driver <name in the app>, white car <vehicle number>", witnesses: "Security guard at Galleria gate", ticket: "Uber support ticket 449128", whatHappened: "When we asked the driver to follow the app route, he shouted obscene words at my mother, then stopped the car and said he would come to our house and 'teach us a lesson'. We got out and he drove off." },
  },
  {
    id: "instagram-teen", label: "Instagram harassment of a 15-year-old",
    place: "app", platform: "instagram", types: ["online", "sexual"], victims: ["child"],
    answers: { repeated: true, images: true },
    details: { yourName: "<your name> (parent of the child)", contact: "<your phone number>", date: "2026-11-28", time: "", place: "Instagram direct messages", reference: "Profile instagram.com/fake.account.123", otherPerson: "Unknown person using several new accounts", witnesses: "", ticket: "", whatHappened: "An unknown account keeps sending my 15-year-old daughter sexual messages and asks for photos. He threatened to share an edited picture of her if she blocks him. He created new accounts after she blocked him." },
  },
  {
    id: "street-assault", label: "Street fight, man injured",
    place: "in_person", types: ["physical", "verbal"], victims: ["man"],
    answers: { injury: true, serious_injury: true, public_place: true, threat: true },
    details: { yourName: "<your name>", contact: "<your phone number>", date: "2026-11-30", time: "19:15", place: "Near platform 3, Andheri station (west), Mumbai", reference: "", otherPerson: "Two men, around 25, one in a red jacket", witnesses: "Tea stall owner near platform 3", ticket: "", whatHappened: "Two men pushed me after I asked them not to smoke near my child. One punched me; I fell and fractured my wrist (X-ray at Cooper Hospital). They said they would find me again." },
  },
  {
    id: "trans-workplace", label: "Transgender person abused at work",
    place: "in_person", types: ["verbal", "physical"], victims: ["transgender"],
    answers: { repeated: true },
    details: { yourName: "<your name>", contact: "<your phone number>", date: "2026-11-25", time: "11:00", place: "Office, 2nd floor, Salt Lake Sector V, Kolkata", reference: "", otherPerson: "Team supervisor", witnesses: "Two colleagues", ticket: "", whatHappened: "My supervisor mocks my identity in front of the team every week and last Monday pushed me out of the pantry, saying people like me should not use it." },
  },
  {
    id: "zomato-delivery", label: "Zomato delivery partner threatened me",
    place: "app", platform: "zomato", types: ["verbal"], victims: ["man", "lgbtq"],
    answers: { threat: true },
    details: { yourName: "<your name>", contact: "<your phone number>", date: "2026-12-02", time: "22:05", place: "My building gate, Koramangala 5th Block, Bengaluru", reference: "Zomato order ID 51230987", otherPerson: "Delivery partner shown in the app as <name in the app>", witnesses: "Building security", ticket: "Zomato chat reference 88213", whatHappened: "When my partner and I collected the order together, the delivery partner used slurs about us being gay and said he knew where we lived and would come back." },
  },
  {
    id: "linkedin-recruiter", label: "LinkedIn recruiter sent sexual messages",
    place: "app", platform: "linkedin", types: ["online", "sexual"], victims: ["woman"],
    answers: { repeated: true },
    details: { yourName: "<your name>", contact: "<your phone number>", date: "2026-11-20", time: "23:10", place: "LinkedIn messages", reference: "linkedin.com/in/fake-recruiter-xyz", otherPerson: "Person claiming to be a recruiter at a staffing firm", witnesses: "", ticket: "LinkedIn report 2291", whatHappened: "After I applied for a job, a 'recruiter' sent me sexual comments about my profile photo and asked to meet at a hotel for the 'interview'. He kept messaging after I said no." },
  },
  {
    id: "facebook-fake-profile", label: "Fake Facebook profile spreading lies",
    place: "app", platform: "facebook", types: ["online"], victims: ["man"],
    answers: { false_claims: true, repeated: true },
    details: { yourName: "<your name>", contact: "<your phone number>", date: "2026-11-18", time: "", place: "Facebook", reference: "facebook.com/profile-impersonating-me", otherPerson: "Unknown; profile uses my name and photos", witnesses: "Friends who received the messages", ticket: "", whatHappened: "Someone made a profile with my name and photos and is messaging my friends and customers that I cheat people. Several have stopped dealing with me." },
  },
  {
    id: "morphed-images", label: "Morphed photos of a woman shared online",
    place: "app", platform: "instagram", types: ["online", "sexual"], victims: ["woman"],
    answers: { images: true, threat: true },
    details: { yourName: "<your name>", contact: "<your phone number>", date: "2026-11-27", time: "08:00", place: "Instagram stories and DMs", reference: "instagram.com/anon.page.999", otherPerson: "Anonymous page", witnesses: "", ticket: "", whatHappened: "An anonymous page posted edited nude images made from my real photos and threatened to send them to my family unless I pay." },
  },
  {
    id: "school-bullying", label: "Child hit and bullied by older students",
    place: "in_person", types: ["physical", "verbal"], victims: ["child"],
    answers: { injury: true, repeated: true },
    details: { yourName: "<your name> (parent of the child)", contact: "<your phone number>", date: "2026-11-24", time: "13:30", place: "School playground, Lucknow", reference: "", otherPerson: "Two students of Class 10", witnesses: "Class teacher was informed", ticket: "", whatHappened: "My 12-year-old son was pushed down and kicked by two senior students during lunch, and they call him names every day. He has bruises on his back." },
  },
  {
    id: "man-workplace", label: "Man sexually harassed by a colleague",
    place: "in_person", types: ["sexual", "verbal"], victims: ["man"],
    answers: { repeated: true },
    details: { yourName: "<your name>", contact: "<your phone number>", date: "2026-11-21", time: "18:45", place: "Office, Hinjewadi Phase 1, Pune", reference: "", otherPerson: "A senior colleague", witnesses: "A teammate saw one incident", ticket: "", whatHappened: "A senior colleague keeps touching me without consent and makes sexual comments in meetings. When I objected, he said he would ruin my appraisal." },
  },
  {
    id: "couple-attacked", label: "Gay couple attacked in a park",
    place: "in_person", types: ["physical", "verbal"], victims: ["group", "man", "lgbtq"],
    answers: { injury: true, public_place: true, threat: true },
    details: { yourName: "<your name>", contact: "<your phone number>", date: "2026-11-30", time: "20:00", place: "Lodhi Garden, gate 1, New Delhi", reference: "", otherPerson: "Group of four men", witnesses: "A jogger who called for help", ticket: "", whatHappened: "Four men shouted slurs at my partner and me for holding hands, then slapped and pushed us. They said they would beat us if they saw us again." },
  },
  {
    id: "family-harassed", label: "Men harassed a mother and her daughters",
    place: "in_person", types: ["sexual", "verbal"], victims: ["group", "woman", "child"],
    answers: { public_place: true, threat: true },
    details: { yourName: "<your name>", contact: "<your phone number>", date: "2026-12-04", time: "19:40", place: "Bus stop near Lajpat Nagar Central Market, New Delhi", reference: "", otherPerson: "Three men on two motorbikes, one with a blue helmet", witnesses: "Shopkeeper at the corner chemist", ticket: "", whatHappened: "Three men on motorbikes circled us at the bus stop, made sexual comments at me and my daughters, aged 13 and 16, and tried to grab my elder daughter's dupatta. When I shouted, they said they would follow us home." },
  },
  {
    id: "elderly-neighbour", label: "Elderly man threatened by a neighbour",
    place: "in_person", types: ["verbal"], victims: ["man"], affected: "A 74-year-old man living alone",
    answers: { threat: true, restrained: true },
    details: { yourName: "<your name>", contact: "<your phone number>", date: "2026-11-26", time: "07:30", place: "Outside my house, Agartala", reference: "", otherPerson: "Neighbour in the next house", witnesses: "Milk vendor", ticket: "", whatHappened: "My neighbour blocked my gate with his car, abused me and said he would break my legs if I complain about the drain again." },
  },
  {
    id: "uber-eats", label: "Uber Eats order (shows India note)",
    place: "app", platform: "uber", service: "eats", types: ["verbal"], victims: ["unsaid"],
    answers: {},
    details: { yourName: "<your name>", contact: "", date: "", time: "", place: "", reference: "", otherPerson: "", witnesses: "", ticket: "", whatHappened: "Testing what Haq shows for Uber Eats in India." },
  },
  {
    id: "rapido-touching", label: "Rapido captain touched a woman",
    place: "app", platform: "rapido", types: ["sexual"], victims: ["woman"],
    answers: { in_danger: false, repeated: true },
    details: { yourName: "<your name>", contact: "<your phone number>", date: "2026-11-29", time: "18:30", place: "Town Hall to Electronics City, Bengaluru", reference: "Rapido ride ID RD1777", otherPerson: "Captain shown in the app as 'Kumar', bike KA 01 XX 4321", witnesses: "", ticket: "", whatHappened: "During the bike ride the captain kept touching my leg and made sexual remarks. After the ride he messaged me on WhatsApp several times." },
  },
];
