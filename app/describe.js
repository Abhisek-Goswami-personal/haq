// "Describe it in your own words": reads a sentence typed on this device and suggests
// answers (Schemes) or the industry and regions (Compliance map). Pure functions; nothing
// is sent anywhere. Haq only suggests: the person checks the answers and taps to use them.

const ASCII = (s) => String(s || "")
  .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966))
  .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x9e6));
const norm = (s) => ASCII(s).normalize("NFC").toLowerCase();
const has = (text, words) => words.find((w) => (w instanceof RegExp ? w.test(text) : text.includes(w)));

// ---------- Schemes: a person ----------
const SEX = [
  ["transgender", [/\btrans(gender)?\b/, "kinnar", "hijra", "किन्नर", "ट्रांसजेंडर", "ট্রান্সজেন্ডার", "transgénero", "transgenre"]],
  ["woman", [/\b(woman|women|female|lady|girl|widow|mahila|aurat)\b|(?<!\b(?:my|our|his|her|their|your)\s)\b(?:mother|wife)\b/, "महिला", "औरत", "माँ", "मेरी माँ", "मैं एक लड़की", "মহিলা", "মেয়ে", /\b(mujer|femme|frau|witwe)\b/, "विधवा", "বিধবা"]],
  ["man", [/\b(man|male|aadmi|purush)\b|(?<!\b(?:my|our|his|her|their|your)\s)\b(?:father|husband)\b/, "पुरुष", "आदमी", "পুরুষ", /\b(hombre|homme|mann)\b/]],
];
const WORK = [
  ["none", [/\b(unemployed|jobless|looking for (a )?(job|work)|job seeker|berozgar)\b/, "बेरोज़गार", "बेरोजगार", "नौकरी नहीं", "চাকরি নেই", "বেকার", "desemplead", "chômeur", "arbeitslos"]],
  ["farmer", [/\b(farmer|farming|kisan|kheti|agricultur\w*)\b/, "किसान", "खेती", "কৃষক", "চাষ", "agricultor", "agriculteur", "landwirt", "bauer"]],
  ["govt", [/\b(government job|government employee|govt job|psu|sarkari naukri)\b/, "सरकारी", "সরকারি চাকরি", "funcionari", "fonctionnaire", "beamt"]],
  ["unorganised", [/\b(delivery|gig|driver|domestic worker|maid|construction|labou?r(er)?|daily wage|mazdoor|rickshaw|helper|cleaner|cook)\b/, "मज़दूर", "मजदूर", "डिलीवरी", "দিনমজুর", "ডেলিভারি", "repartidor", "livreur", "lieferant"]],
  ["self_employed", [/\b(shop owner|run a shop|have a shop|shopkeeper|own business|small business|vendor|trader|dukan|street vend\w*)\b/, "दुकान", "व्यापार", "দোকান", "ব্যবসা", "tienda", "commerçant", "laden"]],
  ["student", [/\b(i'?m a student|i am a student|i study|studying|college student|university student)\b/, "छात्र", "पढ़ाई", "ছাত্র", "পড়াশোনা", "estudiante", "étudiant", "student"]],
  ["retired", [/\b(retired|pensioner)\b/, "रिटायर", "सेवानिवृत्त", "অবসর", "jubilad", "retraité", "rentner"]],
  ["home", [/\b(homemaker|housewife|home ?maker)\b/, "गृहिणी", "গৃহিণী", "ama de casa", "femme au foyer", "hausfrau", "hausmann"]],
  ["salaried", [/\b(salaried|salary|private job|private company|payslip|office job|naukri|employee)\b/, "नौकरी", "চাকরি", "asalariad", "salarié", "angestellt"]],
];

export function readPerson(text) {
  const s = norm(text);
  const out = {};
  if (!s.trim()) return out;
  // "I am 30" or "I am a widow, 62" is the person's own age, even when a relative is named earlier in the sentence.
  const self = s.match(/\b(?:i am|i'm|im|i’m)\s+(?:a\s+)?(\d{1,3})\b(?!\s*(?:%|years? of|yrs? of|kg|km|rs|₹))/) || s.match(/\b(?:i am|i'm|im|i’m)\s+(?:a|an)\s+(?:\p{L}+\s+){0,2}\p{L}+,\s*(\d{2,3})\b(?!\s*(?:%|kg|km|rs|rupees?|₹|k\b|lakh|(?:years?|yrs?)\s+(?:of|experience)))/u);
  const me = /\b(?:i am|i'm|im|i’m)\b/.test(s);
  const age = self || (!me && s.match(/\b(?:my|our|meri|mera|mere|meine?|unsere?)\s+(?:mother|mom|mum|wife|daughter|sister|grandmother|aunt|maa|mummy|behen|bahu|father|dad|husband|son|brother|grandfather|uncle|papa|pita|bhai|friend|neighbou?r|mutter|frau|tochter|schwester|oma|tante|vater|mann|sohn|bruder|opa|onkel)(?:\s+is|\s+ist|,)\s+(\d{1,3})\b(?!\s*(?:%|kg|km|rs|rupees?|₹|k\b|lakh))/u)) || (!me && (s.match(/\b(?:she|he) is (\d{1,3})\b(?!\s*(?:%|kg|km|rs|rupees?|₹|k\b|lakh|(?:years?|yrs?)\s+(?:of|experience)))/) || s.match(/আমার\s+(?:মামা|মা|বাবা|স্ত্রী|স্বামী|মেয়ে|ছেলে|বোন|ভাই|দিদা|ঠাকুমা|দাদু|মাসি|পিসি|কাকা)(?:য়ের|ের|র)?\s*(?:বয়স\s*)?(\d{1,3})(?!\d)/u))) || s.match(/(?<!\b(?:for|since|past|last|from)\s)\b(\d{1,3})\s*-?\s*(?:years?|yrs?)\b(?![\s-]*(?:of\b|experience|ago|back|now))/) || s.match(/(?<!\bfor\s)\b(\d{1,3})\s*(?:y\/o|yo|saal|sal)\b/) || s.match(/(\d{1,3})\s*(?:वर्ष|साल)(?!\s*से)|(\d{1,3})\s*বছর বয়স|(\d{1,3}) (?:años|ans)(?![\p{L}])|(\d{1,3}) jahre alt|tengo (\d{1,3}) años|j'ai (\d{1,3}) ans|bin (\d{1,3}) jahre/u) || s.match(/(?:\b(?:age|aged|umar)|उम्र|বয়স)\s*(?:is|:)?\s*(\d{1,3})/);
  // Anyone can look for anyone. "My mother is 70" alone describes her, so her details fill the answers.
  // Once the writer also speaks about themselves ("I am a farmer, my mother is 70"), the relative's details are left out.
  const other = me && !self && !!age && (/\b(?:mother|mom|mum|father|dad|wife|husband|son|daughter|brother|sister|grand\w+|uncle|aunt|friend|neighbou?r|parents?|maa|mummy|papa|pita|bhai|behen)\b[^.!?\n]{0,40}$/iu.test(s.slice(0, age.index)) || /(?:दादा|दादी|माँ|मां|पिता|पापा|मम्मी|पत्नी|पति|बेटा|बेटी|भाई|बहन)[^.!?\n]{0,40}$/u.test(s.slice(0, age.index)));
  const ageN = !other && age && +age.slice(1).find(Boolean);
  if (ageN > 0 && ageN < 120) out.age = ageN;
  for (const [id, words] of SEX) if (has(s, words)) { out.sex = id; break; }
  if (!me && !out.sex) { const rel = s.match(/\b(?:my|our|meri|mera|mere|meine?|unsere?)\s+(?:(mother|mom|mum|wife|daughter|sister|grandmother|aunt|maa|mummy|behen|bahu|mutter|tochter|schwester|oma|tante)|(father|dad|husband|son|brother|grandfather|uncle|papa|pita|bhai|vater|mann|sohn|bruder|opa|onkel))\b/) || s.match(/আমার\s+(?:(মা(?!মা)|স্ত্রী|মেয়ে|বোন|দিদা|ঠাকুমা|মাসি|পিসি)|(বাবা|স্বামী|ছেলে|ভাই|দাদু|কাকা|মামা))/u); if (rel) out.sex = rel[1] ? "woman" : "man"; }
  for (const [id, words] of WORK) if (has(s, words)) { out.work = id; break; }
  const inc = s.match(/(?:₹|\brs\.?|\binr\b|\brupees?\b)\s*([\d,]{3,9})/) || s.match(/([\d,]{3,9})\s*(?:₹|\brs\b\.?|\brupees?\b|रुपये|টাকা)/) || s.match(/\b(?:earn|income|kamai|कमाई|আয়)\D{0,12}([\d,]{3,9})/);
  if (inc) { const n = Number(inc[1].replace(/,/g, "")); if (n >= 100) out.income = n; }
  if (!/\b(not|never) (pregnant|expecting)\b/.test(s) && !(me && /\b(?:my|our|his|her)\s+(?:wife|daughter|sister|daughter-in-law|bahu|behen|friend)\b[^.!?,]{0,20}\b(?:is |was )?(?:pregnant|expecting)\b/.test(s)) && has(s, [/\b(pregnant|pregnancy|expecting a baby|gave birth|new mother|new born|newborn)\b/, "गर्भवती", "प्रेग्नेंट", "গর্ভবতী", "embarazada", "enceinte", "schwanger"])) out.mother = true;
  if (has(s, [/\b(no|without|do not have|don'?t have|doesn'?t have|never had|not have)( an?)? bank account\b/, "बैंक खाता नहीं", "ব্যাংক অ্যাকাউন্ট নেই"])) out.bank = false;
  else if (has(s, [/\bbank account\b/, /\bpost office account\b/, "बैंक खाता", "ব্যাংক অ্যাকাউন্ট", "cuenta bancaria", "compte bancaire", "bankkonto"])) out.bank = true;
  if (has(s, [/\b(pf|epf|esi|esic|nps)\b/])) out.formal_cover = true;
  if (has(s, [/\b(never paid|don'?t pay|no) (income )?tax\b/])) out.taxpayer = "never";
  else if (has(s, [/\b(pay|paid) (income )?tax\b/, /\btax ?payer\b/, "टैक्स देता", "ট্যাক্স দিই"])) out.taxpayer = "recent";
  return out;
}

// The answers that go with a need ("rains destroyed our field" is a farmer). Only when the need is clear; the person checks them.
const NEED = {
  "pm-kisan": { work: "farmer" }, eshram: { work: "unorganised" }, "pm-sym": { work: "unorganised" }, nsp: { work: "student" }, pmmvy: { sex: "woman", mother: true },
  "tg-certificate": { sex: "transgender" }, "ab-tg-plus": { sex: "transgender" }, "garima-greh": { sex: "transgender" }, "smile-scholarship": { sex: "transgender", work: "student" },
};
export const answersFor = (schemes) => (schemes.length === 1 ? { ...NEED[schemes[0]] } : {});

// ---------- Compliance map: a business ----------
const INDUSTRY = [
  ["finance", [/\b(fintech|bank\w*|banco|banque|zahlung\w*|pagos?|paiements?|payments?|lending|nbfc|upi|wallet|finance|financial|credit|loans?)\b/, "फिनटेक", "ফিনটেক"]],
  ["insurance", [/\b(insurance|insurer|insurtech)\b/]],
  ["healthcare", ["santé", /\b(health\w*|gesundheit\w*|krankenhaus|klinik|salud|hôpital|hospital|clinic|medical|pharma\w*|telemedicine|patients?)\b/]],
  ["ai", [/\b(ai|a\.i\.|machine learning|llm|chatbot|genai|artificial intelligence)\b/]],
  ["tech", [/\b(saas|software|tech|it services|cloud|platform|plattform|plataforma|plateforme|app|application|api|startup|logiciel)\b/, "ऐप", "অ্যাপ", "সফটওয়্যার"]],
  ["ecommerce", [/\b(e-?commerce|online-?shop|tienda online|boutique en ligne|online (store|shop)|retail|marketplace|d2c)\b/]],
  ["telecom", [/\b(telecom\w*|isp|mobile network|internet provider)\b/]],
  ["energy", [/\b(energy|power|electricity|utilit(y|ies)|solar|oil and gas|oil & gas|natural gas)\b/]],
  ["sustainability", [/\b(esg|sustainab\w*|carbon|climate|recycl\w*)\b/]],
  ["manufacturing", [/\b(manufactur\w*|factory|factories|production plant)\b/]],
  ["automotive", [/\b(automotive|cars?|vehicles?|ev|auto parts)\b/]],
  ["education", [/\b(education|edtech|school|college|university|coaching|students?)\b/]],
  ["government", [/\b(government|public sector|ministry|municipal\w*)\b/]],
];
const REGION = [
  ["in", /\b(india|indian|bharat|indien|inde|indischen?|indiens?)\b|भारत|इंडिया|ভারত|ইন্ডিয়া/],
  ["eu", /\b(eu|ue|europe|european|europa|europ[äe]\w*|germany|german|deutschland|alemania|allemagne|france|french|frankreich|francia|spain|españa|espagne|spanien|italy|italien|italia|netherlands|niederlande|ireland|irland)\b|यूरोप|ইউরোপ/],
  ["uk", /\b(uk|u\.k\.|united kingdom|britain|british|england|großbritannien|grossbritannien|vereinigte[sn]? königreich|royaume-uni|reino unido|inglaterra|angleterre)\b|ब्रिटेन|यूके|ব্রিটেন/],
  ["us", /\b(usa|u\.s\.a?\.?|united states|america|american|californi\w*|estados unidos|etats-unis|vereinigten? staaten|amerika|eeuu)\b|états-unis|अमेरिका|আমেরিকা/],
];
const CLIENT_CUE = /\b(customers?|users?|clients?|buyers?|patients?|sell(?:s|ing)?|serv(?:e|es|ing)|ship(?:s|ping)? to|export(?:s|ing)?|visitors?|subscribers?|nutzer\w*|kunden|käufer\w*|patienten|verkauf(?:en|t)|liefern|usuari[oa]s|clientes|compradores|pacientes|vend(?:e|o|emos|ons)|utilisateurs?|clients?|acheteurs?|patients?)\b|ग्राहक|यूज़र|उपयोगकर्ता|গ্রাহক|ব্যবহারকারী/;

export function readBusiness(text) {
  const raw = ASCII(text || "");
  const s = raw.toLowerCase();
  const out = { industry: [], home: [], clients: [] };
  if (!s.trim()) return out;
  for (const [id, words] of INDUSTRY) if (has(s, words)) out.industry.push(id);
  // "US" in capitals only, so the word "us" never counts as the United States.
  const regionAt = [];
  for (const [id, re] of REGION) for (const m of s.matchAll(new RegExp(re, "g"))) regionAt.push([m.index, id]);
  for (const m of raw.matchAll(/\bUS\b/g)) regionAt.push([m.index, "us"]);
  regionAt.sort((a, b) => a[0] - b[0]);
  let prev = null;
  for (const [i, id] of regionAt) {
    const before = s.slice(Math.max(0, i - 40), i);
    const after = s.slice(i, i + 30);
    // "the UK and US", "EU, UK": a list joined by "and" or a comma shares the first one's role.
    const joined = prev && /^[a-z.]*\s*(,|and|or|&|\/)\s*(the\s+)?$/.test(s.slice(prev.i, i).replace(/^\S+/, ""));
    const homeCue = /\b(based|headquartered|registered|incorporated|sitz|basée?|con sede)\s+(in|en|aus)\s+(the\s+)?$/.test(before);
    const client = joined ? prev.client : homeCue ? false : CLIENT_CUE.test(before.split(/[.;]|\band\b|\bbut\b/).pop()) || CLIENT_CUE.test(after.split(/[.;,]|\s(?:with|mit|con|avec|but|aber|pero|mais)\s|के साथ|সাথে/)[0]);
    prev = { i, client };
    const list = client ? out.clients : out.home;
    if (!list.includes(id)) list.push(id);
  }
  if (!out.home.length && out.clients.includes("in") && /\b(in|from|based in|aus|en|de|depuis) (india|indien|inde)\b|भारत में|ভারতে/.test(s)) out.home.push("in");
  out.clients = out.clients.filter((c) => !out.home.includes(c));
  return out;
}
