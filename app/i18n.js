import { icon } from "./icons.js";

// Haq languages.
//
// 1. Built in, offline: the app's own labels in English, Hindi, Bengali,
//    Marathi, Tamil, Telugu, Kannada, Malayalam, Urdu, Spanish, French and German
//    (elements marked data-i18n, and text looked up by its English in i18n-text.js
//    and i18n-xx.js). Nothing is sent anywhere.
// 2. Optional machine translation of everything else on the page, through a
//    LibreTranslate server you choose (free and open source; you can run your
//    own). Only the page's text is sent, never your typed details, drafts or
//    files. English stays the reference text.

// Hindi and Bengali labels live in i18n-text.js, the others in their own files,
// so other languages don't download them.
const STRINGS = {};

// Dictionaries load on demand, so a page downloads only the language it shows
// (all five together were about 1 MB and slowed every page on phones).
const TEXT = {};
const LOADERS = {
  hi: () => import("./i18n-text.js").then((m) => { TEXT.hi = m.TEXT.hi; TEXT.bn = m.TEXT.bn; STRINGS.hi = m.STRINGS.hi; STRINGS.bn = m.STRINGS.bn; }),
};
for (const l of ["es", "fr", "de", "mr", "ta", "te", "ml", "kn", "ur"]) LOADERS[l] = () => import(`./i18n-${l}.js`).then((m) => { TEXT[l] = m.default.text; STRINGS[l] = m.default.strings; });
LOADERS.bn = LOADERS.hi;
const loading = new Map();
export function loadLang(lang) {
  if (!LOADERS[lang]) return Promise.resolve();
  if (!loading.has(lang)) loading.set(lang, LOADERS[lang]().catch((e) => { loading.delete(lang); throw e; }));
  return loading.get(lang);
}

const LANGS = [["en", "English"], ["hi", "हिन्दी"], ["bn", "বাংলা"], ["mr", "मराठी"], ["ta", "தமிழ்"], ["te", "తెలుగు"], ["kn", "ಕನ್ನಡ"], ["ml", "മലയാളം"], ["ur", "اردو"], ["es", "Español"], ["fr", "Français"], ["de", "Deutsch"]];
export const LANG_CODES = LANGS.map(([id]) => id);
// No default server: page translation stays off until the person saves a server themselves.
const SERVER_HINT = "https://libretranslate.com";

// Light, optional per-browser memory; the app works the same without it.
const store = {
  get(k, d) { try { return localStorage.getItem(`haq.${k}`) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`haq.${k}`, v); } catch { /* private mode */ } },
};

// A link can choose the language on any page: #lang=hi or ?lang=hi (for apps and portals that send people to Haq).
// Only the 12 built-in languages are accepted; the choice is kept like one made in the menu.
(() => {
  try {
    const want = (new URLSearchParams(location.hash.slice(1)).get("lang") || new URLSearchParams(location.search).get("lang") || "").toLowerCase();
    if (LANGS.some(([id]) => id === want)) store.set("lang", want);
  } catch { /* no storage: the page stays in its current language */ }
})();

