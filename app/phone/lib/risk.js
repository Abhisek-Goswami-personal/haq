// Checks, scoring and fixes for "Know your data". Pure functions.
// The score is an ESTIMATE from what the person told Haq (and the iPhone report if given).
// It is shown as a range: unanswered checks widen the range downwards. Weights are starting guesses.
export const GROUPS = {
  standing: { label: "Standing access (\"always\" or \"all the time\")", per: 6, cap: 24 },
  power: { label: "High-power access", per: 8, cap: 32 },
  trio: { label: "Contacts, photos or messages", per: 4, cap: 20 },
  sensors: { label: "Camera or microphone access", per: 3, cap: 12 },
  trackers: { label: "Tracker domains contacted (iPhone report)", per: 1, cap: 15 },
  combos: { label: "Risky combinations", per: 10, cap: 20 },
};
export const BONUS = { per: 2, cap: 8 };
export const RANGE_WIDTH = 30;

// kind "count": none / one / two or more / not sure.  kind "yes": yes / no / not sure.
// quick: part of the two-minute mode.  os: where it applies.
export const CHECKS = [
  { id: "loc_always", group: "standing", kind: "count", quick: true, os: ["ios", "android", "mac", "win"],
    q: { ios: "How many apps have location set to Always?", android: "How many apps have location set to \"Allow all the time\"?", mac: "How many apps are allowed to use Location Services?", win: "How many apps are allowed to use your location?" },
    why: "An app with this knows where you sleep, work and travel, even when you never open it.",
    fix: { ios: ["Open Settings > Privacy & Security > Location Services.", "Open each app that says Always.", "Choose While Using the App (or Ask Next Time), and turn Precise Location off if it doesn't need it."], android: ["Open Settings > Location > App permissions (or Privacy > Permission manager > Location).", "Under \"Allow all the time\", open each app.", "Choose \"Allow only while using the app\"."], mac: ["Open System Settings > Privacy & Security > Location Services.", "Turn off apps that do not need your place."], win: ["Open Settings > Privacy & security > Location.", "Turn off apps that do not need your place."] } },
  { id: "accessibility", group: "power", kind: "count", quick: true, os: ["android"],
    q: { android: "How many downloaded apps have Accessibility access?" },
    why: "This lets an app see your screen and press buttons for you. A screen reader needs it. A random app does not.",
    fix: { android: ["Open Settings > Accessibility > Installed (or Downloaded) apps.", "Open each app you don't recognise or don't need as an accessibility tool.", "Turn it off. If it won't turn off, uninstall it."] } },
  { id: "overlay", group: "power", kind: "count", os: ["android"], q: { android: "How many apps can \"Display over other apps\"?" },
    why: "The app can draw on top of other apps. Fake bank login screens are made this way.",
    fix: { android: ["Open Settings > Apps > Special app access > Display over other apps.", "Turn off apps that don't need it."] } },
  { id: "device_admin", group: "power", kind: "count", os: ["android"], q: { android: "How many apps are Device admin apps?" },
    why: "Such an app can lock your device, and it is hard to remove.",
    fix: { android: ["Open Settings > Security (or Security and privacy > More security settings) > Device admin apps.", "Turn off any you don't know. Then uninstall them."] } },
  { id: "all_files", group: "power", kind: "count", os: ["android"], q: { android: "How many apps have \"All files access\"?" },
    why: "The app can open almost every file on your device.",
    fix: { android: ["Open Settings > Apps > Special app access > All files access.", "Turn off apps that are not file managers or backup tools you chose."] } },
  { id: "notif_access", group: "power", kind: "count", os: ["android"], q: { android: "How many apps can read all your notifications?" },
    why: "Your one-time codes and messages show up in notifications. This app can read them.",
    fix: { android: ["Open Settings > Notifications > Device & app notifications (or Special app access > Notification access).", "Turn off apps that don't need it."] } },
  { id: "install_unknown", group: "power", kind: "count", os: ["android"], q: { android: "How many apps can \"Install unknown apps\"?" },
    why: "The app can put other apps on your device and no store checks them.",
    fix: { android: ["Open Settings > Apps > Special app access > Install unknown apps.", "Turn off every app except the one you used on purpose (and turn that off after use)."] } },
  { id: "screen_rec", group: "power", kind: "count", quick: true, os: ["mac", "win"], q: { mac: "How many apps can record your screen (or use Full Disk Access or Accessibility)?", win: "How many apps can read all your files?" },
    why: "These apps can see your screen or open most of your files.",
    fix: { mac: ["Open System Settings > Privacy & Security.", "Open Screen & System Audio Recording, Full Disk Access, Accessibility and Input Monitoring.", "Turn off apps you don't recognise."], win: ["Open Settings > Privacy & security > File system.", "Turn off apps that don't need it."] } },
  { id: "contacts", group: "trio", kind: "count", quick: true, os: ["ios", "android", "mac", "win"], q: { ios: "How many apps have your Contacts?", android: "How many apps have your Contacts?", mac: "How many apps have your Contacts?", win: "How many apps have your Contacts?" },
    why: "Your contacts are other people's numbers too. Some loan apps misuse them to pressure people.",
    fix: { ios: ["Open Settings > Privacy & Security > Contacts.", "Turn off apps that don't need it (or choose limited access)."], android: ["Open Settings > Privacy > Permission manager > Contacts (menu names vary).", "Set apps that don't need it to Don't allow."], mac: ["System Settings > Privacy & Security > Contacts.", "Turn off apps that don't need it."], win: ["Settings > Privacy & security > Contacts.", "Turn off apps that don't need it."] } },
  { id: "photos_full", group: "trio", kind: "count", quick: true, os: ["ios", "android", "mac"], q: { ios: "How many apps have full access to all your Photos?", android: "How many apps can see all your photos and videos?", mac: "How many apps have access to Photos?" },
    why: "The app can open every photo you have and see where each one was taken.",
    fix: { ios: ["Open Settings > Privacy & Security > Photos.", "Open each app with Full Access and choose Limited Access or None."], android: ["Open Settings > Privacy > Permission manager > Photos and videos.", "Choose \"Allow limited access\" or Don't allow."], mac: ["System Settings > Privacy & Security > Photos.", "Turn off apps that don't need it."] } },
  { id: "sms", group: "trio", kind: "count", quick: true, os: ["android"], q: { android: "How many apps can read your SMS?" },
    why: "Bank alerts and one-time codes come by text. This app can read them.",
    fix: { android: ["Open Settings > Privacy > Permission manager > SMS.", "Set every app except your messaging app to Don't allow."] } },
  { id: "cam_apps", group: "sensors", kind: "count", os: ["mac", "win"], q: { mac: "How many apps can use your camera?", win: "How many apps can use your camera?" },
    why: "Each app with the camera is one more that could use it when you don't expect.",
    fix: { mac: ["System Settings > Privacy & Security > Camera.", "Turn off apps that don't need it."], win: ["Settings > Privacy & security > Camera.", "Turn off apps that don't need it."] } },
  { id: "mic_apps", group: "sensors", kind: "count", os: ["mac", "win"], q: { mac: "How many apps can use your microphone?", win: "How many apps can use your microphone?" },
    why: "Each app with the microphone is one more that could use it when you don't expect.",
    fix: { mac: ["System Settings > Privacy & Security > Microphone.", "Turn off apps that don't need it."], win: ["Settings > Privacy & security > Microphone.", "Turn off apps that don't need it."] } },
  { id: "ad_id", group: "bonus", kind: "yes", os: ["android"], q: { android: "Have you deleted your advertising ID?" },
    why: "Deleting it makes it harder for apps to follow you from one app to another.",
    fix: { android: ["Open Settings > Privacy > Ads (menu names vary).", "Choose Delete advertising ID."] } },
  { id: "photos_limited", group: "bonus", kind: "yes", os: ["ios", "android"], q: { ios: "Do you use Limited access for Photos where you can?", android: "Do you use limited photo access where you can?" },
    why: "You pick the photos an app sees. The rest stay private.", fix: { ios: ["Open Settings > Privacy & Security > Photos and choose Limited Access."], android: ["Choose limited access in Permission manager > Photos and videos."] } },
];

