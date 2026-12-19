// "Apps and habits": a rough, honest estimate of how much each app you use can learn about you, and which of your apps could
// be behind an ad that seemed to know too much. Everything here is Haq's own estimate from the person's answers and from
// Haq's rough notes about each KIND of app (usage.js). It is not proof of what any app does, and it says so on every line.
// Pure functions. No network, nothing stored.
import { categoryOf, CATEGORIES, APP_NAMES } from "./usage.js";

export const HABITS_NOTE = "This is Haq's own estimate from your answers and from rough notes about each kind of app. It is not proof of what any app does.";
export const FREQS = [["rare", "A few times a month"], ["weekly", "Most weeks"], ["daily", "Every day"], ["often", "Many times a day"]];
export const FREQ_W = { rare: 0.25, weekly: 0.5, daily: 1, often: 1.5 };
// How much each thing an app may use can say about a person (Haq's scale, 1 to 3).
const SENSOR_W = { location: 3, microphone: 3, contacts: 2, calls: 2, sms: 2, camera: 1, photos: 1, bluetooth: 1.5, wifi: 1.5, calendar: 1, nfc: 0.5, local: 0 };
// How much a kind of app tends to depend on ads and on knowing its audience (Haq's guess, 0 to 1).
const AD_W = { social: 1, streaming: 1, games: 1, dating: 1, tools: 1, callerid: 1, shopping: 0.7, food: 0.6, rides: 0.6, maps: 0.6, travel: 0.6, services: 0.6, messaging: 0.5, payments: 0.5, telecom: 0.5, lending: 0.5, gov: 0.1 };

// What a person may have noticed, and which things could really explain it. A thought alone cannot be read by any app.
export const EVENTS = {
  talk: { label: "I talked about something, then saw an ad for it", signals: ["microphone"], others: ["You or someone near you searched for it.", "Friends or family in your contacts or on the same Wi-Fi searched for it.", "An ad company linked your apps and websites to one profile."] },
  thought: { label: "I only thought about it, then saw an ad", signals: [], others: ["No app can read a thought. Often it is something you saw, read or searched earlier, or a very common topic.", "Ads for popular things are shown to many people at once."] },
  search: { label: "I searched in one app or site, then saw it in another", signals: [], others: ["Ad companies can link apps and sites through an advertising ID or your account.", "Switching off the advertising ID in your device's settings limits this."] },
  visit: { label: "I went somewhere, then saw an ad about it", signals: ["location", "wifi", "bluetooth"], others: ["Maps, card payments and photo tags can also show where you were.", "Your Wi-Fi or mobile network can show an area."] },
};

// A small edit-distance, so "whatsap" finds WhatsApp. Only names Haq already knows; nothing is fetched.
const lev = (a, b) => { const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n); let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[n]; };
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
export function matchApp(typed) {
  const t = norm(typed); if (t.length < 2) return null;
  let best = null;
  for (const name of APP_NAMES) {
    const n = norm(name); if (!n) continue;
    const d = n === t ? 0 : (n.length >= 4 && t.length >= 4 && (n.includes(t) || t.includes(n))) ? 1 : lev(n, t);
    const limit = n.length <= 4 ? 0 : n.length <= 7 ? 1 : 2;
    if (d <= limit && (!best || d < best.d)) best = { name, d };
  }
  return best ? { name: best.name, exact: best.d === 0, category: categoryOf(best.name) } : null;
}

