// What is usual for a kind of app, and which sector law applies to it. Pure data and small functions, no network.
// The "usual" lists are Haq's own guess, written by hand from how these apps work. They are NOT from an official source and
// they can be wrong, so every line that uses them says so. A guess that something is unusual is a reason to look, not proof.
export const USAGE_VERSION = "2026-12-12";
export const USAGE_NOTE = "Usual-use notes are Haq's own guess about this kind of app, not an official source. They can be wrong.";

// usual: what the app normally needs. sometimes: used by some of these apps for some features. Anything else is not usual for the kind.
export const CATEGORIES = {
  food: { label: "food and grocery delivery", usual: ["location"], sometimes: ["camera", "photos", "microphone", "calls"], sector: "ecom" },
  rides: { label: "ride and bike taxi", usual: ["location"], sometimes: ["camera", "calls", "contacts", "microphone", "bluetooth"], sector: "ecom" },
  maps: { label: "maps and navigation", usual: ["location"], sometimes: ["bluetooth", "camera", "photos", "microphone"] },
  messaging: { label: "messaging", usual: ["camera", "microphone", "contacts", "photos"], sometimes: ["location", "calls", "bluetooth", "calendar"] },
  social: { label: "social media", usual: ["camera", "microphone", "photos"], sometimes: ["location", "contacts", "bluetooth"] },
  payments: { label: "payments and banking", usual: ["camera"], sometimes: ["contacts", "location", "sms", "photos", "nfc"] },
  shopping: { label: "shopping", usual: [], sometimes: ["location", "camera", "photos", "microphone"], sector: "ecom" },
  streaming: { label: "video and music streaming", usual: ["local"], sometimes: ["bluetooth", "microphone"] },
  telecom: { label: "phone and internet provider", usual: [], sometimes: ["sms", "calls", "contacts", "location", "wifi"] },
  callerid: { label: "caller identification", usual: ["contacts", "calls"], sometimes: ["sms"] },
  travel: { label: "travel and tickets", usual: [], sometimes: ["location", "camera", "photos", "calendar", "contacts"] },
  dating: { label: "dating", usual: ["location", "camera", "photos"], sometimes: ["microphone", "contacts"] },
  games: { label: "games and fantasy sports", usual: [], sometimes: ["location", "microphone"] },
  services: { label: "home services", usual: ["location"], sometimes: ["camera", "photos"], sector: "ecom" },
  tools: { label: "email and browser", usual: [], sometimes: ["contacts", "calendar", "photos", "camera", "microphone", "location"] },
  lending: { label: "instant-loan", usual: [], sometimes: ["camera", "microphone", "location"] }, // RBI rule IN-RBI-DL-12: contacts, files, media and call logs are not for lending apps; camera, microphone and location only once, with consent
  gov: { label: "government services", usual: [], sometimes: ["camera", "location", "photos", "bluetooth"] },
};

const BY = {
  food: ["Zomato", "Swiggy", "Blinkit", "Zepto", "BigBasket", "Lieferando", "Deliveroo", "Just Eat", "DoorDash", "Instacart", "iFood", "Flink", "Gorillas"],
  rides: ["Uber", "Ola", "Rapido", "Lyft", "99"], maps: ["Google Maps", "Citymapper"], messaging: ["WhatsApp", "Telegram", "Messenger", "Snapchat"],
  social: ["Instagram", "Facebook", "TikTok", "X", "LinkedIn", "ShareChat", "Moj"], payments: ["PhonePe", "Google Pay", "Paytm", "PayPal", "N26", "Klarna", "Monzo", "Revolut", "Venmo", "Cash App", "Nubank", "PicPay"],
  shopping: ["Flipkart", "Myntra", "Meesho", "Nykaa", "Amazon", "Zalando", "Mercado Livre", "Magalu", "Shopee", "Walmart", "Target", "Tesco"],
  streaming: ["YouTube", "Spotify", "Netflix", "Hotstar"], telecom: ["Jio", "Airtel Thanks"], callerid: ["Truecaller", "Hiya"],
  travel: ["BookMyShow", "MakeMyTrip", "IRCTC", "DHL", "Deutsche Bahn"], dating: ["Tinder", "Bumble"], games: ["Dream11"], services: ["Urban Company"],
  lending: ["KreditBee", "MoneyView", "Cashe", "Navi", "Slice", "Kissht", "EarlySalary", "mPokket", "Stashfin", "MoneyTap"], tools: ["Gmail", "Chrome"], gov: ["Aarogya Setu", "DigiLocker"],
};
export const APP_NAMES = Object.values(BY).flat();
const CAT = new Map(); for (const [c, names] of Object.entries(BY)) for (const n of names) CAT.set(n.toLowerCase(), c);
export const categoryOf = (app = "") => { const id = CAT.get(String(app).toLowerCase().trim()); return id ? { id, ...CATEGORIES[id] } : null; };

