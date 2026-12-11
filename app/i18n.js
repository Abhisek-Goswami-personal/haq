import { icon } from "./icons.js";

// Haq languages.
//
// 1. Built in, offline: the app's own labels in English, Hindi, Bengali, Spanish,
//    French and German (elements marked data-i18n, and text looked up by its
//    English in i18n-text.js and i18n-es/fr/de.js). Nothing is sent anywhere.
// 2. Optional machine translation of everything else on the page, through a
//    LibreTranslate server you choose (free and open source; you can run your
//    own). Only the page's text is sent, never your typed details, drafts or
//    files. English stays the reference text.

// Hindi and Bengali labels live in i18n-text.js, like es/fr/de in their own files,
// so other languages don't download them.
const STRINGS = {};

// Dictionaries load on demand, so a page downloads only the language it shows
// (all five together were about 1 MB and slowed every page on phones).
const TEXT = {};
const LOADERS = {
  hi: () => import("./i18n-text.js").then((m) => { TEXT.hi = m.TEXT.hi; TEXT.bn = m.TEXT.bn; STRINGS.hi = m.STRINGS.hi; STRINGS.bn = m.STRINGS.bn; }),
  es: () => import("./i18n-es.js").then((m) => { TEXT.es = m.default.text; STRINGS.es = m.default.strings; }),
  fr: () => import("./i18n-fr.js").then((m) => { TEXT.fr = m.default.text; STRINGS.fr = m.default.strings; }),
  de: () => import("./i18n-de.js").then((m) => { TEXT.de = m.default.text; STRINGS.de = m.default.strings; }),
};
LOADERS.bn = LOADERS.hi;
const loading = new Map();
export function loadLang(lang) {
  if (!LOADERS[lang]) return Promise.resolve();
  if (!loading.has(lang)) loading.set(lang, LOADERS[lang]().catch((e) => { loading.delete(lang); throw e; }));
  return loading.get(lang);
}

const LANGS = [["en", "English"], ["hi", "हिन्दी"], ["bn", "বাংলা"], ["es", "Español"], ["fr", "Français"], ["de", "Deutsch"]];
export const LANG_CODES = LANGS.map(([id]) => id);
const SHORT = { en: "EN", hi: "हि", bn: "বা", es: "ES", fr: "FR", de: "DE" };
const DEFAULT_SERVER = "https://libretranslate.com";

// Light, optional per-browser memory; the app works the same without it.
const store = {
  get(k, d) { try { return localStorage.getItem(`haq.${k}`) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`haq.${k}`, v); } catch { /* private mode */ } },
};

// A link can choose the language on any page: #lang=hi or ?lang=hi (for apps and portals that send people to Haq).
// Only the six built-in languages are accepted; the choice is kept like one made in the menu.
(() => {
  try {
    const want = (new URLSearchParams(location.hash.slice(1)).get("lang") || new URLSearchParams(location.search).get("lang") || "").toLowerCase();
    if (LANGS.some(([id]) => id === want)) store.set("lang", want);
  } catch { /* no storage: the page stays in its current language */ }
})();

const safeServer = () => { const s = store.get("lt.server", DEFAULT_SERVER); return /^https?:\/\/[^\s]+$/i.test(s) ? s : DEFAULT_SERVER; };

const english = new WeakMap(); // original English of each translated node

// The current language, and a lookup for text that scripts draw (keyed by the
// English). Pages listen for "haq:lang" to redraw that text.
export const currentLang = () => store.get("lang", "en");
// The page waits for its own language before drawing anything (English needs nothing).
try { await loadLang(currentLang()); } catch { /* offline and not cached: English until it loads */ }
// Only a dictionary's own text counts, so words like "toString" or "__proto__"
// that someone types are never swapped for something built into JavaScript.
const own = (o, k) => (o && typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k) && typeof o[k] === "string" ? o[k] : undefined);
export const t = (en, extra) => (currentLang() !== "en" && (own(extra?.[currentLang()], en) || own(TEXT[currentLang()], en))) || en;