// Estimate for one app: 0 to 100, with the parts that counted.
export function exposureFor(app, freq) {
  const c = categoryOf(app); const f = FREQ_W[freq] ?? FREQ_W.weekly;
  if (!c) return { app, known: false, freq, score: null, parts: [], category: null };
  const sensors = [...c.usual.map((s) => [s, 1]), ...c.sometimes.map((s) => [s, 0.5])].filter(([s]) => (SENSOR_W[s] || 0) > 0);
  const sens = sensors.reduce((a, [s, w]) => a + SENSOR_W[s] * w, 0), sensMax = 10; // about the most any kind of app reaches
  const ad = AD_W[c.id] ?? 0.5;
  const raw = Math.min(1, sens / sensMax) * 60 + ad * 40;
  const score = Math.round(Math.min(100, raw * (0.4 + 0.6 * Math.min(1, f / 1.5))));
  return { app, known: true, freq, score, category: c.label, parts: [
    { label: "What this kind of app may use", value: Math.round(Math.min(1, sens / sensMax) * 60), max: 60, detail: sensors.map(([s]) => s).join(", ") || "nothing sensitive" },
    { label: "How much this kind of app depends on ads", value: Math.round(ad * 40), max: 40, detail: ad >= 0.9 ? "usually a lot" : ad >= 0.5 ? "some" : "little" },
    { label: "How often you use it", value: f, max: 1.5, detail: (FREQS.find((x) => x[0] === freq) || FREQS[1])[1].toLowerCase() },
  ] };
}
export const levelOf = (s) => (s == null ? "unknown" : s < 25 ? "low" : s < 50 ? "some" : s < 75 ? "high" : "very high");

// Who owns what. An ad that follows you between two apps of one company needs no outside tracker; between two companies it
// needs a go-between (a tag on a site you opened, or a customer list). The wording of each control was checked on 16 Dec 2026
// against Google's My Ad Center help, Instagram's help centre and LinkedIn's help centre. Menus change; these are pointers.
export const FAMILIES = {
  Google: { apps: ["Google", "Google Search", "Chrome", "YouTube", "Gmail", "Google Maps", "Google Pay"], tag: "Google's ad tags", check: "On the ad, tap the three dots or the (i) and open My Ad Center.", stop: "Open My Ad Center (myadcenter.google.com) and turn Personalised ads off. When you are signed in, this also covers the ads Google places on other sites and apps." },
  Meta: { apps: ["Facebook", "Instagram", "WhatsApp", "Messenger", "Threads"], tag: "the Meta Pixel", check: "On the ad, tap the three dots at the top right, then \"Why you're seeing this ad\".", stop: "Accounts Centre, Ad preferences, Ad settings: switch off \"Activity information from ad partners\" (in some countries it is called \"Activity from other businesses\")." },
  Microsoft: { apps: ["LinkedIn", "Bing", "Edge", "Outlook"], tag: "the LinkedIn Insight Tag", check: "On the ad, tap the three dots, then \"Why am I seeing this ad?\".", stop: "LinkedIn Settings, Advertising data: switch off the choices about data from others and ads off LinkedIn." },
};
export const OTHER_SITES = "Other websites";
export const familyOf = (app) => Object.keys(FAMILIES).find((k) => FAMILIES[k].apps.some((a) => norm(a) === norm(app))) || null;
// "I searched in one place and the ad showed up in others": one route per place the ad was seen. A search is not blamed on
// whichever apps the person happens to use; it is traced from where they searched to where the ad appeared.
export function routes(event) {
  if (event.kind !== "search") return [];
  const from = event.from || "", ff = familyOf(from), seen = event.seen && event.seen.length ? event.seen : event.where ? [event.where] : [];
  return seen.map((place) => { const pf = familyOf(place), F = pf && FAMILIES[pf], same = !!(ff && ff === pf);
    return { place, company: pf, same, strength: same ? "most direct" : pf ? "likely" : "possible",
      how: place === OTHER_SITES ? "Most websites rent their ad boxes to an ad network, most often Google's. The network recognises your browser or your account and shows ads from the profile it already holds, so the ad follows you to sites you never told about it."
        : same ? `${place} and ${from} belong to the same company (${pf}). It can use what you searched to pick the ads in ${place} while ad personalisation is on. No outside tracker is needed.`
        : pf ? `${place} belongs to ${pf}${ff ? `, a different company from ${from} (${ff})` : ""}. ${pf} does not see what you search ${from ? "in " + from : "elsewhere"}. The usual route: you opened a shop or a site from the results, that site carries ${F.tag} and told ${pf === "Microsoft" ? place : pf} you were there. Or the advertiser gave ${pf === "Microsoft" ? place : pf} a customer list that has your email or phone number on it.`
        : `Haq does not know who sells the ads in ${place}. Many apps rent their ad space to Google's or Meta's ad networks, which show ads from the profile they already hold.`,
      check: F ? F.check : "Look for a small (i), the word \"Ad\" or three dots on the ad, and tap it to see who placed it and why.", stop: F ? F.stop : place === OTHER_SITES ? FAMILIES.Google.stop : "" }; });
}