export const COMBOS = [
  { id: "sms_access", all: ["sms", "accessibility"], text: "An app that can read your texts and also control your screen could read and approve one-time codes. Check whether it is the same app." },
  { id: "notif_access", all: ["notif_access", "accessibility"], text: "Reading notifications plus controlling the screen can expose one-time codes. Check whether it is the same app." },
  { id: "overlay_access", all: ["overlay", "accessibility"], text: "Drawing over other apps plus controlling the screen can be used to fake a bank login. Check whether it is the same app." },
  { id: "unknown_access", all: ["install_unknown", "accessibility"], text: "An app that can install other apps and also control your screen can quietly give itself more access. Check whether it is the same app." },
  { id: "contacts_photos", all: ["contacts", "photos_full"], text: "Contacts plus your whole gallery is the pattern that loan apps have used to pressure people. Check whether it is the same app." },
];

export const checksFor = (os, mode = "deep") => CHECKS.filter((c) => c.os.includes(os) && (mode === "deep" || c.quick));
export const questionFor = (c, os) => c.q[os] ?? c.q.android ?? "";
export const fixFor = (c, os) => c.fix[os] ?? Object.values(c.fix)[0] ?? [];

const countOf = (a) => (a === "none" ? 0 : a === "one" ? 1 : a === "many" ? 3 : null);