const safeServer = () => { const s = store.get("lt.server", ""); return /^(https:\/\/[^\s]+|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/[^\s]*)?)$/i.test(s) ? s : ""; };
// Messages of the translation settings, in the 11 built-in languages.
export const MT = {"hi": {"Enter a server address starting with https://": "https:// से शुरू होने वाला सर्वर पता डालें", "Saved on this device.": "इस डिवाइस में सेव हो गया।", "Removed from this device.": "इस डिवाइस से हटा दिया गया।", "text blocks translated by machine. Check important details against the English.": "टेक्स्ट ब्लॉक मशीन से अनुवादित हुए। ज़रूरी बातें अंग्रेज़ी से मिला लें।", "A public server may need an API key, or you can run your own LibreTranslate.": "सार्वजनिक सर्वर को API कुंजी चाहिए हो सकती है, या आप अपना LibreTranslate चला सकते हैं।"}, "bn": {"Enter a server address starting with https://": "https:// দিয়ে শুরু হওয়া সার্ভারের ঠিকানা দিন", "Saved on this device.": "এই ডিভাইসে সেভ হয়েছে।", "Removed from this device.": "এই ডিভাইস থেকে সরানো হয়েছে।", "text blocks translated by machine. Check important details against the English.": "টেক্সট ব্লক মেশিনে অনূদিত হয়েছে। জরুরি তথ্য ইংরেজির সঙ্গে মিলিয়ে নিন।", "A public server may need an API key, or you can run your own LibreTranslate.": "পাবলিক সার্ভারে API কী লাগতে পারে, অথবা আপনি নিজের LibreTranslate চালাতে পারেন।"}, "de": {"Enter a server address starting with https://": "Gib eine Serveradresse ein, die mit https:// beginnt", "Saved on this device.": "Auf diesem Gerät gespeichert.", "Removed from this device.": "Von diesem Gerät entfernt.", "text blocks translated by machine. Check important details against the English.": "Textblöcke maschinell übersetzt. Prüfe wichtige Angaben am englischen Text.", "A public server may need an API key, or you can run your own LibreTranslate.": "Ein öffentlicher Server braucht vielleicht einen API-Schlüssel, oder du betreibst dein eigenes LibreTranslate."}, "es": {"Enter a server address starting with https://": "Escribe una dirección de servidor que empiece por https://", "Saved on this device.": "Guardado en este dispositivo.", "Removed from this device.": "Eliminado de este dispositivo.", "text blocks translated by machine. Check important details against the English.": "bloques de texto traducidos por máquina. Comprueba los datos importantes con el inglés.", "A public server may need an API key, or you can run your own LibreTranslate.": "Un servidor público puede pedir una clave de API, o puedes usar tu propio LibreTranslate."}, "fr": {"Enter a server address starting with https://": "Saisissez une adresse de serveur commençant par https://", "Saved on this device.": "Enregistré sur cet appareil.", "Removed from this device.": "Supprimé de cet appareil.", "text blocks translated by machine. Check important details against the English.": "blocs de texte traduits par machine. Vérifiez les points importants avec l'anglais.", "A public server may need an API key, or you can run your own LibreTranslate.": "Un serveur public peut demander une clé d'API, ou vous pouvez utiliser votre propre LibreTranslate."}, "kn": {"Enter a server address starting with https://": "https:// ಇಂದ ಆರಂಭವಾಗುವ ಸರ್ವರ್ ವಿಳಾಸ ನಮೂದಿಸಿ", "Saved on this device.": "ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ.", "Removed from this device.": "ಈ ಸಾಧನದಿಂದ ತೆಗೆದುಹಾಕಲಾಗಿದೆ.", "text blocks translated by machine. Check important details against the English.": "ಪಠ್ಯ ಭಾಗಗಳನ್ನು ಯಂತ್ರ ಅನುವಾದಿಸಿದೆ. ಮುಖ್ಯ ವಿವರಗಳನ್ನು ಇಂಗ್ಲಿಷ್‌ನೊಂದಿಗೆ ಹೋಲಿಸಿ ನೋಡಿ.", "A public server may need an API key, or you can run your own LibreTranslate.": "ಸಾರ್ವಜನಿಕ ಸರ್ವರ್‌ಗೆ API ಕೀ ಬೇಕಾಗಬಹುದು, ಅಥವಾ ನಿಮ್ಮದೇ LibreTranslate ನಡೆಸಬಹುದು."}, "ml": {"Enter a server address starting with https://": "https:// എന്ന് തുടങ്ങുന്ന സെർവർ വിലാസം നൽകുക", "Saved on this device.": "ഈ ഉപകരണത്തിൽ സേവ് ചെയ്തു.", "Removed from this device.": "ഈ ഉപകരണത്തിൽ നിന്ന് നീക്കി.", "text blocks translated by machine. Check important details against the English.": "ടെക്സ്റ്റ് ഭാഗങ്ങൾ യന്ത്രം വിവർത്തനം ചെയ്തു. പ്രധാന വിവരങ്ങൾ ഇംഗ്ലീഷുമായി ഒത്തുനോക്കുക.", "A public server may need an API key, or you can run your own LibreTranslate.": "പൊതു സെർവറിന് API കീ വേണ്ടിവന്നേക്കാം, അല്ലെങ്കിൽ സ്വന്തം LibreTranslate പ്രവർത്തിപ്പിക്കാം."}, "mr": {"Enter a server address starting with https://": "https:// ने सुरू होणारा सर्व्हर पत्ता टाका", "Saved on this device.": "या डिव्हाइसवर सेव्ह झाले.", "Removed from this device.": "या डिव्हाइसवरून काढले.", "text blocks translated by machine. Check important details against the English.": "मजकूर भाग यंत्राने भाषांतरित झाले. महत्त्वाचे तपशील इंग्रजीशी पडताळून पाहा.", "A public server may need an API key, or you can run your own LibreTranslate.": "सार्वजनिक सर्व्हरला API की लागू शकते, किंवा तुम्ही स्वतःचे LibreTranslate चालवू शकता."}, "ta": {"Enter a server address starting with https://": "https:// எனத் தொடங்கும் சர்வர் முகவரியை உள்ளிடவும்", "Saved on this device.": "இந்தச் சாதனத்தில் சேமிக்கப்பட்டது.", "Removed from this device.": "இந்தச் சாதனத்திலிருந்து நீக்கப்பட்டது.", "text blocks translated by machine. Check important details against the English.": "உரைப் பகுதிகள் இயந்திரத்தால் மொழிபெயர்க்கப்பட்டன. முக்கிய விவரங்களை ஆங்கிலத்துடன் சரிபார்க்கவும்.", "A public server may need an API key, or you can run your own LibreTranslate.": "பொது சர்வருக்கு API விசை தேவைப்படலாம், அல்லது உங்கள் சொந்த LibreTranslate-ஐ இயக்கலாம்."}, "te": {"Enter a server address starting with https://": "https:// తో మొదలయ్యే సర్వర్ చిరునామా నమోదు చేయండి", "Saved on this device.": "ఈ పరికరంలో సేవ్ అయింది.", "Removed from this device.": "ఈ పరికరం నుండి తొలగించబడింది.", "text blocks translated by machine. Check important details against the English.": "టెక్స్ట్ భాగాలు యంత్రం ద్వారా అనువదించబడ్డాయి. ముఖ్యమైన వివరాలను ఇంగ్లీష్‌తో సరిచూసుకోండి.", "A public server may need an API key, or you can run your own LibreTranslate.": "పబ్లిక్ సర్వర్‌కు API కీ అవసరం కావచ్చు, లేదా మీ సొంత LibreTranslate నడపవచ్చు."}, "ur": {"Enter a server address starting with https://": "https:// سے شروع ہونے والا سرور پتہ درج کریں", "Saved on this device.": "اس ڈیوائس میں محفوظ ہو گیا۔", "Removed from this device.": "اس ڈیوائس سے ہٹا دیا گیا۔", "text blocks translated by machine. Check important details against the English.": "ٹیکسٹ بلاک مشین سے ترجمہ ہوئے۔ اہم باتیں انگریزی سے ملا لیں۔", "A public server may need an API key, or you can run your own LibreTranslate.": "عوامی سرور کو API کلید درکار ہو سکتی ہے، یا آپ اپنا LibreTranslate چلا سکتے ہیں۔"}};
export const mt = (en) => t(en, MT);
export const SERVER_OK = /^(https:\/\/[^\s]+|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/[^\s]*)?)$/i;
export const canMachine = (lang) => lang !== "en" && !!safeServer();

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
const PACKLINE_T = { es: "Reglas: $1, versión $2. Escritas a partir de fuentes oficiales; aún sin revisar por un abogado (última revisión $3).", fr: "Règles : $1, version $2. Rédigées à partir de sources officielles ; pas encore relues par un avocat (dernière vérification $3).", de: "Regeln: $1, Version $2. Aus amtlichen Quellen geschrieben; noch nicht anwaltlich geprüft (zuletzt geprüft $3).", hi: "नियम: $1, संस्करण $2। आधिकारिक स्रोतों से लिखे गए; अभी किसी वकील ने नहीं जाँचे (आख़िरी जाँच $3)।", bn: "নিয়ম: $1, সংস্করণ $2। সরকারি উৎস থেকে লেখা; এখনও কোনও উকিল যাচাই করেননি (শেষ যাচাই $3)।", mr: "नियम: $1, आवृत्ती $2. अधिकृत स्रोतांवरून लिहिलेले; अजून वकिलाने पुनरावलोकन केलेले नाही (शेवटची तपासणी $3).", ur: "اصول: $1، ورژن $2۔ سرکاری ذرائع سے لکھے گئے؛ ابھی کسی وکیل نے جائزہ نہیں لیا (آخری جانچ $3)۔", te: "నియమాలు: $1, వెర్షన్ $2. అధికారిక మూలాల నుండి రాయబడింది; ఇంకా న్యాయవాది సమీక్షించలేదు (చివరి తనిఖీ $3).", ta: "விதிகள்: $1, பதிப்பு $2. அதிகாரப்பூர்வ மூலங்களிலிருந்து எழுதப்பட்டது; இன்னும் ஒரு வழக்கறிஞரால் மதிப்பாய்வு செய்யப்படவில்லை (கடைசியாகச் சரிபார்த்தது $3).", ml: "നിയമങ്ങൾ: $1, പതിപ്പ് $2. ഔദ്യോഗിക ഉറവിടങ്ങളിൽ നിന്ന് എഴുതിയത്; ഇതുവരെ ഒരു അഭിഭാഷകൻ അവലോകനം ചെയ്തിട്ടില്ല (അവസാനം പരിശോധിച്ചത് $3).", kn: "ನಿಯಮಗಳು: $1, ಆವೃತ್ತಿ $2. ಅಧಿಕೃತ ಮೂಲಗಳಿಂದ ಬರೆಯಲಾಗಿದೆ; ಇನ್ನೂ ವಕೀಲರು ಪರಿಶೀಲಿಸಿಲ್ಲ (ಕೊನೆಯ ಪರಿಶೀಲನೆ $3)." };
// Route titles that carry any app's name, so apps outside the full list read well too.
// $1, $2… are filled with the matching part, itself translated when the dictionary knows it.
const NAMED = [
  [/^e\.g\. (.+)$/, { hi: "जैसे $1", bn: "যেমন $1", es: "p. ej. $1", fr: "p. ex. $1", de: "z. B. $1", mr: "उदा. $1", ta: "எ.கா. $1", te: "ఉదా. $1", kn: "ಉದಾ. $1", ml: "ഉദാ. $1", ur: "مثلاً $1" }], // a sample like "e.g. 98765 43210"
  [/^Loaded (.+)$/, { hi: "$1 लोड हो गई", bn: "$1 লোড হয়েছে", es: "Cargado: $1", fr: "Chargé : $1", de: "Geladen: $1", mr: "$1 लोड झाले", ur: "$1 لوڈ ہو گیا", te: "$1 లోడ్ అయింది", ta: "$1 ஏற்றப்பட்டது", ml: "$1 ലോഡ് ചെയ്തു", kn: "$1 ಲೋಡ್ ಆಯಿತು" }],
  [/^Report it on (.+)$/, { hi: "$1 पर रिपोर्ट करें", bn: "$1-এ রিপোর্ট করুন" , es: "Denúncialo en $1", fr: "Signalez-le sur $1", de: "Melde es bei $1", mr: "$1 वर तक्रार करा", ur: "$1 پر اس کی رپورٹ کریں", te: "$1 లో రిపోర్ట్ చేయండి", ta: "$1-இல் புகாரளியுங்கள்", ml: "$1-ൽ റിപ്പോർട്ട് ചെയ്യുക", kn: "$1 ನಲ್ಲಿ ವರದಿ ಮಾಡಿ" }],
  [/^Escalate to (.+)'s grievance officer$/, { hi: "$1 के शिकायत अधिकारी तक ले जाएँ", bn: "$1-এর অভিযোগ অফিসারের কাছে নিয়ে যান" , es: "Escala al responsable de quejas de $1", fr: "Faire remonter au responsable des réclamations de $1", de: "An den Beschwerdebeauftragten von $1 weitergeben", mr: "$1 च्या तक्रार अधिकाऱ्याकडे पुढे न्या", ur: "$1 کے شکایتی افسر تک لے جائیں", te: "$1 ఫిర్యాదుల అధికారికి తీసుకెళ్లండి", ta: "$1-இன் குறைதீர்ப்பு அதிகாரியிடம் மேல்முறையீடு செய்யுங்கள்", ml: "$1-ന്റെ പരാതി പരിഹാര ഓഫീസർക്ക് മുന്നിലെത്തിക്കുക", kn: "$1 ನ ಕುಂದುಕೊರತೆ ಅಧಿಕಾರಿಗೆ ಮುಂದೊಯ್ಯಿರಿ" }],
  [/^Step (\d+) of (\d+)$/, { hi: "चरण $1 / $2", bn: "ধাপ $1 / $2" , es: "Paso $1 de $2", fr: "Étape $1 sur $2", de: "Schritt $1 von $2", mr: "टप्पा $1 / $2", ur: "قدم $1 / $2", te: "దశ $1 / $2", ta: "படி $1 / $2", ml: "ഘട്ടം $1 / $2", kn: "ಹಂತ $1 / $2" }],
  [/^On an app: (.+)$/, { hi: "ऐप पर: $1", bn: "অ্যাপে: $1" , es: "En una app: $1", fr: "Sur une appli : $1", de: "In einer App: $1", mr: "ॲपवर: $1", ur: "ایپ پر: $1", te: "యాప్‌లో: $1", ta: "ஒரு ஆப்பில்: $1", ml: "ഒരു ആപ്പിൽ: $1", kn: "ಆ್ಯಪ್‌ನಲ್ಲಿ: $1" }],
  [/^(.+): (yes|no)$/, { hi: "$1: $2", bn: "$1: $2" , es: "$1: $2", fr: "$1 : $2", de: "$1: $2", mr: "$1: $2", ur: "$1: $2", te: "$1: $2", ta: "$1: $2", ml: "$1: $2", kn: "$1: $2" }],
  [/^and (\d+) more$/, { hi: "और $1", bn: "আরও $1টি" , es: "y $1 más", fr: "et $1 de plus", de: "und $1 weitere", mr: "आणि आणखी $1", ur: "اور $1 مزید", te: "ఇంకా $1", ta: "மேலும் $1", ml: "കൂടാതെ $1 എണ്ണം കൂടി", kn: "ಮತ್ತು ಇನ್ನೂ $1" }],
  [/^(\d+) may fit$/, { hi: "$1 मिल सकती हैं", bn: "$1টি পেতে পারেন" , es: "$1 pueden encajar", fr: "$1 peuvent convenir", de: "$1 könnten passen", mr: "$1 लागू होऊ शकतात", ur: "$1 مناسب ہو سکتی ہیں", te: "$1 సరిపోవచ్చు", ta: "$1 பொருந்தலாம்", ml: "$1 എണ്ണം യോജിച്ചേക്കാം", kn: "$1 ಹೊಂದಬಹುದು" }],
  [/^(\d+) worth checking$/, { hi: "$1 जाँचने लायक", bn: "$1টি যাচাই করার মতো" , es: "$1 vale la pena revisar", fr: "$1 à vérifier", de: "$1 prüfenswert", mr: "$1 तपासण्यासारख्या", ur: "$1 دیکھنے کے لائق", te: "$1 చూడదగినవి", ta: "$1 பார்க்கத் தகுந்தவை", ml: "$1 എണ്ണം പരിശോധിക്കാവുന്നവ", kn: "$1 ನೋಡಲು ಯೋಗ್ಯ" }],
  [/^(\d+) don't fit$/, { hi: "$1 नहीं मिलतीं", bn: "$1টি মেলে না" , es: "$1 no encajan", fr: "$1 ne conviennent pas", de: "$1 passen nicht", mr: "$1 जुळत नाहीत", ur: "$1 میل نہیں کھاتیں", te: "$1 సరిపోవు", ta: "$1 பொருந்தவில்லை", ml: "$1 എണ്ണം യോജിക്കുന്നില്ല", kn: "$1 ಹೊಂದುವುದಿಲ್ಲ" }],
  [/^(\d+) of (\d+) done$/, { hi: "$2 में से $1 पूरे", bn: "$2টির মধ্যে $1টি হয়েছে" , es: "$1 de $2 hechas", fr: "$1 sur $2 faites", de: "$1 von $2 erledigt", mr: "$2 पैकी $1 पूर्ण", ur: "$2 میں سے $1 مکمل", te: "$2 లో $1 పూర్తయ్యాయి", ta: "$2-இல் $1 முடிந்தது", ml: "$2-ൽ $1 എണ്ണം പൂർത്തിയായി", kn: "$2 ರಲ್ಲಿ $1 ಮುಗಿದಿದೆ" }],
  [/^(\d+) of (\d+) covered$/, { hi: "$2 में से $1 पूरे", bn: "$2টির মধ্যে $1টি আছে" , es: "$1 de $2 cubiertas", fr: "$1 sur $2 couvertes", de: "$1 von $2 abgedeckt", mr: "$2 पैकी $1 समाविष्ट", ur: "$2 میں سے $1 شامل", te: "$2 లో $1 కవర్ అయ్యాయి", ta: "$2-இல் $1 உள்ளடக்கப்பட்டது", ml: "$2-ൽ $1 എണ്ണം ഉൾക്കൊള്ളുന്നു", kn: "$2 ರಲ್ಲಿ $1 ಒಳಗೊಂಡಿದೆ" }],
  [/^(\d+) covered$/, { hi: "$1 पूरे", bn: "$1টি আছে" , es: "$1 cubiertas", fr: "$1 couvertes", de: "$1 abgedeckt", mr: "$1 समाविष्ट", ur: "$1 شامل", te: "$1 కవర్ అయ్యాయి", ta: "$1 உள்ளடக்கப்பட்டது", ml: "$1 എണ്ണം ഉൾക്കൊള്ളുന്നു", kn: "$1 ಒಳಗೊಂಡಿದೆ" }],
  [/^(\d+) partly$/, { hi: "$1 आंशिक", bn: "$1টি আংশিক" , es: "$1 en parte", fr: "$1 en partie", de: "$1 teilweise", mr: "$1 अंशतः", ur: "$1 جزوی", te: "$1 పాక్షికంగా", ta: "$1 ஓரளவு", ml: "$1 എണ്ണം ഭാഗികം", kn: "$1 ಭಾಗಶಃ" }],
  [/^(\d+) missing$/, { hi: "$1 छूटे हुए", bn: "$1টি নেই" , es: "$1 ausentes", fr: "$1 manquantes", de: "$1 fehlend", mr: "$1 राहिलेले", ur: "$1 غائب", te: "$1 లేవు", ta: "$1 விடுபட்டது", ml: "$1 എണ്ണം വിട്ടുപോയി", kn: "$1 ಕಾಣೆಯಾಗಿದೆ" }],
  [/^(\d+) may not apply$/, { hi: "$1 शायद लागू नहीं", bn: "$1টি হয়তো প্রযোজ্য নয়" , es: "$1 quizá no se aplican", fr: "$1 peut-être sans objet", de: "$1 gelten vielleicht nicht", mr: "$1 कदाचित लागू नाहीत", ur: "$1 شاید لاگو نہ ہوں", te: "$1 వర్తించకపోవచ్చు", ta: "$1 பொருந்தாமல் இருக்கலாம்", ml: "$1 എണ്ണം ബാധകമായേക്കില്ല", kn: "$1 ಅನ್ವಯಿಸದಿರಬಹುದು" }],
  [/^(\d+) of (\d+) laws and (\d+) routes match\.$/, { hi: "$2 में से $1 कानून और $3 रास्ते मेल खाते हैं।", bn: "$2টির মধ্যে $1টি আইন আর $3টি পথ মেলে।" , es: "Coinciden $1 de $2 leyes y $3 rutas.", fr: "$1 lois sur $2 et $3 parcours correspondent.", de: "$1 von $2 Gesetzen und $3 Wege passen.", mr: "$2 पैकी $1 कायदे आणि $3 मार्ग जुळतात.", ur: "$2 میں سے $1 قوانین اور $3 راستے میل کھاتے ہیں۔", te: "$2 చట్టాలలో $1, $3 మార్గాలు సరిపోలాయి.", ta: "$2-இல் $1 சட்டங்களும் $3 வழிகளும் பொருந்துகின்றன.", ml: "$2 നിയമങ്ങളിൽ $1 എണ്ണവും $3 വഴികളും യോജിക്കുന്നു.", kn: "$2 ರಲ್ಲಿ $1 ಕಾನೂನುಗಳು ಮತ್ತು $3 ದಾರಿಗಳು ಹೊಂದುತ್ತವೆ." }],
  [/^Haq checked (\d+) central schemes against these answers\.$/, { hi: "हक़ ने इन जवाबों पर $1 केंद्रीय योजनाएँ जाँचीं।", bn: "হক এই উত্তরগুলো দিয়ে $1টি কেন্দ্রীয় প্রকল্প যাচাই করেছে।" , es: "Haq revisó $1 programas centrales con estas respuestas.", fr: "Haq a vérifié $1 programmes centraux avec ces réponses.", de: "Haq hat $1 zentrale Programme mit diesen Antworten geprüft.", mr: "Haq ने या उत्तरांवर $1 केंद्रीय योजना तपासल्या.", ur: "Haq نے ان جوابوں پر $1 مرکزی اسکیمیں جانچیں۔", te: "ఈ జవాబులతో Haq $1 కేంద్ర పథకాలను తనిఖీ చేసింది.", ta: "இந்தப் பதில்களுடன் Haq $1 மத்திய திட்டங்களைச் சரிபார்த்தது.", ml: "ഈ ഉത്തരങ്ങൾ അനുസരിച്ച് Haq $1 കേന്ദ്ര പദ്ധതികൾ പരിശോധിച്ചു.", kn: "ಈ ಉತ್ತರಗಳ ಆಧಾರದಲ್ಲಿ Haq $1 ಕೇಂದ್ರ ಯೋಜನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿತು." }],
  [/^For (.+), keep ready:$/, { hi: "$1 के लिए तैयार रखें:", bn: "$1-এর জন্য তৈরি রাখুন:" , es: "Para $1, ten listo:", fr: "Pour $1, préparez :", de: "Für $1 bereithalten:", mr: "$1 साठी हे तयार ठेवा:", ur: "$1 کے لیے یہ تیار رکھیں:", te: "$1 కోసం, ఇవి సిద్ధంగా ఉంచుకోండి:", ta: "$1-க்குத் தயாராக வையுங்கள்:", ml: "$1-ന് തയ്യാറാക്കി വയ്ക്കേണ്ടവ:", kn: "$1 ಗಾಗಿ, ಇವುಗಳನ್ನು ಸಿದ್ಧವಾಗಿಡಿ:" }],
  [/^Example of a reason: (.+?): (.+)$/, { hi: "वजह का एक उदाहरण: $1: $2", bn: "কারণের একটি উদাহরণ: $1: $2" , es: "Ejemplo de motivo: $1: $2", fr: "Exemple de raison : $1 : $2", de: "Beispiel für einen Grund: $1: $2", mr: "कारणाचे एक उदाहरण: $1: $2", ur: "وجہ کی ایک مثال: $1: $2", te: "కారణానికి ఒక ఉదాహరణ: $1: $2", ta: "காரணத்திற்கு ஒரு உதாரணம்: $1: $2", ml: "ഒരു കാരണത്തിന്റെ ഉദാഹരണം: $1: $2", kn: "ಕಾರಣದ ಉದಾಹರಣೆ: $1: $2" }],
  [/^Haq shows official deadlines too, for example: (.+)$/, { hi: "हक़ आधिकारिक समय-सीमा भी दिखाता है, जैसे: $1", bn: "হক সরকারি সময়সীমাও দেখায়, যেমন: $1" , es: "Haq también muestra plazos oficiales, por ejemplo: $1", fr: "Haq montre aussi les délais officiels, par exemple : $1", de: "Haq zeigt auch amtliche Fristen, zum Beispiel: $1", mr: "Haq अधिकृत मुदतीही दाखवते, उदाहरणार्थ: $1", ur: "Haq سرکاری ڈیڈ لائنز بھی دکھاتا ہے، مثلاً: $1", te: "Haq అధికారిక గడువులను కూడా చూపిస్తుంది, ఉదాహరణకు: $1", ta: "Haq அதிகாரப்பூர்வ காலக்கெடுக்களையும் காட்டுகிறது, உதாரணமாக: $1", ml: "Haq ഔദ്യോഗിക സമയപരിധികളും കാണിക്കുന്നു, ഉദാഹരണത്തിന്: $1", kn: "Haq ಅಧಿಕೃತ ಗಡುವುಗಳನ್ನೂ ತೋರಿಸುತ್ತದೆ, ಉದಾಹರಣೆಗೆ: $1" }],
  [/^Matched sentence, as evidence: (.+)$/, { hi: "मिला हुआ वाक्य, सबूत के तौर पर: $1", bn: "মিলে যাওয়া বাক্য, প্রমাণ হিসেবে: $1" , es: "Frase que coincidió, como prueba: $1", fr: "Phrase trouvée, comme preuve : $1", de: "Passender Satz, als Beleg: $1", mr: "जुळलेले वाक्य, पुरावा म्हणून: $1", ur: "ملنے والا جملہ، ثبوت کے طور پر: $1", te: "సరిపోలిన వాక్యం, ఆధారంగా: $1", ta: "பொருந்திய வாக்கியம், ஆதாரமாக: $1", ml: "പൊരുത്തപ്പെട്ട വാക്യം, തെളിവായി: $1", kn: "ಸಾಕ್ಷ್ಯವಾಗಿ, ಹೊಂದಿಕೆಯಾದ ವಾಕ್ಯ: $1" }],
  [/^Complaints ready for (.+), its grievance officer, the police and free legal aid\.$/, { hi: "$1, उसके शिकायत अधिकारी, पुलिस और मुफ़्त कानूनी मदद के लिए शिकायतें तैयार हैं।", bn: "$1, তার অভিযোগ অফিসার, পুলিশ আর বিনামূল্যে আইনি সাহায্যের জন্য অভিযোগ তৈরি।" , es: "Denuncias listas para $1, su responsable de quejas, la policía y la asistencia jurídica gratuita.", fr: "Plaintes prêtes pour $1, son responsable des réclamations, la police et l'aide juridique gratuite.", de: "Beschwerden fertig für $1, den Beschwerdebeauftragten, die Polizei und die kostenlose Rechtshilfe.", mr: "$1, त्याचा तक्रार अधिकारी, पोलीस आणि मोफत कायदेशीर मदत यांच्यासाठी तक्रारी तयार.", ur: "$1، اس کے شکایتی افسر، پولیس اور مفت قانونی امداد کے لیے شکایتیں تیار ہیں۔", te: "$1, దాని ఫిర్యాదుల అధికారి, పోలీసులు, ఉచిత న్యాయ సహాయం కోసం ఫిర్యాదులు సిద్ధంగా ఉన్నాయి.", ta: "$1, அதன் குறைதீர்ப்பு அதிகாரி, காவல்துறை, இலவச சட்ட உதவி ஆகியவற்றுக்குப் புகார்கள் தயார்.", ml: "$1, അതിന്റെ പരാതി പരിഹാര ഓഫീസർ, പോലീസ്, സൗജന്യ നിയമ സഹായം എന്നിവർക്കുള്ള പരാതികൾ തയ്യാർ.", kn: "$1, ಅದರ ಕುಂದುಕೊರತೆ ಅಧಿಕಾರಿ, ಪೊಲೀಸ್ ಮತ್ತು ಉಚಿತ ಕಾನೂನು ನೆರವಿಗಾಗಿ ದೂರುಗಳು ಸಿದ್ಧ." }],
  [/^(.+)'s own rules$/, { hi: "$1 के अपने नियम", bn: "$1-এর নিজের নিয়ম", es: "Las propias normas de $1", fr: "Les règles de $1", de: "Eigene Regeln von $1", mr: "$1 चे स्वतःचे नियम", ur: "$1 کے اپنے اصول", te: "$1 సొంత నియమాలు", ta: "$1-இன் சொந்த விதிகள்", ml: "$1-ന്റെ സ്വന്തം നിയമങ്ങൾ", kn: "$1 ನ ಸ್ವಂತ ನಿಯಮಗಳು" }],
  [/^Written from official sources; not yet reviewed by a lawyer \(last checked ([\d-]+)\)$/, { hi: "आधिकारिक स्रोतों से लिखा गया; अभी किसी वकील ने नहीं जाँचा (आख़िरी जाँच $1)", bn: "সরকারি উৎস থেকে লেখা; এখনও কোনও উকিল যাচাই করেননি (শেষ যাচাই $1)", es: "Escrito a partir de fuentes oficiales; aún sin revisar por un abogado (última revisión $1)", fr: "Rédigé à partir de sources officielles ; pas encore relu par un avocat (dernière vérification $1)", de: "Aus amtlichen Quellen geschrieben; noch nicht anwaltlich geprüft (zuletzt geprüft $1)", mr: "अधिकृत स्रोतांवरून लिहिलेले; अजून वकिलाने पुनरावलोकन केलेले नाही (शेवटची तपासणी $1)", ur: "سرکاری ذرائع سے لکھا گیا؛ ابھی کسی وکیل نے جائزہ نہیں لیا (آخری جانچ $1)", te: "అధికారిక మూలాల నుండి రాయబడింది; ఇంకా న్యాయవాది సమీక్షించలేదు (చివరి తనిఖీ $1)", ta: "அதிகாரப்பூர்வ மூலங்களிலிருந்து எழுதப்பட்டது; இன்னும் ஒரு வழக்கறிஞரால் மதிப்பாய்வு செய்யப்படவில்லை (கடைசியாகச் சரிபார்த்தது $1)", ml: "ഔദ്യോഗിക ഉറവിടങ്ങളിൽ നിന്ന് എഴുതിയത്; ഇതുവരെ ഒരു അഭിഭാഷകൻ അവലോകനം ചെയ്തിട്ടില്ല (അവസാനം പരിശോധിച്ചത് $1)", kn: "ಅಧಿಕೃತ ಮೂಲಗಳಿಂದ ಬರೆಯಲಾಗಿದೆ; ಇನ್ನೂ ವಕೀಲರು ಪರಿಶೀಲಿಸಿಲ್ಲ (ಕೊನೆಯ ಪರಿಶೀಲನೆ $1)" }],
  [/^Location recorded, accurate to about (\d+) m\.$/, { hi: "लोकेशन दर्ज हो गई, लगभग $1 मीटर तक सही।", bn: "লোকেশন রেকর্ড হয়েছে, প্রায় $1 মিটার পর্যন্ত ঠিক।", es: "Ubicación guardada, con unos $1 m de precisión.", fr: "Position enregistrée, précise à environ $1 m.", de: "Standort erfasst, auf etwa $1 m genau.", mr: "लोकेशन नोंदवले, सुमारे $1 m पर्यंत अचूक.", ur: "لوکیشن درج ہو گئی، تقریباً $1 میٹر تک درست۔", te: "లొకేషన్ నమోదైంది, సుమారు $1 మీటర్ల కచ్చితత్వంతో.", ta: "இருப்பிடம் பதிவு செய்யப்பட்டது, சுமார் $1 m வரை துல்லியம்.", ml: "ലൊക്കേഷൻ രേഖപ്പെടുത്തി, ഏകദേശം $1 മീറ്റർ വരെ കൃത്യത.", kn: "ಸ್ಥಳ ದಾಖಲಾಗಿದೆ, ಸುಮಾರು $1 m ವರೆಗೆ ನಿಖರ." }],
  [/^Live: accurate to about (\d+) m$/, { hi: "लाइव: लगभग $1 मीटर तक सही", bn: "লাইভ: প্রায় $1 মিটার পর্যন্ত ঠিক", es: "En vivo: unos $1 m de precisión", fr: "En direct : précise à environ $1 m", de: "Live: auf etwa $1 m genau", mr: "लाइव्ह: सुमारे $1 m पर्यंत अचूक", ur: "لائیو: تقریباً $1 میٹر تک درست", te: "లైవ్: సుమారు $1 మీటర్ల కచ్చితత్వం", ta: "நேரடி: சுமார் $1 m வரை துல்லியம்", ml: "തത്സമയം: ഏകദേശം $1 മീറ്റർ വരെ കൃത്യത", kn: "ಲೈವ್: ಸುಮಾರು $1 m ವರೆಗೆ ನಿಖರ" }],
  [/^Live: accurate to about (\d+) m, improving…$/, { hi: "लाइव: लगभग $1 मीटर तक सही, और सटीक हो रही है…", bn: "লাইভ: প্রায় $1 মিটার পর্যন্ত ঠিক, আরও নিখুঁত হচ্ছে…", es: "En vivo: unos $1 m de precisión, mejorando…", fr: "En direct : précise à environ $1 m, en cours d'amélioration…", de: "Live: auf etwa $1 m genau, wird genauer …", mr: "लाइव्ह: सुमारे $1 m पर्यंत अचूक, सुधारत आहे…", ur: "لائیو: تقریباً $1 میٹر تک درست، بہتر ہو رہی ہے…", te: "లైవ్: సుమారు $1 మీటర్ల కచ్చితత్వం, మెరుగవుతోంది…", ta: "நேரடி: சுமார் $1 m வரை துல்லியம், மேம்பட்டு வருகிறது…", ml: "തത്സമയം: ഏകദേശം $1 മീറ്റർ വരെ കൃത്യത, മെച്ചപ്പെടുന്നു…", kn: "ಲೈವ್: ಸುಮಾರು $1 m ವರೆಗೆ ನಿಖರ, ಇನ್ನಷ್ಟು ನಿಖರವಾಗುತ್ತಿದೆ…" }],
  [/^Live, accurate to about (\d+) m$/, { hi: "लाइव, लगभग $1 मीटर तक सही", bn: "লাইভ, প্রায় $1 মিটার পর্যন্ত ঠিক", es: "En vivo, unos $1 m de precisión", fr: "En direct, précise à environ $1 m", de: "Live, auf etwa $1 m genau", mr: "लाइव्ह, सुमारे $1 m पर्यंत अचूक", ur: "لائیو، تقریباً $1 میٹر تک درست", te: "లైవ్, సుమారు $1 మీటర్ల కచ్చితత్వం", ta: "நேரடி, சுமார் $1 m வரை துல்லியம்", ml: "തത്സമയം, ഏകദേശം $1 മീറ്റർ വരെ കൃത്യത", kn: "ಲೈವ್, ಸುಮಾರು $1 m ವರೆಗೆ ನಿಖರ" }],
  [/^Near (.+) ·$/, { hi: "$1 के पास ·", bn: "$1-এর কাছে ·", es: "Cerca de $1 ·", fr: "Près de $1 ·", de: "In der Nähe von $1 ·", mr: "$1 जवळ ·", ur: "$1 کے پاس ·", te: "$1 దగ్గర ·", ta: "$1 அருகில் ·", ml: "$1-ന് സമീപം ·", kn: "$1 ಹತ್ತಿರ ·" }],
  [/^₹([\d,]+) a month$/, { hi: "₹$1 महीना", bn: "মাসে ₹$1" , es: "₹$1 al mes", fr: "₹$1 par mois", de: "₹$1 im Monat", mr: "दरमहा ₹$1", ur: "₹$1 ماہانہ", te: "నెలకు ₹$1", ta: "மாதம் ₹$1", ml: "മാസം ₹$1", kn: "ತಿಂಗಳಿಗೆ ₹$1" }],
  [/^Haq (\S+) · (\d+) rule packs · rules last reviewed ([\d-]+) · each pack checked against its published fingerprint\.$/, { hi: "हक़ $1 · $2 नियम पैक · नियम आख़िरी बार जाँचे गए $3 · हर पैक उसके प्रकाशित फ़िंगरप्रिंट से जाँचा गया।", bn: "হক $1 · $2টি নিয়ম প্যাক · নিয়ম শেষ যাচাই $3 · প্রতিটি প্যাক তার প্রকাশিত ফিঙ্গারপ্রিন্টের সঙ্গে মিলিয়ে যাচাই করা।" , es: "Haq $1 · $2 paquetes de reglas · reglas revisadas por última vez el $3 · cada paquete comprobado con su huella publicada.", fr: "Haq $1 · $2 paquets de règles · règles relues le $3 · chaque paquet vérifié avec son empreinte publiée.", de: "Haq $1 · $2 Regelpakete · Regeln zuletzt geprüft am $3 · jedes Paket mit seinem veröffentlichten Fingerabdruck geprüft.", mr: "Haq $1 · $2 नियम-संच · नियमांचे शेवटचे पुनरावलोकन $3 · प्रत्येक संच त्याच्या प्रकाशित फिंगरप्रिंटशी तपासला.", ur: "Haq $1 · $2 رول پیکس · اصولوں کا آخری جائزہ $3 · ہر پیک اس کے شائع شدہ فنگر پرنٹ سے جانچا گیا۔", te: "Haq $1 · $2 రూల్ ప్యాక్‌లు · నియమాలు చివరిగా సమీక్షించినది $3 · ప్రతి ప్యాక్ దాని ప్రచురించిన వేలిముద్రతో తనిఖీ చేయబడింది.", ta: "Haq $1 · $2 விதித் தொகுப்புகள் · விதிகள் கடைசியாக மதிப்பாய்வு செய்யப்பட்டது $3 · ஒவ்வொரு தொகுப்பும் அதன் வெளியிடப்பட்ட கைரேகையுடன் சரிபார்க்கப்பட்டது.", ml: "Haq $1 · $2 റൂൾ പാക്കുകൾ · നിയമങ്ങൾ അവസാനം അവലോകനം ചെയ്തത് $3 · ഓരോ പാക്കും അതിന്റെ പ്രസിദ്ധീകരിച്ച വിരലടയാളവുമായി ഒത്തുനോക്കി.", kn: "Haq $1 · $2 ನಿಯಮ ಪ್ಯಾಕ್‌ಗಳು · ನಿಯಮಗಳನ್ನು ಕೊನೆಯದಾಗಿ ಪರಿಶೀಲಿಸಿದ್ದು $3 · ಪ್ರತಿಯೊಂದು ಪ್ಯಾಕ್ ಅನ್ನು ಅದರ ಪ್ರಕಟಿತ ಬೆರಳಚ್ಚಿನೊಂದಿಗೆ ಪರಿಶೀಲಿಸಲಾಗಿದೆ." }],
  [/^Rules version ([\d.]+) · Written from official sources; not yet reviewed by a lawyer \(last checked ([\d-]+)\) ·$/, { hi: "नियम संस्करण $1 · आधिकारिक स्रोतों से लिखा गया; अभी किसी वकील ने नहीं जाँचा (आख़िरी जाँच $2) ·", bn: "নিয়ম সংস্করণ $1 · সরকারি উৎস থেকে লেখা; এখনও কোনও উকিল যাচাই করেননি (শেষ যাচাই $2) ·" , es: "Reglas, versión $1 · Escrito a partir de fuentes oficiales; aún sin revisar por un abogado (última revisión $2) ·", fr: "Règles, version $1 · Rédigé à partir de sources officielles ; pas encore relu par un avocat (dernière vérification $2) ·", de: "Regeln, Version $1 · Aus amtlichen Quellen geschrieben; noch nicht anwaltlich geprüft (zuletzt geprüft $2) ·", mr: "नियम आवृत्ती $1 · अधिकृत स्रोतांवरून लिहिलेले; अजून वकिलाने पुनरावलोकन केलेले नाही (शेवटची तपासणी $2) ·", ur: "اصولوں کا ورژن $1 · سرکاری ذرائع سے لکھا گیا؛ ابھی کسی وکیل نے جائزہ نہیں لیا (آخری جانچ $2) ·", te: "నియమాల వెర్షన్ $1 · అధికారిక మూలాల నుండి రాయబడింది; ఇంకా న్యాయవాది సమీక్షించలేదు (చివరి తనిఖీ $2) ·", ta: "விதிகள் பதிப்பு $1 · அதிகாரப்பூர்வ மூலங்களிலிருந்து எழுதப்பட்டது; இன்னும் ஒரு வழக்கறிஞரால் மதிப்பாய்வு செய்யப்படவில்லை (கடைசியாகச் சரிபார்த்தது $2) ·", ml: "നിയമങ്ങളുടെ പതിപ്പ് $1 · ഔദ്യോഗിക ഉറവിടങ്ങളിൽ നിന്ന് എഴുതിയത്; ഇതുവരെ ഒരു അഭിഭാഷകൻ അവലോകനം ചെയ്തിട്ടില്ല (അവസാനം പരിശോധിച്ചത് $2) ·", kn: "ನಿಯಮಗಳ ಆವೃತ್ತಿ $1 · ಅಧಿಕೃತ ಮೂಲಗಳಿಂದ ಬರೆಯಲಾಗಿದೆ; ಇನ್ನೂ ವಕೀಲರು ಪರಿಶೀಲಿಸಿಲ್ಲ (ಕೊನೆಯ ಪರಿಶೀಲನೆ $2) ·" }],
];
// Other dictionaries (for example a rule pack's own Hindi and Bengali) can join the lookup.
const EXTRA = [];
export function addDictionary(dict) { if (dict && !EXTRA.includes(dict)) EXTRA.push(dict); }
// Translate the page again, for a page whose own dictionary arrives after the first pass.
export function refreshPage() { if (typeof document !== "undefined" && document.body) applyBuiltIn(currentLang()); }
const GRIEV = /^Grievance officer: (.*) · Written from official sources; not yet reviewed by a lawyer \(last checked ([\d-]+)\)$/;
const GRIEV_T = { es: "Responsable de quejas: $1 · Escrito a partir de fuentes oficiales; aún sin revisar por un abogado (última revisión $2)", fr: "Responsable des réclamations : $1 · Rédigé à partir de sources officielles ; pas encore relu par un avocat (dernière vérification $2)", de: "Beschwerdebeauftragter: $1 · Aus amtlichen Quellen geschrieben; noch nicht anwaltlich geprüft (zuletzt geprüft $2)", hi: "शिकायत अधिकारी: $1 · आधिकारिक स्रोतों से लिखा गया; अभी किसी वकील ने नहीं जाँचा (आख़िरी जाँच $2)", bn: "অভিযোগ অফিসার: $1 · সরকারি উৎস থেকে লেখা; এখনও কোনও উকিল যাচাই করেননি (শেষ যাচাই $2)", mr: "तक्रार अधिकारी: $1 · अधिकृत स्रोतांवरून लिहिलेले; अजून वकिलाने पुनरावलोकन केलेले नाही (शेवटची तपासणी $2)", ur: "شکایتی افسر: $1 · سرکاری ذرائع سے لکھا گیا؛ ابھی کسی وکیل نے جائزہ نہیں لیا (آخری جانچ $2)", te: "ఫిర్యాదుల అధికారి: $1 · అధికారిక మూలాల నుండి రాయబడింది; ఇంకా న్యాయవాది సమీక్షించలేదు (చివరి తనిఖీ $2)", ta: "குறைதீர்ப்பு அதிகாரி: $1 · அதிகாரப்பூர்வ மூலங்களிலிருந்து எழுதப்பட்டது; இன்னும் ஒரு வழக்கறிஞரால் மதிப்பாய்வு செய்யப்படவில்லை (கடைசியாகச் சரிபார்த்தது $2)", ml: "പരാതി പരിഹാര ഓഫീസർ: $1 · ഔദ്യോഗിക ഉറവിടങ്ങളിൽ നിന്ന് എഴുതിയത്; ഇതുവരെ ഒരു അഭിഭാഷകൻ അവലോകനം ചെയ്തിട്ടില്ല (അവസാനം പരിശോധിച്ചത് $2)", kn: "ಕುಂದುಕೊರತೆ ಅಧಿಕಾರಿ: $1 · ಅಧಿಕೃತ ಮೂಲಗಳಿಂದ ಬರೆಯಲಾಗಿದೆ; ಇನ್ನೂ ವಕೀಲರು ಪರಿಶೀಲಿಸಿಲ್ಲ (ಕೊನೆಯ ಪರಿಶೀಲನೆ $2)" };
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
  document.documentElement.dir = lang === "ur" ? "rtl" : "ltr"; // Urdu reads right to left
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    if (!english.has(el)) english.set(el, el.textContent);
    const t = lang !== "en" && own(STRINGS[lang], el.dataset.i18n);
    el.textContent = t || english.get(el);
  });
  translatePage(document.body, lang);
  // The tab title and the language switch's name (kept out of page translation) follow the language too.
  if (!english.has(document)) english.set(document, document.title);
  document.title = (lang !== "en" && lookup(english.get(document), lang)) || english.get(document);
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
      if (typed.some((v) => n.nodeValue.includes(v) || (v.length >= 20 && n.nodeValue.includes(v.slice(0, 20))))) return NodeFilter.FILTER_REJECT; // also a typed line that the page shows cut short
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
  if (lang === "en" || !server) return 0; // nothing is sent anywhere until a server was saved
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
    <button type="button" class="theme-toggle" id="theme-toggle" aria-pressed="false" title="Dark mode" aria-label="Dark mode"><span class="tt-sun" aria-hidden="true">${icon("sun")}</span><span class="tt-moon" aria-hidden="true">${icon("moon")}</span></button>
    <details class="mt-help"><summary aria-label="How translation works" title="How translation works"><span aria-hidden="true">i</span></summary><div class="mt-pop">
      <h3 data-i18n="lang.help.title">Read Haq in your language</h3>
      <p data-i18n="lang.help.builtin">11 languages besides English are built in. Pick one with the language switch at the top. It works even without internet, and nothing is sent anywhere.</p>
      <p data-i18n="lang.help.other">Another language? The easiest way is your phone's or browser's own Translate:</p>
      <ul><li data-i18n="lang.help.chromephone">Chrome on a phone: tap ⋮ at the top right, then Translate, and pick your language.</li><li data-i18n="lang.help.chromepc">Chrome or Edge on a computer: right-click the page and choose Translate.</li><li data-i18n="lang.help.safari">Safari on iPhone: tap the aA button in the address bar, then Translate (if your iPhone offers it).</li></ul>
      <p class="mt-tip" data-i18n="lang.help.warn">Tip: your browser's Translate may send the page's text to the company behind the browser. Use it to read, and turn it off before you type personal details.</p>
      <p data-i18n="lang.help.own">Haq's own page translation keeps what you type private: open Settings, add a LibreTranslate server and its API key, then tap Translate the whole page. A key can be bought from libretranslate.com, or someone technical can set up a free LibreTranslate server for you.</p>
      <p class="muted" data-i18n="lang.help.ref">If something matters, check the English. It is the reference.</p>
    </div></details>
    <details class="mt-settings"><summary data-i18n="lang.settings">Settings</summary><div class="mt-pop">
      <div id="tips-set"></div>
      <h4 class="mt-h" data-i18n="lang.mt.h">Machine translation</h4>
      <button type="button" class="btn ghost small" id="mt-go" data-i18n="lang.machine"${canMachine(lang) ? "" : " hidden"}>Translate the whole page (machine translation)</button>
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
  document.getElementById("mt-server").value = store.get("lt.server", ""); document.getElementById("mt-server").placeholder = SERVER_HINT;
  const select = document.getElementById("lang-select");
  select.addEventListener("change", async () => {
    try { await loadLang(select.value); } catch { /* not reachable: labels stay as they are */ }
    store.set("lang", select.value);
    restoreMachine();
    applyBuiltIn(select.value);
    document.getElementById("mt-go").hidden = !canMachine(select.value);
    document.dispatchEvent(new CustomEvent("haq:lang", { detail: select.value }));
  });
  bar.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; const d = bar.querySelector("details[open]"); if (d) { d.open = false; d.querySelector("summary").focus(); e.stopPropagation(); } });
  document.getElementById("mt-save").addEventListener("click", () => {
    const server = document.getElementById("mt-server").value.trim();
    if (!server) { try { localStorage.removeItem("haq.lt.server"); localStorage.removeItem("haq.lt.key"); } catch { /* ignore */ } document.getElementById("mt-key").value = ""; document.getElementById("mt-msg").textContent = mt("Removed from this device."); document.getElementById("mt-go").hidden = true; return; }
    if (!SERVER_OK.test(server)) { document.getElementById("mt-msg").textContent = mt("Enter a server address starting with https://"); return; }
    store.set("lt.server", server);
    store.set("lt.key", document.getElementById("mt-key").value.trim());
    document.getElementById("mt-msg").textContent = mt("Saved on this device."); document.getElementById("mt-go").hidden = !canMachine(select.value);
  });
  document.getElementById("mt-go").addEventListener("click", async () => {
    const msg = document.getElementById("mt-msg");
    try {
      const n = await machineTranslate(select.value);
      msg.textContent = `${n} ${mt("text blocks translated by machine. Check important details against the English.")}`;
    } catch (e) {
      msg.textContent = `${e.message} (${mt("A public server may need an API key, or you can run your own LibreTranslate.")})`;
      bar.querySelector(".mt-settings").open = true;
    }
  });
  applyBuiltIn(lang);
}