// The reverse step: for something the person noticed, which of THEIR apps could plausibly be a source, and what else could explain it.
export function explain(event, apps) {
  const e = EVENTS[event.kind]; if (!e) return null;
  const rows = [];
  for (const a of apps) {
    const c = categoryOf(a.name); const f = FREQ_W[a.freq] ?? FREQ_W.weekly;
    if (!c) continue;
    const may = [...c.usual, ...c.sometimes];
    const hit = e.signals.filter((s) => may.includes(s));
    const adDep = AD_W[c.id] ?? 0.5;
    let fit = 0, why = "";
    if (e.signals.length) { if (!hit.length) continue; fit = (hit.length / e.signals.length) * adDep * f; why = `${cap(c.label)} apps may use your ${hit.join(" and ")}.`; }
    else if (event.kind === "search") { fit = adDep * f * 0.6; why = `${cap(c.label)} apps that show ads can share what you do with ad companies.`; }
    else continue;
    rows.push({ app: a.name, fit, why, seen: event.where === a.name });
  }
  rows.sort((x, y) => (y.seen - x.seen) || (y.fit - x.fit));
  const top = rows.slice(0, 3).map((r) => ({ app: r.app, why: r.why, seenThere: r.seen }));
  return { kind: event.kind, label: e.label, confidence: top.length ? "low" : "none", candidates: top, others: e.others,
    line: top.length ? `Could be: ${top.map((t) => t.app).join(", ")}. Confidence: low.` : "None of your apps is a clear match. Look at the other explanations." };
}

// ----- The set maths -----
// Each app maps to the set of things its kind of app may use (the dataset in usage.js). Across the person's apps:
//   union        = everything any of their apps may use
//   intersection = what every one of their apps may use
//   weight       = for each thing, the apps that may use it, counted by how often each is used
// What the person switched off for an app is taken out of that app's set (set difference).
const mayUse = (name, off = {}) => { const c = categoryOf(name); if (!c) return null; const d = new Set(off[name] || []); return new Set([...c.usual, ...c.sometimes].filter((x) => (SENSOR_W[x] || 0) > 0 && !d.has(x))); };
export function appSets(apps, off = {}) {
  const sets = apps.map((a) => ({ app: a.name, f: FREQ_W[a.freq] ?? FREQ_W.weekly, set: mayUse(a.name, off) })).filter((x) => x.set);
  const union = new Set(sets.flatMap((x) => [...x.set]));
  const intersection = sets.length ? [...union].filter((x) => sets.every((y) => y.set.has(x))) : [];
  const weight = Object.fromEntries([...union].map((x) => [x, { apps: sets.filter((y) => y.set.has(x)).map((y) => y.app), w: +sets.filter((y) => y.set.has(x)).reduce((n, y) => n + y.f, 0).toFixed(2) }]));
  return { sets, union: [...union].sort((p, q) => weight[q].w - weight[p].w), intersection, weight };
}