// answers: { id: "none"|"one"|"many"|"yes"|"no"|"unsure"|undefined }
// report: result of Aggregator.result() or null (iPhone only)
export function score({ os, mode = "deep", answers = {}, report = null }) {
  const checks = checksFor(os, mode);
  const answered = (c) => (c.kind === "count" ? countOf(answers[c.id]) !== null : answers[c.id] === "yes" || answers[c.id] === "no");
  const total = checks.length + (os === "ios" ? 1 : 0);
  const done = checks.filter(answered).length + (os === "ios" && report ? 1 : 0);
  const coverage = total ? done / total : 0;

  const raw = {}; const parts = [];
  for (const c of checks) if (c.kind === "count" && answered(c)) raw[c.group] = (raw[c.group] || 0) + countOf(answers[c.id]) * GROUPS[c.group].per;
  if (report) raw.trackers = Math.min(report.totals.trackerDomains, GROUPS.trackers.cap) * GROUPS.trackers.per;
  const countsById = Object.fromEntries(checks.filter((c) => c.kind === "count" && answered(c)).map((c) => [c.id, countOf(answers[c.id])]));
  const combos = COMBOS.filter((cb) => cb.all.every((id) => countsById[id] > 0));
  if (combos.length) raw.combos = combos.length * GROUPS.combos.per;
  let penalty = 0;
  for (const [g, v] of Object.entries(raw)) { const p = Math.min(v, GROUPS[g].cap); penalty += p; if (p) parts.push({ group: g, label: GROUPS[g].label, points: p }); }
  let bonus = 0;
  for (const c of checks) if (c.kind === "yes" && answers[c.id] === "yes") bonus += BONUS.per;
  if (os === "ios" && report) bonus += BONUS.per;
  bonus = Math.min(bonus, BONUS.cap);
  const mid = Math.max(0, Math.min(100, 100 - penalty + bonus));
  const width = Math.round((1 - coverage) * RANGE_WIDTH);
  return { mid, high: mid, low: Math.max(0, mid - width), coverage, done, total, parts, combos, bonus, fixes: rankFixes({ os, checks, answers, countsById }), full: coverage === 1 };
}

// Easiest big win first: points recovered per tap.
export function rankFixes({ os, checks, countsById }) {
  const out = [];
  for (const c of checks) {
    const n = countsById[c.id]; if (!(n > 0)) continue;
    const steps = fixFor(c, os);
    const gain = Math.min(n * GROUPS[c.group].per, GROUPS[c.group].cap);
    out.push({ id: c.id, text: questionFor(c, os), why: c.why, steps, gain, effort: steps.length || 1, ratio: gain / (steps.length || 1) });
  }
  return out.sort((a, b) => b.ratio - a.ratio);
}

export const rangeText = (s) => (s.full || s.low === s.high ? `${s.mid}` : `${s.low}–${s.high}`);