// An offer to switch language, shown inside the page (browsers' own translate
// prompts are often turned off or blocked). It appears once, until the person
// picks a language or says no, and only when the browser's language is not English.
// The 11 built-in languages switch at once; for any other
// language it points to the "i" help on reading Haq in your language.
const OFFER = {
  hi: ["हक़ को हिन्दी में पढ़ें?", "हाँ, हिन्दी में", "नहीं, धन्यवाद"],
  bn: ["হক বাংলায় পড়বেন?", "হ্যাঁ, বাংলায়", "না, ধন্যবাদ"],
  es: ["¿Leer Haq en español?", "Sí, en español", "No, gracias"],
  fr: ["Lire Haq en français ?", "Oui, en français", "Non, merci"],
  de: ["Haq auf Deutsch lesen?", "Ja, auf Deutsch", "Nein, danke"],
  mr: ["Haq मराठीत वाचायचे?", "हो, मराठीत", "नको, धन्यवाद"],
  ta: ["Haq-ஐ தமிழில் படிக்கவா?", "ஆம், தமிழில்", "வேண்டாம், நன்றி"],
  te: ["Haq ను తెలుగులో చదవాలా?", "అవును, తెలుగులో", "వద్దు, ధన్యవాదాలు"],
  kn: ["Haq ಅನ್ನು ಕನ್ನಡದಲ್ಲಿ ಓದುವಿರಾ?", "ಹೌದು, ಕನ್ನಡದಲ್ಲಿ", "ಬೇಡ, ಧನ್ಯವಾದ"],
  ml: ["Haq മലയാളത്തിൽ വായിക്കണോ?", "അതെ, മലയാളത്തിൽ", "വേണ്ട, നന്ദി"],
  ur: ["Haq کو اردو میں پڑھیں؟", "ہاں، اردو میں", "نہیں، شکریہ"],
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
  if (which !== "other") { box.lang = which; box.dir = which === "ur" ? "rtl" : "ltr"; }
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