// Behavioural advertising as a chain of steps, first (A) to last (Z). The letters are only ids; people see them numbered, from the ad backwards. Each step needs a set of things to be true.
// The trace runs from the last step back to the first and, at each step, intersects what the step needs with what the
// person's apps and answers can supply. A step with nothing in that intersection breaks the chain there.
export const STAGES = [
  { id: "A", name: "Collect", plain: "An app you use picks up the signal" },
  { id: "B", name: "Identify", plain: "The signal is tied to you (an advertising ID or your account)" },
  { id: "C", name: "Share", plain: "The app passes it to ad companies" },
  { id: "D", name: "Profile", plain: "It becomes an interest on your ad profile" },
  { id: "E", name: "Target", plain: "An ad is chosen for that interest" },
  { id: "Z", name: "Shown", plain: "You see the ad" },
];
// answers: { off: { app: [things switched off] }, adId: "on" | "off" | "unsure" }
export function trace(event, apps, answers = {}) {
  const e = EVENTS[event.kind]; if (!e) return null;
  const { sets, weight } = appSets(apps, answers.off), adId = answers.adId || "unsure";
  const need = new Set(e.signals), search = event.kind === "search";
  // Apps that can supply step A: their set meets the needed set (or, for a search, any app that shows ads).
  const rt = routes(event), seenAt = event.where || (event.seen || [])[0] || "";
  const sources = search && event.from ? [{ app: event.from, f: 1, hit: [], ad: 1 }] : sets.map((x) => ({ app: x.app, f: x.f, hit: [...need].filter((n) => x.set.has(n)), ad: AD_W[categoryOf(x.app).id] ?? 0.5 })).filter((x) => (search ? x.ad >= 0.5 : x.hit.length));
  const sharers = sources.filter((x) => x.ad >= 0.5), where = seenAt && sets.find((x) => x.app === seenAt);
  const mark = (ok, unknown) => (ok ? (unknown ? "cannot tell" : "fits") : "does not fit");
  const step = {
    Z: { mark: "fits", why: rt.length ? `You said you saw it in ${rt.map((r) => r.place).join(", ")}.` : seenAt ? `You said you saw it in ${seenAt}.` : "You said you saw the ad." },
    E: where ? { mark: mark((AD_W[categoryOf(where.app).id] ?? 0.5) >= 0.5), why: `${where.app} is a kind of app that ${(AD_W[categoryOf(where.app).id] ?? 0.5) >= 0.5 ? "shows targeted ads" : "shows few or no targeted ads"}.` } : { mark: "cannot tell", why: "You did not say where you saw it." },
    D: { mark: adId === "off" ? "does not fit" : adId === "on" ? "fits" : "cannot tell", why: adId === "off" ? "Personalised ads are off on your device, so a profile should not be used." : adId === "on" ? "Personalised ads are on, so an ad profile can be used." : "You are not sure if personalised ads are on." },
    C: { mark: mark(sharers.length > 0, true), why: sharers.length ? `${sharers.length} of your apps that could pick it up depend on ads: ${sharers.map((x) => x.app).join(", ")}.` : (sources.length ? "None of the apps that could pick it up depends on ads." : "Nothing was picked up, so there is nothing to pass on.") },
    B: { mark: sources.length && adId === "off" ? "cannot tell" : mark(sources.length > 0, adId !== "on"), why: !sources.length ? "Nothing was picked up, so there is nothing to tie to you." : adId === "off" ? "With personalised ads off, apps can still tie data to your account." : "Apps can tie data to your advertising ID or your account." },
    A: need.size || search ? { mark: search && event.from ? "fits" : mark(sources.length > 0, true), why: sources.length ? (search ? (event.from ? `You searched in ${event.from}. A search is something you typed, so it is always picked up there.` : `You did not say where you searched. Your apps that show ads: ${sources.map((x) => x.app).join(", ")}.`) : `Needs ${[...need].join(" or ")}. Your apps that may use it: ${sources.map((x) => `${x.app} (${x.hit.join(", ")})`).join("; ")}.`) : `Needs ${[...need].join(" or ")}. None of your apps may use it${Object.keys(answers.off || {}).length ? ", after what you switched off" : ""}.` }
      : { mark: "does not fit", why: "No app can read a thought, so there is nothing to collect." },
  };
  const steps = [...STAGES].reverse().map((s) => ({ ...s, ...step[s.id] }));
  const broken = [...steps].reverse().find((s) => s.mark === "does not fit"), open = steps.filter((s) => s.mark === "cannot tell").length;
  const ranked = sources.map((x) => ({ app: x.app, score: +((search ? 1 : x.hit.length / need.size) * x.ad * x.f * (event.where === x.app ? 1.5 : 1)).toFixed(2), uses: x.hit })).sort((p, q) => q.score - p.score).slice(0, 3);
  const verdict = broken ? `Unlikely by this route: working back from the ad, the chain breaks at "${broken.name}".` : open ? (rt.length ? `Your answers fit how ad tracking normally works: ${steps.length - open} of ${steps.length} steps are confirmed by what you told Haq. The other ${open} happen inside the ad companies, where nobody outside can see.` : `Possible, not proven: ${steps.length - open} of ${steps.length} steps fit and ${open} cannot be told from your answers.`) : "Every step fits. That makes it plausible, not proven.";
  return { kind: event.kind, label: e.label, steps, brokenAt: broken ? broken.id : null, apps: broken || rt.length ? [] : ranked, routes: rt, verdict, others: e.others,
    needed: [...need], repeat: [...need].filter((n) => weight[n]).map((n) => ({ thing: n, apps: weight[n].apps.length, w: weight[n].w })) };
}