// verdict for one app and one sensor: "usual", "sometimes", "unusual", "background" (usual for the kind, but used in the background), or null when the kind is not known.
export function typicalFor(app, sensor, { background = false } = {}) {
  const c = categoryOf(app); if (!c || !sensor) return null;
  const name = c.label, s = sensor;
  if (c.usual.includes(s) || c.sometimes.includes(s)) {
    if (background) return { category: c.id, label: name, verdict: "background", plain: `Most ${name} apps need this only while you use them. This line says it was used in the background or all the time, which is not usual.` };
    return c.usual.includes(s) ? { category: c.id, label: name, verdict: "usual", plain: `This is usual for a ${name} app while you use it.` } : { category: c.id, label: name, verdict: "sometimes", plain: `Some ${name} apps use this for a feature. Check that you use that feature.` };
  }
  return { category: c.id, label: name, verdict: "unusual", plain: `This is not usual for a ${name} app. Ask why it needs it.` };
}

// Sector laws, kept only where Haq already holds them. "ecom" comes from Haq's platform packs (community draft): they say an
// e-commerce platform must publish a grievance officer. Haq has not opened the rules' own text, so the card says so.
export const SECTORS = {
  ecom: { IN: { law: "Consumer Protection (E-Commerce) Rules, 2020", says: "An e-commerce platform must publish a grievance officer for India. Haq's platform packs say the officer should acknowledge a complaint within 48 hours and resolve it within one month.", source: "https://eparlib.sansad.in/bitstream/123456789/1468044/1/AU2383.pdf", sourceLabel: "Lok Sabha answer (listed in Haq's platform packs)", status: "From Haq's community-draft platform packs. Haq has not yet read the Rules' own text." } },
};
export function sectorFor(app, country) {
  const c = categoryOf(app); if (!c || !c.sector) return null;
  const s = (SECTORS[c.sector] || {})[country]; return s ? { app, category: c.label, ...s } : null;
}

// What to do about a finding, by verdict.
export function improveFor(row, t) {
  const what = row.what || "this access", app = row.app || "the app";
  if (!t) return null;
  if (t.verdict === "unusual") return `Set ${what} to Don't allow for ${app}. A ${t.label} app does not normally need it. If something stops working, you can turn it back on.`;
  if (t.verdict === "background") return `Change ${what} for ${app} to While using the app (or Ask next time), so it cannot use it when you are not looking.`;
  if (t.verdict === "sometimes") return `Keep ${what} for ${app} only if you use the feature that needs it. Otherwise set it to Don't allow.`;
  return null;
}