// Offline translation of text that scripts and rule packs draw: any text on the
// page that matches the dictionary (keyed by the English) is swapped, also when
// it appears later, and English comes back when English is chosen. Text people
// type is never touched.
const pageOriginal = new Map(); // text node or element -> English
const NO = "script,style,textarea,pre,code,input,#pack-print,.notranslate,[data-i18n]";
const PACKLINE = /^Rules: (.*), version ([\d.]+)\. Written from official sources; not yet reviewed by a lawyer \(last checked ([\d-]+)\)\.$/;
const PACKLINE_T = { es: "Reglas: $1, versión $2. Escritas a partir de fuentes oficiales; aún sin revisar por un abogado (última revisión $3).", fr: "Règles : $1, version $2. Rédigées à partir de sources officielles ; pas encore relues par un avocat (dernière vérification $3).", de: "Regeln: $1, Version $2. Aus amtlichen Quellen geschrieben; noch nicht anwaltlich geprüft (zuletzt geprüft $3).", hi: "नियम: $1, संस्करण $2। आधिकारिक स्रोतों से लिखे गए; अभी किसी वकील ने नहीं जाँचे (आख़िरी जाँच $3)।", bn: "নিয়ম: $1, সংস্করণ $2। সরকারি উৎস থেকে লেখা; এখনও কোনও উকিল যাচাই করেননি (শেষ যাচাই $3)।" };
// Route titles that carry any app's name, so apps outside the full list read well too.
// $1, $2… are filled with the matching part, itself translated when the dictionary knows it.
const NAMED = [
  [/^Loaded (.+)$/, { hi: "$1 लोड हो गई", bn: "$1 লোড হয়েছে", es: "Cargado: $1", fr: "Chargé : $1", de: "Geladen: $1" }],
  [/^Report it on (.+)$/, { hi: "$1 पर रिपोर्ट करें", bn: "$1-এ রিপোর্ট করুন" , es: "Denúncialo en $1", fr: "Signalez-le sur $1", de: "Melde es bei $1" }],
  [/^Escalate to (.+)'s grievance officer$/, { hi: "$1 के शिकायत अधिकारी तक ले जाएँ", bn: "$1-এর অভিযোগ অফিসারের কাছে নিয়ে যান" , es: "Escala al responsable de quejas de $1", fr: "Faire remonter au responsable des réclamations de $1", de: "An den Beschwerdebeauftragten von $1 weitergeben" }],
  [/^Step (\d+) of (\d+)$/, { hi: "चरण $1 / $2", bn: "ধাপ $1 / $2" , es: "Paso $1 de $2", fr: "Étape $1 sur $2", de: "Schritt $1 von $2" }],
  [/^On an app: (.+)$/, { hi: "ऐप पर: $1", bn: "অ্যাপে: $1" , es: "En una app: $1", fr: "Sur une appli : $1", de: "In einer App: $1" }],
  [/^(.+): (yes|no)$/, { hi: "$1: $2", bn: "$1: $2" , es: "$1: $2", fr: "$1 : $2", de: "$1: $2" }],
  [/^and (\d+) more$/, { hi: "और $1", bn: "আরও $1টি" , es: "y $1 más", fr: "et $1 de plus", de: "und $1 weitere" }],
  [/^(\d+) may fit$/, { hi: "$1 मिल सकती हैं", bn: "$1টি পেতে পারেন" , es: "$1 pueden encajar", fr: "$1 peuvent convenir", de: "$1 könnten passen" }],
  [/^(\d+) worth checking$/, { hi: "$1 जाँचने लायक", bn: "$1টি যাচাই করার মতো" , es: "$1 vale la pena revisar", fr: "$1 à vérifier", de: "$1 prüfenswert" }],
  [/^(\d+) don't fit$/, { hi: "$1 नहीं मिलतीं", bn: "$1টি মেলে না" , es: "$1 no encajan", fr: "$1 ne conviennent pas", de: "$1 passen nicht" }],
  [/^(\d+) of (\d+) done$/, { hi: "$2 में से $1 पूरे", bn: "$2টির মধ্যে $1টি হয়েছে" , es: "$1 de $2 hechas", fr: "$1 sur $2 faites", de: "$1 von $2 erledigt" }],
  [/^(\d+) of (\d+) covered$/, { hi: "$2 में से $1 पूरे", bn: "$2টির মধ্যে $1টি আছে" , es: "$1 de $2 cubiertas", fr: "$1 sur $2 couvertes", de: "$1 von $2 abgedeckt" }],
  [/^(\d+) covered$/, { hi: "$1 पूरे", bn: "$1টি আছে" , es: "$1 cubiertas", fr: "$1 couvertes", de: "$1 abgedeckt" }],
  [/^(\d+) partly$/, { hi: "$1 आंशिक", bn: "$1টি আংশিক" , es: "$1 en parte", fr: "$1 en partie", de: "$1 teilweise" }],
  [/^(\d+) missing$/, { hi: "$1 छूटे हुए", bn: "$1টি নেই" , es: "$1 ausentes", fr: "$1 manquantes", de: "$1 fehlend" }],
  [/^(\d+) may not apply$/, { hi: "$1 शायद लागू नहीं", bn: "$1টি হয়তো প্রযোজ্য নয়" , es: "$1 quizá no se aplican", fr: "$1 peut-être sans objet", de: "$1 gelten vielleicht nicht" }],
  [/^(\d+) of (\d+) laws and (\d+) routes match\.$/, { hi: "$2 में से $1 कानून और $3 रास्ते मेल खाते हैं।", bn: "$2টির মধ্যে $1টি আইন আর $3টি পথ মেলে।" , es: "Coinciden $1 de $2 leyes y $3 rutas.", fr: "$1 lois sur $2 et $3 parcours correspondent.", de: "$1 von $2 Gesetzen und $3 Wege passen." }],
  [/^Haq checked (\d+) central schemes against these answers\.$/, { hi: "हक़ ने इन जवाबों पर $1 केंद्रीय योजनाएँ जाँचीं।", bn: "হক এই উত্তরগুলো দিয়ে $1টি কেন্দ্রীয় প্রকল্প যাচাই করেছে।" , es: "Haq revisó $1 programas centrales con estas respuestas.", fr: "Haq a vérifié $1 programmes centraux avec ces réponses.", de: "Haq hat $1 zentrale Programme mit diesen Antworten geprüft." }],
  [/^For (.+), keep ready:$/, { hi: "$1 के लिए तैयार रखें:", bn: "$1-এর জন্য তৈরি রাখুন:" , es: "Para $1, ten listo:", fr: "Pour $1, préparez :", de: "Für $1 bereithalten:" }],
  [/^Example of a reason: (.+?): (.+)$/, { hi: "वजह का एक उदाहरण: $1: $2", bn: "কারণের একটি উদাহরণ: $1: $2" , es: "Ejemplo de motivo: $1: $2", fr: "Exemple de raison : $1 : $2", de: "Beispiel für einen Grund: $1: $2" }],
  [/^Haq shows official deadlines too, for example: (.+)$/, { hi: "हक़ आधिकारिक समय-सीमा भी दिखाता है, जैसे: $1", bn: "হক সরকারি সময়সীমাও দেখায়, যেমন: $1" , es: "Haq también muestra plazos oficiales, por ejemplo: $1", fr: "Haq montre aussi les délais officiels, par exemple : $1", de: "Haq zeigt auch amtliche Fristen, zum Beispiel: $1" }],
  [/^Matched sentence, as evidence: (.+)$/, { hi: "मिला हुआ वाक्य, सबूत के तौर पर: $1", bn: "মিলে যাওয়া বাক্য, প্রমাণ হিসেবে: $1" , es: "Frase que coincidió, como prueba: $1", fr: "Phrase trouvée, comme preuve : $1", de: "Passender Satz, als Beleg: $1" }],
  [/^Complaints ready for (.+), its grievance officer, the police and free legal aid\.$/, { hi: "$1, उसके शिकायत अधिकारी, पुलिस और मुफ़्त कानूनी मदद के लिए शिकायतें तैयार हैं।", bn: "$1, তার অভিযোগ অফিসার, পুলিশ আর বিনামূল্যে আইনি সাহায্যের জন্য অভিযোগ তৈরি।" , es: "Denuncias listas para $1, su responsable de quejas, la policía y la asistencia jurídica gratuita.", fr: "Plaintes prêtes pour $1, son responsable des réclamations, la police et l'aide juridique gratuite.", de: "Beschwerden fertig für $1, den Beschwerdebeauftragten, die Polizei und die kostenlose Rechtshilfe." }],
  [/^(.+)'s own rules$/, { hi: "$1 के अपने नियम", bn: "$1-এর নিজের নিয়ম", es: "Las propias normas de $1", fr: "Les règles de $1", de: "Eigene Regeln von $1" }],
  [/^Written from official sources; not yet reviewed by a lawyer \(last checked ([\d-]+)\)$/, { hi: "आधिकारिक स्रोतों से लिखा गया; अभी किसी वकील ने नहीं जाँचा (आख़िरी जाँच $1)", bn: "সরকারি উৎস থেকে লেখা; এখনও কোনও উকিল যাচাই করেননি (শেষ যাচাই $1)", es: "Escrito a partir de fuentes oficiales; aún sin revisar por un abogado (última revisión $1)", fr: "Rédigé à partir de sources officielles ; pas encore relu par un avocat (dernière vérification $1)", de: "Aus amtlichen Quellen geschrieben; noch nicht anwaltlich geprüft (zuletzt geprüft $1)" }],
  [/^Location recorded, accurate to about (\d+) m\.$/, { hi: "लोकेशन दर्ज हो गई, लगभग $1 मीटर तक सही।", bn: "লোকেশন রেকর্ড হয়েছে, প্রায় $1 মিটার পর্যন্ত ঠিক।", es: "Ubicación guardada, con unos $1 m de precisión.", fr: "Position enregistrée, précise à environ $1 m.", de: "Standort erfasst, auf etwa $1 m genau." }],
  [/^Live: accurate to about (\d+) m$/, { hi: "लाइव: लगभग $1 मीटर तक सही", bn: "লাইভ: প্রায় $1 মিটার পর্যন্ত ঠিক", es: "En vivo: unos $1 m de precisión", fr: "En direct : précise à environ $1 m", de: "Live: auf etwa $1 m genau" }],
  [/^Live: accurate to about (\d+) m, improving…$/, { hi: "लाइव: लगभग $1 मीटर तक सही, और सटीक हो रही है…", bn: "লাইভ: প্রায় $1 মিটার পর্যন্ত ঠিক, আরও নিখুঁত হচ্ছে…", es: "En vivo: unos $1 m de precisión, mejorando…", fr: "En direct : précise à environ $1 m, en cours d'amélioration…", de: "Live: auf etwa $1 m genau, wird genauer …" }],
  [/^Live, accurate to about (\d+) m$/, { hi: "लाइव, लगभग $1 मीटर तक सही", bn: "লাইভ, প্রায় $1 মিটার পর্যন্ত ঠিক", es: "En vivo, unos $1 m de precisión", fr: "En direct, précise à environ $1 m", de: "Live, auf etwa $1 m genau" }],
  [/^Near (.+) ·$/, { hi: "$1 के पास ·", bn: "$1-এর কাছে ·", es: "Cerca de $1 ·", fr: "Près de $1 ·", de: "In der Nähe von $1 ·" }],
  [/^₹([\d,]+) a month$/, { hi: "₹$1 महीना", bn: "মাসে ₹$1" , es: "₹$1 al mes", fr: "₹$1 par mois", de: "₹$1 im Monat" }],
  [/^Haq (\S+) · (\d+) rule packs · rules last reviewed ([\d-]+) · each pack checked against its published fingerprint\.$/, { hi: "हक़ $1 · $2 नियम पैक · नियम आख़िरी बार जाँचे गए $3 · हर पैक उसके प्रकाशित फ़िंगरप्रिंट से जाँचा गया।", bn: "হক $1 · $2টি নিয়ম প্যাক · নিয়ম শেষ যাচাই $3 · প্রতিটি প্যাক তার প্রকাশিত ফিঙ্গারপ্রিন্টের সঙ্গে মিলিয়ে যাচাই করা।" , es: "Haq $1 · $2 paquetes de reglas · reglas revisadas por última vez el $3 · cada paquete comprobado con su huella publicada.", fr: "Haq $1 · $2 paquets de règles · règles relues le $3 · chaque paquet vérifié avec son empreinte publiée.", de: "Haq $1 · $2 Regelpakete · Regeln zuletzt geprüft am $3 · jedes Paket mit seinem veröffentlichten Fingerabdruck geprüft." }],
  [/^Rules version ([\d.]+) · Written from official sources; not yet reviewed by a lawyer \(last checked ([\d-]+)\) ·$/, { hi: "नियम संस्करण $1 · आधिकारिक स्रोतों से लिखा गया; अभी किसी वकील ने नहीं जाँचा (आख़िरी जाँच $2) ·", bn: "নিয়ম সংস্করণ $1 · সরকারি উৎস থেকে লেখা; এখনও কোনও উকিল যাচাই করেননি (শেষ যাচাই $2) ·" , es: "Reglas, versión $1 · Escrito a partir de fuentes oficiales; aún sin revisar por un abogado (última revisión $2) ·", fr: "Règles, version $1 · Rédigé à partir de sources officielles ; pas encore relu par un avocat (dernière vérification $2) ·", de: "Regeln, Version $1 · Aus amtlichen Quellen geschrieben; noch nicht anwaltlich geprüft (zuletzt geprüft $2) ·" }],
];
// Other dictionaries (for example a rule pack's own Hindi and Bengali) can join the lookup.
const EXTRA = [];
export function addDictionary(dict) { if (dict && !EXTRA.includes(dict)) EXTRA.push(dict); }
// Translate the page again, for a page whose own dictionary arrives after the first pass.
export function refreshPage() { if (typeof document !== "undefined" && document.body) applyBuiltIn(currentLang()); }
const GRIEV = /^Grievance officer: (.*) · Written from official sources; not yet reviewed by a lawyer \(last checked ([\d-]+)\)$/;
const GRIEV_T = { es: "Responsable de quejas: $1 · Escrito a partir de fuentes oficiales; aún sin revisar por un abogado (última revisión $2)", fr: "Responsable des réclamations : $1 · Rédigé à partir de sources officielles ; pas encore relu par un avocat (dernière vérification $2)", de: "Beschwerdebeauftragter: $1 · Aus amtlichen Quellen geschrieben; noch nicht anwaltlich geprüft (zuletzt geprüft $2)", hi: "शिकायत अधिकारी: $1 · आधिकारिक स्रोतों से लिखा गया; अभी किसी वकील ने नहीं जाँचा (आख़िरी जाँच $2)", bn: "অভিযোগ অফিসার: $1 · সরকারি উৎস থেকে লেখা; এখনও কোনও উকিল যাচাই করেননি (শেষ যাচাই $2)" };
function lookup(en, lang) {
  const dict = TEXT[lang] || {};
  const d = new Proxy(dict, { get: (o, k) => own(o, k) });
  if (d[en]) return d[en];
  for (const x of EXTRA) { const v = own(x[lang], en); if (v) return v; }
  // A question shown without its question mark (as in the demo) still matches.
  if (!en.endsWith("?")) { const q = d[`${en}?`] || EXTRA.map((x) => own(x[lang], `${en}?`)).find(Boolean); if (q) return q.replace(/[?？]$/, ""); }
  const pre = en.match(/^([:·,.]\s*)(.+)$/);
  if (pre && d[pre[2]]) return pre[1] + d[pre[2]];
  if (en.endsWith(":") && d[en.slice(0, -1)]) return d[en.slice(0, -1)] + ":";
  for (const [re, tr] of NAMED) {
    const m = en.match(re);
    if (m && tr[lang]) return tr[lang].replace(/\$(\d)/g, (_, k) => (m[k] && m[k] !== en && lookup(m[k], lang)) || m[k] || "");
  }
  const pl = en.match(PACKLINE);
  if (pl && PACKLINE_T[lang]) return PACKLINE_T[lang].replace("$1", d[pl[1]] || pl[1]).replace("$2", pl[2]).replace("$3", pl[3]);
  const g = en.match(GRIEV);
  if (g && GRIEV_T[lang]) return en.replace(GRIEV, GRIEV_T[lang].replace("$1", d[g[1]] || g[1]));
  for (const sep of [" · ", ", "]) {
    if (!en.includes(sep)) continue;
    const parts = en.split(sep).map((p) => d[p.trim()] || d[p.trim().replace(/:$/, "")] && d[p.trim().replace(/:$/, "")] + ":");
    if (parts.every(Boolean)) return parts.join(sep);
  }
  return null;
}
function translateNode(n, lang) {
  const en = pageOriginal.has(n) ? pageOriginal.get(n) : n.nodeValue;
  const key = en.trim();
  if (!key || !/[A-Za-z]/.test(key)) return;
  const out = lang === "en" ? null : lookup(key, lang);
  if (out) { pageOriginal.set(n, en); n.nodeValue = en.replace(key, out); }
  else if (pageOriginal.has(n)) { n.nodeValue = en; if (lang === "en") pageOriginal.delete(n); }
}
let translating = false;
function translatePage(root, lang) {
  if (!root || typeof document === "undefined") return;
  translating = true;
  const els = root.nodeType === 1 ? [root, ...root.querySelectorAll("*")] : [];
  for (const el of els) {
    if (el.closest(NO) && !el.matches("input,textarea")) continue;
    for (const attr of ["placeholder", "aria-label", "title", "alt"]) {
      if (!el.hasAttribute(attr)) continue;
      const cur = el.getAttribute(attr);
      const key = `tr${attr.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase())}`;
      const en = cur !== el.dataset[key] ? cur : el.dataset[`en${key.slice(2)}`] || cur;
      const t2 = lang === "en" ? null : lookup(en.trim(), lang);
      const want = t2 || en;
      el.dataset[`en${key.slice(2)}`] = en;
      el.dataset[key] = want;
      if (cur !== want) el.setAttribute(attr, want);
    }
    for (const n of el.childNodes) if (n.nodeType === 3) translateNode(n, lang);
  }
  if (root.nodeType === 3 && !root.parentElement?.closest(NO)) translateNode(root, lang);
  translating = false;
}
let watching = false;
function watchPage() {
  if (watching || typeof MutationObserver === "undefined") return;
  watching = true;
  // Changes are batched: a results page that adds hundreds of nodes is
  // translated in one pass, and a node inside another queued node is skipped.
  let queue = null;
  const flush = () => {
    const lang = store.get("lang", "en"), nodes = [...queue];
    queue = null;
    if (translating || lang === "en") return;
    for (const n of nodes) if (n.isConnected && !nodes.some((o) => o !== n && o.contains?.(n))) translatePage(n, lang);
  };
  new MutationObserver((list) => {
    if (translating) return;
    for (const m of list) {
      if (m.type === "attributes") { const a = m.attributeName; const k = `tr${a.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase())}`; if (m.target.getAttribute(a) === m.target.dataset[k]) continue; }
      const add = m.type === "attributes" ? [m.target] : m.addedNodes;
      if (!add.length) continue;
      if (!queue) { queue = new Set(); queueMicrotask(flush); }
      for (const n of add) queue.add(n);
    }
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["placeholder", "aria-label", "title", "alt"] });
}

function applyBuiltIn(lang) {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    if (!english.has(el)) english.set(el, el.textContent);
    const t = lang !== "en" && own(STRINGS[lang], el.dataset.i18n);
    el.textContent = t || english.get(el);
  });
  translatePage(document.body, lang);
  // The tab title and the language switch's name (kept out of page translation) follow the language too.
  if (!english.has(document)) english.set(document, document.title);
  document.title = (lang !== "en" && lookup(english.get(document), lang)) || english.get(document);
  document.querySelector(".lang-seg")?.setAttribute("aria-label", (lang !== "en" && lookup("Language", lang)) || "Language");
  watchPage();
  document.documentElement.classList.remove("lang-pending");
}

// ----- Machine translation -----
const SKIP = new Set(["SCRIPT", "STYLE", "PRE", "CODE", "TEXTAREA", "INPUT", "SELECT", "OPTION"]);

// What the person typed or picked (names, places, phone numbers, file names).
// Page text that contains any of it is never sent to a translation server.
function typedValues() {
  const vals = [];
  for (const el of document.querySelectorAll("input, textarea")) {
    if (["checkbox", "radio", "button", "submit", "hidden", "range", "color"].includes(el.type)) continue;
    if (el.type === "file") { for (const f of el.files || []) vals.push(f.name); continue; }
    const v = (el.value || "").trim();
    if (v.length >= 3) vals.push(v);
  }
  return vals.flatMap((v) => [v, ...v.split(/[\n,]+/).map((x) => x.trim()).filter((x) => x.length >= 4)]);
}
function textNodes(root) {
  const nodes = [];
  const typed = typedValues();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      if (!/\p{L}/u.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
      if (typed.some((v) => n.nodeValue.includes(v))) return NodeFilter.FILTER_REJECT;
      for (let el = n.parentElement; el && el !== root.parentElement; el = el.parentElement) {
        if (SKIP.has(el.tagName) || el.closest("[data-i18n],.notranslate,#langbar,#pack-print")) return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
}

const machineOriginal = new Map(); // text node -> English

function restoreMachine() {
  for (const [node, text] of machineOriginal) node.nodeValue = text;
  machineOriginal.clear();
}

export async function machineTranslate(lang, { server = safeServer(), key = store.get("lt.key", ""), fetchImpl = fetch } = {}) {
  restoreMachine();
  if (lang === "en") return 0;
  const nodes = textNodes(document.body);
  let done = 0;
  for (let i = 0; i < nodes.length; i += 40) {
    const batch = nodes.slice(i, i + 40);
    const q = batch.map((n) => n.nodeValue.trim());
    const res = await fetchImpl(`${server.replace(/\/$/, "")}/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q, source: "en", target: lang, format: "text", ...(key ? { api_key: key } : {}) }),
    });
    if (!res.ok) throw new Error(`The translation server answered ${res.status}. Check the server address and API key in translation settings.`);
    const out = (await res.json()).translatedText;
    batch.forEach((n, j) => {
      if (!out?.[j]) return;
      machineOriginal.set(n, n.nodeValue);
      const lead = n.nodeValue.match(/^\s*/)[0], trail = n.nodeValue.match(/\s*$/)[0];
      n.nodeValue = lead + out[j] + trail;
      done++;
    });
  }
  return done;
}

// ----- Language bar -----
function langBar() {
  const bar = document.getElementById("langbar");
  if (!bar) return;
  const lang = store.get("lang", "en");
  bar.innerHTML = `
    <label class="lang lang-pick notranslate"><span class="sr" data-i18n="lang.label">Language</span>
      <select id="lang-select">${LANGS.map(([id, name]) => `<option value="${id}"${id === lang ? " selected" : ""}>${name}</option>`).join("")}</select></label>
    <div class="lang-seg notranslate" role="radiogroup" aria-label="${t("Language")}">${LANGS.map(([id, name]) => `<button type="button" role="radio" data-lang="${id}" aria-checked="${id === lang}" lang="${id}" title="${name}">${SHORT[id] || name}</button>`).join("")}<span class="lang-glider" aria-hidden="true"></span></div>
    <button type="button" class="theme-toggle" id="theme-toggle" aria-pressed="false" title="Dark mode" aria-label="Dark mode"><span class="tt-sun" aria-hidden="true">${icon("sun")}</span><span class="tt-moon" aria-hidden="true">${icon("moon")}</span></button>
    <details class="mt-help"><summary aria-label="How translation works" title="How translation works"><span aria-hidden="true">i</span></summary><div class="mt-pop">
      <h3 data-i18n="lang.help.title">Read Haq in your language</h3>
      <p data-i18n="lang.help.builtin">Hindi, Bengali, Spanish, French and German are built in. Pick one with the language switch at the top. It works even without internet, and nothing is sent anywhere.</p>
      <p data-i18n="lang.help.other">Another language? The easiest way is your phone's or browser's own Translate:</p>
      <ul><li data-i18n="lang.help.chromephone">Chrome on a phone: tap ⋮ at the top right, then Translate, and pick your language.</li><li data-i18n="lang.help.chromepc">Chrome or Edge on a computer: right-click the page and choose Translate.</li><li data-i18n="lang.help.safari">Safari on iPhone: tap the aA button in the address bar, then Translate (if your iPhone offers it).</li></ul>
      <p class="mt-tip" data-i18n="lang.help.warn">Tip: your browser's Translate may send the page's text to the company behind the browser. Use it to read, and turn it off before you type personal details.</p>
      <p data-i18n="lang.help.own">Haq's own page translation keeps what you type private: open Settings, add a LibreTranslate server and its API key, then tap Translate the whole page. A key can be bought from libretranslate.com, or someone technical can set up a free LibreTranslate server for you.</p>
      <p class="muted" data-i18n="lang.help.ref">If something matters, check the English. It is the reference.</p>
    </div></details>
    <details class="mt-settings"><summary data-i18n="lang.settings">Settings</summary><div class="mt-pop">
      <div id="tips-set"></div>
      <h4 class="mt-h" data-i18n="lang.mt.h">Machine translation</h4>
      <button type="button" class="btn ghost small" id="mt-go" data-i18n="lang.machine"${lang === "en" ? " hidden" : ""}>Translate the whole page (machine translation)</button>
      <p class="muted" data-i18n="lang.note">The page's text is sent to the LibreTranslate server you choose. Your typed details, drafts and files are not sent. The English text is the reference.</p>
      <label><span data-i18n="lang.server">Server</span><input id="mt-server" type="url"></label>
      <label><span data-i18n="lang.key">API key (if needed)</span><input id="mt-key" type="password" autocomplete="off" value=""></label>
      <button type="button" class="btn ghost small" id="mt-save" data-i18n="lang.save">Save</button>
      <p id="mt-msg" class="muted" aria-live="polite"></p>
    </div></details>`;
  const tt = document.getElementById("theme-toggle");
  const markTheme = () => {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    tt.setAttribute("aria-pressed", String(dark));
    const label = t("Dark mode");
    tt.title = label; tt.setAttribute("aria-label", label);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#1c1c1e" : "#f5f5f7");
  };
  tt.addEventListener("click", () => {
    const dark = document.documentElement.getAttribute("data-theme") !== "dark";
    if (dark) document.documentElement.setAttribute("data-theme", "dark"); else document.documentElement.removeAttribute("data-theme");
    store.set("theme", dark ? "dark" : "light");
    markTheme();
  });
  markTheme();
  document.addEventListener("haq:lang", markTheme);
  const pops = [...bar.querySelectorAll("details")];
  pops.forEach((d) => d.addEventListener("toggle", () => { if (d.open) pops.forEach((o) => { if (o !== d) o.open = false; }); }));
  document.getElementById("mt-key").value = store.get("lt.key", "");
  document.getElementById("mt-server").value = store.get("lt.server", DEFAULT_SERVER);
  const select = document.getElementById("lang-select");
  const seg = bar.querySelector(".lang-seg");
  const markSeg = () => seg.querySelectorAll("[data-lang]").forEach((b, i) => {
    const on = b.dataset.lang === select.value;
    b.setAttribute("aria-checked", String(on));
    b.tabIndex = on ? 0 : -1;
    if (on) seg.style.setProperty("--i", i);
  });
  seg.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lang]");
    if (!b || b.dataset.lang === select.value) return;
    select.value = b.dataset.lang;
    select.dispatchEvent(new Event("change"));
  });
  seg.addEventListener("keydown", (e) => {
    const btns = [...seg.querySelectorAll("[data-lang]")];
    const i = btns.findIndex((b) => b.dataset.lang === select.value);
    const n = e.key === "ArrowRight" ? (i + 1) % btns.length : e.key === "ArrowLeft" ? (i - 1 + btns.length) % btns.length : -1;
    if (n < 0) return;
    e.preventDefault();
    btns[n].focus();
    btns[n].click();
  });
  markSeg();
  select.addEventListener("change", async () => {
    try { await loadLang(select.value); } catch { /* not reachable: labels stay as they are */ }
    store.set("lang", select.value);
    restoreMachine();
    applyBuiltIn(select.value);
    document.getElementById("mt-go").hidden = select.value === "en";
    markSeg();
    document.dispatchEvent(new CustomEvent("haq:lang", { detail: select.value }));
  });
  document.getElementById("mt-save").addEventListener("click", () => {
    const server = document.getElementById("mt-server").value.trim() || DEFAULT_SERVER;
    if (!/^https?:\/\/[^\s]+$/i.test(server)) { document.getElementById("mt-msg").textContent = "Enter a server address starting with https://"; return; }
    store.set("lt.server", server);
    store.set("lt.key", document.getElementById("mt-key").value.trim());
    document.getElementById("mt-msg").textContent = "Saved on this device.";
  });
  document.getElementById("mt-go").addEventListener("click", async () => {
    const msg = document.getElementById("mt-msg");
    try {
      const n = await machineTranslate(select.value);
      msg.textContent = `${n} text blocks translated by machine. Check important details against the English.`;
    } catch (e) {
      msg.textContent = `${e.message} (A public server may need an API key, or you can run your own LibreTranslate.)`;
      bar.querySelector(".mt-settings").open = true;
    }
  });
  applyBuiltIn(lang);
}

// An offer to switch language, shown inside the page (browsers' own translate
// prompts are often turned off or blocked). It appears once, until the person
// picks a language or says no, and only when the browser's language is not English.
// Hindi, Bengali, Spanish, French and German switch at once; for any other
// language it points to the "i" help on reading Haq in your language.
const OFFER = {
  hi: ["हक़ को हिन्दी में पढ़ें?", "हाँ, हिन्दी में", "नहीं, धन्यवाद"],
  bn: ["হক বাংলায় পড়বেন?", "হ্যাঁ, বাংলায়", "না, ধন্যবাদ"],
  es: ["¿Leer Haq en español?", "Sí, en español", "No, gracias"],
  fr: ["Lire Haq en français ?", "Oui, en français", "Non, merci"],
  de: ["Haq auf Deutsch lesen?", "Ja, auf Deutsch", "Nein, danke"],
  other: ["Want Haq in another language?", "Show me how", "No, thanks"],
};
export function offerFor(langs = [], chosen = null, said = null) {
  if (chosen || said === "no") return null;
  const first = String(langs[0] || "").toLowerCase().split("-")[0];
  if (!first || first === "en") return null;
  const built = langs.map((l) => String(l).toLowerCase().split("-")[0]).find((l) => OFFER[l] && l !== "other");
  return built && built === first ? built : "other";
}
function langOffer() {
  let chosen = null;
  try { chosen = localStorage.getItem("haq.lang"); } catch { return; }
  const which = offerFor(navigator.languages || [navigator.language], chosen, store.get("langOffer", null));
  if (!which) return;
  const [ask, yes, no] = OFFER[which];
  const box = document.createElement("div");
  box.className = "lang-offer notranslate";
  box.setAttribute("role", "region");
  box.setAttribute("aria-label", ask);
  if (which !== "other") box.lang = which;
  box.innerHTML = `<p>${ask}</p><div class="row"><button type="button" class="btn primary small" data-yes>${yes}</button><button type="button" class="btn ghost small" data-no>${no}</button></div>`;
  const shut = () => box.remove();
  box.querySelector("[data-no]").addEventListener("click", () => { store.set("langOffer", "no"); shut(); });
  box.querySelector("[data-yes]").addEventListener("click", () => {
    shut();
    if (which === "other") {
      const help = document.querySelector(".mt-help");
      if (help) { help.open = true; help.scrollIntoView({ block: "nearest" }); }
      return;
    }
    const select = document.getElementById("lang-select");
    if (select) { select.value = which; select.dispatchEvent(new Event("change")); }
  });
  document.addEventListener("haq:lang", shut, { once: true });
  (document.querySelector("main") || document.body).prepend(box);
}

if (typeof document !== "undefined") { langBar(); langOffer(); }