export function habitsReport({ apps = [], events = [], answers = {} } = {}) {
  const per = apps.map((a) => exposureFor(a.name, a.freq)).sort((x, y) => (y.score ?? -1) - (x.score ?? -1));
  const known = per.filter((p) => p.known);
  const overall = known.length ? Math.round(known.slice(0, 5).reduce((a, p) => a + p.score, 0) / Math.min(5, known.length)) : null;
  const why = events.map((ev) => explain(ev, apps)).filter(Boolean);
  const traces = events.map((ev) => trace(ev, apps, answers)).filter(Boolean);
  return { per, overall, level: levelOf(overall), why, traces, sets: appSets(apps, answers.off), unknown: per.filter((p) => !p.known).map((p) => p.app) };
}
export function habitsText(r) {
  const L = ["Apps and habits: how much your apps can learn about you (an estimate)", HABITS_NOTE, ""];
  if (!r.per.length) return L.concat("Not done. Open Apps and habits and pick your apps.").join("\n");
  L.push(`Overall: ${r.overall == null ? "not enough known apps" : `about ${r.overall} out of 100 (${r.level})`}, from your five most exposed known apps.`, "");
  for (const p of r.per) L.push(p.known ? `- ${p.app} (${p.category}): about ${p.score} out of 100 (${levelOf(p.score)}); used ${(FREQS.find((x) => x[0] === p.freq) || FREQS[1])[1].toLowerCase()}` : `- ${p.app}: Haq does not know this kind of app yet, so it gave no number.`);
  if (r.sets.union.length) L.push("", `Across your apps (union): ${r.sets.union.map((x) => `${x} (${r.sets.weight[x].apps.length} app${r.sets.weight[x].apps.length === 1 ? "" : "s"})`).join(", ")}.`, `Every one of your apps may use (intersection): ${r.sets.intersection.join(", ") || "nothing in common"}.`);
  for (const t of r.traces) L.push("", `You noticed: ${t.label}`, "Traced from the ad back to the source:", ...t.steps.map((s, i) => `  ${i + 1}. ${s.name}: ${s.mark}. ${s.why}`), t.verdict, ...t.routes.flatMap((r) => [`  Route to ${r.place} (${r.strength}): ${r.how}`, `    Check it yourself: ${r.check}`, ...(r.stop ? [`    To stop it: ${r.stop}`] : [])]), ...(t.apps.length ? [`Most likely sources among your apps: ${t.apps.map((a) => a.app).join(", ")}.`] : []), ...t.others.map((o) => `  - Also possible: ${o}`));
  return L.join("\n");
}
export const CATEGORY_LABELS = Object.fromEntries(Object.entries(CATEGORIES).map(([k, v]) => [k, v.label]));