// Why an app or a page uses each sensor. Plain, short, Haq's own wording. Shown under the sensor so a reading makes sense.
export const WHY = {
  camera: "Apps use it to scan codes, take photos or make video calls.", cam: "Pages and apps use it for video calls, photos and scanning codes.",
  microphone: "Apps use it for calls, voice notes and voice search.", mic: "Pages and apps use it for calls and voice search.",
  location: "Apps use it for maps, delivery and rides. Some also use it to guess your area for ads.", loc: "Pages use it for maps, nearby results and delivery. Some use it to guess your area for ads.",
  photos: "Apps use it to upload or edit pictures.", contacts: "Apps use it to find friends or show who is calling. It is often more than the app needs.",
  bluetooth: "Apps use it to connect headphones and watches. Some use it to spot devices near you.", calendar: "Apps use it to add events or read your plans.",
  sms: "Apps use it to read a one-time code. Reading all messages is rarely needed.", calls: "Caller-ID apps use it to name callers.",
  clipboard: "Apps use it to paste for you. Some read what you copied, which can hold passwords.", accessibility: "Built for people who need help using the screen. Misused, it can see and tap everything.",
  overlay: "Used for chat bubbles. Misused, it can cover a screen to trick you.", notif: "Apps use it to read notifications. It can include one-time codes.", screen: "Used for screen sharing. It can capture everything on the screen.",
  unknown: "Lets an app install other apps. A common way for harmful apps to spread.", nfc: "Apps use it for contactless payment and tags.", wifi: "Apps use it to see networks nearby. It can show where you are.", local: "Apps use it to find devices on your home network.",
  bt: "Apps use it to connect headphones and watches. Some use it to spot devices near you.",
  motion: "Pages use it for games and shake gestures. It can also help recognise your device.", orient: "Pages use it for compasses and maps. It can also help recognise your device.", accel: "Pages use it for games and fitness. It can also help recognise your device.",
  gyro: "Pages use it for games and AR. It can also help recognise your device.", mag: "Pages use it for compasses. It can also help recognise your device.", battery: "Pages use it to save power. It can also help recognise your device.", network: "Pages use it to pick video quality.",
};
export const whyFor = (id) => WHY[id] || "";

// Where to find one app's settings on each kind of device. The names of the menus differ a little by phone maker and version.
export function appPath(os, app) {
  const a = app || "the app";
  return ({
    android: `Settings > Apps > ${a} > Permissions   (or press and hold ${a}'s icon > App info > Permissions)`,
    ios: `Settings > Apps > ${a}   (iOS 17 and earlier: Settings, scroll to the bottom, tap ${a})`,
    mac: `System Settings > Privacy & Security, then each of Camera, Microphone, Location and so on: look for ${a}`,
    win: `Settings > Apps > Installed apps > ${a} > ⋯ > Advanced options > App permissions`,
  })[os] || `Open your device's Settings, then Apps, then ${a}`;
}

// How to take a screenshot, and which of the device's own privacy screens to photograph. Standard steps; the key names can differ by model.
export const SHOT_HOW = {
  ios: { take: "Press the side button and the volume-up button together (on a phone with a Home button: the side or top button and the Home button). The picture is saved in Photos, in the Screenshots album.", look: "Settings > Privacy & Security: open Location Services, Camera, Microphone, Photos and Contacts, and take one screenshot of each list. App Privacy Report (if you turned it on) is the best one." },
  android: { take: "Press the power button and the volume-down button together. The picture is saved in your Gallery or Photos app, in Screenshots.", look: "Settings > Security and privacy > Privacy > Privacy dashboard and Permission manager (the names differ by phone). Take one screenshot of each permission list." },
  mac: { take: "Press Shift, Command and 3 for the whole screen, or Shift, Command and 4 to pick a part. The picture is saved on your Desktop.", look: "System Settings > Privacy & Security: open Location Services, Camera, Microphone, Photos and Contacts, and take one screenshot of each list." },
  win: { take: "Press the Windows key, Shift and S, then draw around the part you want. (Print Screen also works.) The picture goes to the clipboard and Snipping Tool; save it as a file.", look: "Settings > Privacy & security: open Location, Camera and Microphone, and take one screenshot of each list." },
};
