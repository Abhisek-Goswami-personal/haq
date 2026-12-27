// Search across Haq: what happened, apps, laws, schemes, business laws, helplines and guides.
// It runs on this device. What you type is never sent anywhere and never stored.
// The rule packs are loaded (and checked against the manifest) only when search first opens.

import { icon } from "./icons.js";
import { t, addDictionary, currentLang } from "./i18n.js";
import { loadPack } from "./common.js";
import { EMERGENCY, STOP_WORDS, LEADS_TO } from "./search-words.js";
import { load as loadIntent, loadMeaning, ready, whole, intentsOf, firstLook, scamKind, industriesOf, schemesOf, rightsOf, likely } from "./search-intent.js";
import { here } from "./sos/lib/help.js";

const KB = "https://abhisek-goswami.com/haq/";

// Words people use, including Hinglish and Hindi or Bengali script, that point to the same place.
const ACTIONS = [
  { g: "do", ic: "siren", for: "danger", IN: true, title: "SOS: call 112 and share where you are", sub: "If you are in danger right now", href: "report.html#sos", kw: "पीछा پیچھا পিছু নিচ্ছে verfolgt sos danger emergency help unsafe follow following stalker police 112 khatra madad bachao bachaao खतरा मदद बचाओ পুলিশ বিপদ সাহায্য peligro urgence notfall gefahr" },
  { g: "do", ic: "shield", for: "harass", title: "Report abuse or harassment", sub: "Laws that may apply, where to complain, FIR ready", href: "report.html", said: true, kw: "report harassment abuse complaint shikayat chhed ched chhedchhad eve teasing molest touch threat bully cab taxi auto driver शिकायत छेड़छाड़ कैब टैक्सी ऑटो ड्राइवर উত্যক্ত অভিযোগ হয়রানি গালি ক্যাব ট্যাক্সি অটো অটোওয়ালা চালক hostigamiento acoso harcèlement belästigung" },
  { g: "do", ic: "doc", title: "File an FIR, Zero FIR or e-FIR", sub: "Ready FIR text, and where to file it online", href: "report.html", kw: "fir zero fir efir e-fir digital fir police station thana complaint online एफआईआर थाना এফআইআর থানা denuncia plainte anzeige" },
  { g: "do", ic: "call", for: "money", IN: true, title: "Money lost in an online fraud: call 1930", sub: "National cyber crime helpline, then cybercrime.gov.in", href: "tel:1930", kw: "پیسے کٹ گئے اکاؤنٹ বিকাশ বিকাশে চলে গেছে fraud scam scammed scammer upi otp paisa paise money lost stolen payment bank debited deducted card debit credit refund dhokha thagi cyber 1930 vole argent धोखा ठगी ठग पैसे लूटे कट প্রতারণা প্রতারক ঠকিয়েছে টাকা কেটে estafa fraude betrug" },
  { g: "do", ic: "landmark", for: "money", title: "Bank fraud: the RBI 5-day rule from 1 January 2027", sub: "Guide on the Haq website", href: `${KB}answers/bank-fraud-5-day-rule/`, ext: true, kw: "rbi bank fraud 5 day five days unauthorised transaction zero liability upi card net banking refund बैंक ব্যাংক" },
  { g: "do", ic: "alert", for: "scam", title: "Report a scam", sub: "What to do first, where to report in your country, a report ready to copy", href: "scam.html", kw: "ڈیجیٹل اریسٹ ویڈیو کال پولیس ভিডিও কলে পুলিশ एपीके फाइल এপিকে apk لون ایپ लोन ऐप धमकी डिजिटल अरेस्ट गिरफ़्तारी गिरफ्तारी पुलिस वीडियो कॉल सीबीआई police video call cbi customs appel vidéo betrogen betrüger abzocke প্রতারিত scam scammed scammer fraud phishing otp upi fake call sms whatsapp crypto investment job romance digital arrest cheated apk install link hacked हैक হ্যাক loan money lost stolen payment vole argent escroquerie ठगी धोखाधड़ी पैसे लूटे প্রতারণা estafa arnaque betrug" },
  { g: "do", ic: "landmark", for: "schemes", title: "Find government schemes", sub: "Pension, insurance, free treatment, farmers, maternity, scholarships", href: "benefits.html", kw: "ভাতা বয়স্ক বৃদ্ধ rente senioren witwe scheme schemes yojana sarkari government benefit pension insurance bima health treatment kisan farmer scholarship maternity elderly old age senior citizen widow disabled mother father parent agees personnes retraite योजना सरकारी बुज़ुर्ग बुजुर्ग वृद्ध পেনশন প্রকল্প programa programme" },
  { g: "do", ic: "clock", for: "breach", title: "I've had a data breach: who to tell and by when", sub: "Reporting clock for DPDP, GDPR and more", href: "compliance.html#clock", kw: "breach data breach leak hacked hack ransomware cert-in 72 hours dpdp gdpr notify report clock डेटा लीक ডেটা ফাঁস brecha violation datenpanne" },
  { g: "do", ic: "doc", for: "business", title: "Check my privacy notice", sub: "Against India's DPDP Act and the GDPR", href: "compliance.html#step1", kw: "privacy notice policy check dpdp gdpr consent website app business प्राइवेसी গোপনীয়তা privacidad confidentialité datenschutz" },
  { g: "do", ic: "globe", for: "business", title: "Map my compliance", sub: "Laws and standards by industry and region", href: "compliance.html#map", kw: "compliance map laws standards iso 27001 soc 2 nis2 dora ai act pci hipaa industry region business company startup अनुपालन সম্মতি cumplimiento conformité" },
  { g: "do", ic: "chat", title: "Community", sub: "Ask, suggest or report a problem", href: "community.html", kw: "community forum feedback question idea bug suggest समुदाय কমিউনিটি comunidad communauté" },
  { g: "do", ic: "lock", title: "How Haq keeps your data private", sub: "Privacy notice", href: "privacy.html", kw: "privacy data safe tracking cookies stored private notice" },
];

// Numbers only as per region: an entry marked IN shows India's number, so it is used only when the phone is in India
// (its time zone, read on the device, as in the emergency bar). Elsewhere the first result opens Intelligent SOS, which knows the country's own number.
const SOS_ANYWHERE = { g: "do", ic: "siren", for: "danger", title: "Intelligent SOS", sub: "If you are in danger right now", href: "sos/sos.html", kw: ACTIONS[0].kw };
const inIndia = () => here() === "IN";

// The distressed words in search-words.js lead to these entries.
const LEAD = { sos: "SOS: call 112 and share where you are", harass: "Report abuse or harassment", money: "Money lost in an online fraud: call 1930", scam: "Report a scam", breach: "I've had a data breach: who to tell and by when", schemes: "Find government schemes" };
for (const [k, title] of Object.entries(LEAD)) { const a = ACTIONS.find((x) => x.title === title); if (a) a.kw += ` ${LEADS_TO[k] || ""}`; }
SOS_ANYWHERE.kw = ACTIONS[0].kw;

const HELPLINES = [
  ["112", "Emergency: police, fire, ambulance", "emergency police ambulance fire 112 khatra"],
  ["181", "Women helpline", "women woman mahila domestic violence 181 महिला মহিলা"],
  ["1098", "Child helpline", "child children kid bachcha 1098 बच्चा শিশু"],
  ["1930", "Cyber fraud helpline", "cyber fraud scam upi money 1930"],
  ["1915", "National Consumer Helpline", "consumer grahak court refund warranty defective mrp product upbhokta grahak 1915 उपभोक्ता ग्राहक भोक्ता ভোক্তা গ্রাহক நுகர்வோர் వినియోగదారు ಗ್ರಾಹಕ ഉപഭോക്തൃ صارف consumidor consommateur verbraucher"],
  ["15100", "Free legal aid (NALSA)", "lawyer vakil legal aid free advice nalsa 15100 वकील উকিল abogado avocat anwalt divorce talaq landlord tenant rent deposit property inheritance cheque rti तलाक़ तलाक वसीयत किराया ডিভোর্স তালাক ভাড়া घटस्फोट भाडे விவாகரத்து வாடகை విడాకులు అద్దె ವಿಚ್ಛೇದನ ಬಾಡಿಗೆ വിവാഹമോചനം വാടക طلاق کرایہ divorcio alquiler fianza loyer caution scheidung miete kaution"],
].map(([n, title, kw]) => ({ g: "help", ic: "call", title, sub: n, href: `tel:${n}`, kw }));
// Everyday disputes that Haq has no page for: buying, work, and the rest (home, family, loans, papers). Official help, never a fraud line.
const LABOUR = { g: "help", ic: "landmark", title: "Labour complaints: SAMADHAN", sub: "samadhan.labour.gov.in", href: "https://samadhan.labour.gov.in/", ext: true, kw: "wages labour labor overtime gratuity dismissal salary vetan mazdoori वेतन मज़दूरी পারিশ্রমিক বেতন" };
HELPLINES.push(LABOUR);
const DISPUTE = { consumer: "tel:1915", work: LABOUR.href };

const GUIDES = [
  ["kb/", "Haq knowledge base", "help guide how to manual docs"],
  ["guide/report/", "Guide: Report", "report guide how"],
  ["guide/online/", "Guide: report on an app or online", "online app instagram facebook uber guide"],
  ["guide/sos/", "Guide: SOS", "sos guide location"],
  ["guide/schemes/", "Guide: government schemes", "schemes guide yojana"],
  ["guide/reporting-clock/", "Guide: data breach reporting clock", "breach clock guide"],
].map(([p, title, kw]) => ({ g: "guides", ic: "book", title, sub: "abhisek-goswami.com", href: KB + p, ext: true, kw }));

const GROUPS = [
  ["do", "Do this now"],
  ["help", "Helplines"],
  ["apps", "Apps and websites"],
  ["cases", "Sample cases"],
  ["laws", "Laws in Haq"],
  ["schemes", "Government schemes"],
  ["biz", "For businesses"],
  ["guides", "Guides"],
];

// Ready-made answers to "What do you need help with?", each with the words it searches for.
const SUGGEST = [
  ["Someone is harassing me", "harassment"],
  ["I lost money online", "fraud"],
  ["Something happened on an app", "app"],
  ["Which government schemes can I get?", "scheme"],
  ["My company had a data breach", "breach"],
  ["I need a free lawyer", "lawyer"],
];
const REQUEST_PAGE = "https://abhisek-goswami.com/haq/request/";

// The search's own words in every language (keyed by the English, like the rest of Haq).
const DICT = {
  hi: {
    "Are you in danger now?": "क्या आप अभी ख़तरे में हैं?",
    "What do you need help with?": "आपको किस बात में मदद चाहिए?",
    "Type in your own words, or tap one of these.": "अपने शब्दों में लिखें, या इनमें से किसी पर टैप करें।",
    "Someone is harassing me": "कोई मुझे परेशान कर रहा है",
    "I lost money online": "मेरे पैसे ऑनलाइन चले गए",
    "Something happened on an app": "किसी ऐप पर कुछ हुआ",
    "Which government schemes can I get?": "मुझे कौन-सी सरकारी योजनाएँ मिल सकती हैं?",
    "My company had a data breach": "मेरी कंपनी का डेटा लीक हुआ",
    "I need a free lawyer": "मुझे मुफ़्त वकील चाहिए",
    "Do you wish to add it to Haq?": "क्या आप इसे Haq में जुड़वाना चाहेंगे?",
    "Can't find what you need?": "जो चाहिए वह नहीं मिला?",
    "Ask for it to be added": "इसे जोड़ने के लिए कहें",
    "Tell us what's missing. Your email app opens with this filled in, and nothing is sent until you send it.": "बताएँ कि क्या कमी है। आपका ईमेल ऐप यह सब भरकर खुलेगा, और जब तक आप ख़ुद न भेजें, कुछ नहीं जाता।",
    "Your name": "आपका नाम",
    "optional": "वैकल्पिक",
    "What should be added, and why?": "क्या जोड़ा जाए, और क्यों?",
    "For example: add Snapchat, because someone is harassing me there.": "जैसे: Snapchat जोड़ें, क्योंकि वहाँ कोई मुझे परेशान कर रहा है।",
    "What is it about?": "यह किस बारे में है?",
    "Functionality": "सुविधा",
    "Something Haq should do": "कोई काम जो Haq को करना चाहिए",
    "How it works": "यह कैसे काम करता है",
    "How it looks": "यह कैसा दिखता है",
    "Please write a few words about what should be added.": "कृपया कुछ शब्दों में लिखें कि क्या जोड़ा जाए।",
    "Back": "वापस",
    "Continue to email": "ईमेल पर आगे बढ़ें",
    "Thank you": "धन्यवाद",
    "Finish in the page that opened: it opens your email app with everything filled in.": "जो पेज खुला है, वहाँ पूरा करें: वह आपका ईमेल ऐप सब भरकर खोलता है।",
    "Back to search": "खोज पर वापस",
    "Search": "खोजें", "Search Haq": "Haq में खोजें", "What happened? Search Haq…": "क्या हुआ? Haq में खोजें…",
    "Search: what happened, an app, a law, a scheme…": "खोजें: क्या हुआ, कोई ऐप, क़ानून, योजना…",
    "Close": "बंद करें", "Try": "आज़माएँ", "Searches stay on this device.": "खोज इसी डिवाइस पर रहती है।",
    "Nothing found. Try another word, or pick one below.": "कुछ नहीं मिला। कोई और शब्द आज़माएँ, या नीचे से एक चुनें।",
    "results": "नतीजे", "Opens the Haq website": "Haq की वेबसाइट खुलती है",
    "Do this now": "अभी यह करें", "Helplines": "हेल्पलाइन", "Sample cases": "नमूना मामले", "Apps and websites": "ऐप और वेबसाइट",
    "Laws in Haq": "हक़ में दिए गए क़ानून", "Government schemes": "सरकारी योजनाएँ", "For businesses": "व्यवसायों के लिए", "Guides": "गाइड",
    "SOS: call 112 and share where you are": "SOS: 112 पर कॉल करें और अपनी जगह बताएँ", "If you are in danger right now": "अगर आप अभी ख़तरे में हैं",
    "Report abuse or harassment": "दुर्व्यवहार या उत्पीड़न की रिपोर्ट करें", "Laws that may apply, where to complain, FIR ready": "लागू हो सकने वाले क़ानून, कहाँ शिकायत करें, FIR तैयार",
    "File an FIR, Zero FIR or e-FIR": "FIR, ज़ीरो FIR या ई-FIR दर्ज करें", "Ready FIR text, and where to file it online": "तैयार FIR का पाठ, और उसे ऑनलाइन कहाँ दर्ज करें",
    "Money lost in an online fraud: call 1930": "ऑनलाइन धोखाधड़ी में पैसे गए: 1930 पर कॉल करें", "National cyber crime helpline, then cybercrime.gov.in": "राष्ट्रीय साइबर अपराध हेल्पलाइन, फिर cybercrime.gov.in",
    "Bank fraud: the RBI 5-day rule from 1 January 2027": "बैंक धोखाधड़ी: 1 जनवरी 2027 से RBI का 5-दिन का नियम", "Guide on the Haq website": "Haq की वेबसाइट पर गाइड",
    "Report a scam": "ठगी की रिपोर्ट करें", "What to do first, where to report in your country, a report ready to copy": "पहले क्या करें, अपने देश में कहाँ रिपोर्ट करें, कॉपी के लिए तैयार रिपोर्ट",
    "Find government schemes": "सरकारी योजनाएँ खोजें", "Pension, insurance, free treatment, farmers, maternity, scholarships": "पेंशन, बीमा, मुफ़्त इलाज, किसान, मातृत्व, छात्रवृत्ति",
    "I've had a data breach: who to tell and by when": "डेटा लीक हुआ: किसे और कब तक बताना है", "Reporting clock for DPDP, GDPR and more": "DPDP, GDPR और अन्य के लिए रिपोर्टिंग घड़ी",
    "Check my privacy notice": "मेरा प्राइवेसी नोटिस जाँचें", "Against India's DPDP Act and the GDPR": "भारत के DPDP अधिनियम और GDPR के अनुसार",
    "Map my compliance": "मेरा अनुपालन मैप करें", "Laws and standards by industry and region": "उद्योग और क्षेत्र के अनुसार क़ानून और मानक",
    "Community": "समुदाय", "Ask, suggest or report a problem": "पूछें, सुझाव दें या समस्या बताएँ",
    "How Haq keeps your data private": "Haq आपका डेटा निजी कैसे रखता है", "Privacy notice": "प्राइवेसी नोटिस",
    "Emergency: police, fire, ambulance": "आपातकाल: पुलिस, फ़ायर, एम्बुलेंस", "Women helpline": "महिला हेल्पलाइन", "Child helpline": "बाल हेल्पलाइन",
    "Cyber fraud helpline": "साइबर धोखाधड़ी हेल्पलाइन", "National Consumer Helpline": "राष्ट्रीय उपभोक्ता हेल्पलाइन", "Labour complaints: SAMADHAN": "श्रम शिकायतें: SAMADHAN",
    "Free legal aid (NALSA)": "मुफ़्त क़ानूनी सहायता (NALSA)",
    "Haq knowledge base": "Haq नॉलेज बेस", "Guide: Report": "गाइड: रिपोर्ट", "Guide: report on an app or online": "गाइड: ऐप पर या ऑनलाइन रिपोर्ट",
    "Guide: SOS": "गाइड: SOS", "Guide: government schemes": "गाइड: सरकारी योजनाएँ", "Guide: data breach reporting clock": "गाइड: डेटा लीक रिपोर्टिंग घड़ी",
    "Open in Report": "रिपोर्ट में खोलें", "Open in Schemes": "योजनाओं में खोलें", "Open the compliance map": "अनुपालन मैप खोलें", "Report on this app": "इस ऐप पर रिपोर्ट करें",
  },
  bn: {
    "Are you in danger now?": "আপনি কি এখন বিপদে আছেন?",
    "What do you need help with?": "আপনার কী বিষয়ে সাহায্য দরকার?",
    "Type in your own words, or tap one of these.": "নিজের ভাষায় লিখুন, বা এগুলোর একটিতে ট্যাপ করুন।",
    "Someone is harassing me": "কেউ আমাকে হয়রান করছে",
    "I lost money online": "অনলাইনে আমার টাকা চলে গেছে",
    "Something happened on an app": "কোনও অ্যাপে কিছু ঘটেছে",
    "Which government schemes can I get?": "আমি কোন সরকারি প্রকল্প পেতে পারি?",
    "My company had a data breach": "আমার কোম্পানির ডেটা ফাঁস হয়েছে",
    "I need a free lawyer": "আমার বিনামূল্যে উকিল দরকার",
    "Do you wish to add it to Haq?": "আপনি কি এটা Haq-এ যোগ করাতে চান?",
    "Can't find what you need?": "যা দরকার তা পাচ্ছেন না?",
    "Ask for it to be added": "এটা যোগ করতে বলুন",
    "Tell us what's missing. Your email app opens with this filled in, and nothing is sent until you send it.": "জানান কী নেই। আপনার ইমেল অ্যাপ সব ভরে খুলবে, আর আপনি নিজে না পাঠালে কিছুই যায় না।",
    "Your name": "আপনার নাম",
    "optional": "ঐচ্ছিক",
    "What should be added, and why?": "কী যোগ করা উচিত, আর কেন?",
    "For example: add Snapchat, because someone is harassing me there.": "যেমন: Snapchat যোগ করুন, কারণ সেখানে কেউ আমাকে হয়রান করছে।",
    "What is it about?": "এটা কী নিয়ে?",
    "Functionality": "সুবিধা",
    "Something Haq should do": "যা Haq-এর করা উচিত",
    "How it works": "এটা কীভাবে কাজ করে",
    "How it looks": "এটা দেখতে কেমন",
    "Please write a few words about what should be added.": "কী যোগ করা উচিত তা কয়েকটি শব্দে লিখুন।",
    "Back": "ফিরে যান",
    "Continue to email": "ইমেলে এগিয়ে যান",
    "Thank you": "ধন্যবাদ",
    "Finish in the page that opened: it opens your email app with everything filled in.": "যে পেজটি খুলেছে সেখানে শেষ করুন: সেটি আপনার ইমেল অ্যাপ সব ভরে খোলে।",
    "Back to search": "খোঁজায় ফিরে যান",
    "Search": "খুঁজুন", "Search Haq": "Haq-এ খুঁজুন", "What happened? Search Haq…": "কী হয়েছে? Haq-এ খুঁজুন…",
    "Search: what happened, an app, a law, a scheme…": "খুঁজুন: কী হয়েছে, কোনও অ্যাপ, আইন, প্রকল্প…",
    "Close": "বন্ধ করুন", "Try": "চেষ্টা করুন", "Searches stay on this device.": "খোঁজা এই ডিভাইসেই থাকে।",
    "Nothing found. Try another word, or pick one below.": "কিছু পাওয়া যায়নি। অন্য শব্দ দিয়ে চেষ্টা করুন, অথবা নিচের একটি বেছে নিন।",
    "results": "ফলাফল", "Opens the Haq website": "Haq-এর ওয়েবসাইট খোলে",
    "Do this now": "এখনই এটা করুন", "Helplines": "হেল্পলাইন", "Sample cases": "নমুনা ঘটনা", "Apps and websites": "অ্যাপ ও ওয়েবসাইট",
    "Laws in Haq": "হক-এ থাকা আইন", "Government schemes": "সরকারি প্রকল্প", "For businesses": "ব্যবসার জন্য", "Guides": "গাইড",
    "SOS: call 112 and share where you are": "SOS: 112-এ ফোন করুন আর আপনার জায়গা জানান", "If you are in danger right now": "যদি আপনি এখনই বিপদে থাকেন",
    "Report abuse or harassment": "নির্যাতন বা হয়রানির রিপোর্ট করুন", "Laws that may apply, where to complain, FIR ready": "প্রযোজ্য আইন, কোথায় অভিযোগ করবেন, FIR তৈরি",
    "File an FIR, Zero FIR or e-FIR": "FIR, জিরো FIR বা ই-FIR দায়ের করুন", "Ready FIR text, and where to file it online": "তৈরি FIR-এর লেখা, আর অনলাইনে কোথায় দায়ের করবেন",
    "Money lost in an online fraud: call 1930": "অনলাইন প্রতারণায় টাকা গেছে: 1930-এ ফোন করুন", "National cyber crime helpline, then cybercrime.gov.in": "জাতীয় সাইবার অপরাধ হেল্পলাইন, তারপর cybercrime.gov.in",
    "Bank fraud: the RBI 5-day rule from 1 January 2027": "ব্যাংক প্রতারণা: 1 জানুয়ারি 2027 থেকে RBI-এর 5 দিনের নিয়ম", "Guide on the Haq website": "Haq-এর ওয়েবসাইটে গাইড",
    "Report a scam": "প্রতারণার রিপোর্ট করুন", "What to do first, where to report in your country, a report ready to copy": "আগে কী করবেন, আপনার দেশে কোথায় রিপোর্ট করবেন, কপির জন্য তৈরি রিপোর্ট",
    "Find government schemes": "সরকারি প্রকল্প খুঁজুন", "Pension, insurance, free treatment, farmers, maternity, scholarships": "পেনশন, বিমা, বিনামূল্যে চিকিৎসা, কৃষক, মাতৃত্ব, বৃত্তি",
    "I've had a data breach: who to tell and by when": "ডেটা ফাঁস হয়েছে: কাকে আর কবের মধ্যে জানাবেন", "Reporting clock for DPDP, GDPR and more": "DPDP, GDPR ও অন্যান্যের রিপোর্টিং ঘড়ি",
    "Check my privacy notice": "আমার প্রাইভেসি নোটিস যাচাই করুন", "Against India's DPDP Act and the GDPR": "ভারতের DPDP আইন ও GDPR অনুযায়ী",
    "Map my compliance": "আমার সম্মতি ম্যাপ করুন", "Laws and standards by industry and region": "শিল্প ও অঞ্চল অনুযায়ী আইন ও মান",
    "Community": "কমিউনিটি", "Ask, suggest or report a problem": "প্রশ্ন করুন, পরামর্শ দিন বা সমস্যা জানান",
    "How Haq keeps your data private": "Haq কীভাবে আপনার ডেটা গোপন রাখে", "Privacy notice": "প্রাইভেসি নোটিস",
    "Emergency: police, fire, ambulance": "জরুরি: পুলিশ, দমকল, অ্যাম্বুলেন্স", "Women helpline": "মহিলা হেল্পলাইন", "Child helpline": "শিশু হেল্পলাইন",
    "Cyber fraud helpline": "সাইবার প্রতারণা হেল্পলাইন", "National Consumer Helpline": "জাতীয় উপভোক্তা হেল্পলাইন", "Labour complaints: SAMADHAN": "শ্রম অভিযোগ: SAMADHAN",
    "Free legal aid (NALSA)": "বিনামূল্যে আইনি সহায়তা (NALSA)",
    "Haq knowledge base": "Haq নলেজ বেস", "Guide: Report": "গাইড: রিপোর্ট", "Guide: report on an app or online": "গাইড: অ্যাপে বা অনলাইনে রিপোর্ট",
    "Guide: SOS": "গাইড: SOS", "Guide: government schemes": "গাইড: সরকারি প্রকল্প", "Guide: data breach reporting clock": "গাইড: ডেটা ফাঁসের রিপোর্টিং ঘড়ি",
    "Open in Report": "রিপোর্টে খুলুন", "Open in Schemes": "প্রকল্পে খুলুন", "Open the compliance map": "সম্মতি ম্যাপ খুলুন", "Report on this app": "এই অ্যাপে রিপোর্ট করুন",
  },
  es: {
    "Are you in danger now?": "¿Estás en peligro ahora mismo?",
    "What do you need help with?": "¿Con qué necesitas ayuda?",
    "Type in your own words, or tap one of these.": "Escribe con tus palabras o toca una de estas.",
    "Someone is harassing me": "Alguien me está acosando",
    "I lost money online": "Perdí dinero en línea",
    "Something happened on an app": "Pasó algo en una app",
    "Which government schemes can I get?": "¿Qué programas del Gobierno puedo recibir?",
    "My company had a data breach": "Mi empresa sufrió una brecha de datos",
    "I need a free lawyer": "Necesito un abogado gratuito",
    "Do you wish to add it to Haq?": "¿Quieres que lo añadamos a Haq?",
    "Can't find what you need?": "¿No encuentras lo que necesitas?",
    "Ask for it to be added": "Pide que se añada",
    "Tell us what's missing. Your email app opens with this filled in, and nothing is sent until you send it.": "Cuéntanos qué falta. Tu app de correo se abre con esto ya escrito, y no se envía nada hasta que tú lo envíes.",
    "Your name": "Tu nombre",
    "optional": "opcional",
    "What should be added, and why?": "¿Qué se debería añadir y por qué?",
    "For example: add Snapchat, because someone is harassing me there.": "Por ejemplo: añadir Snapchat, porque alguien me acosa allí.",
    "What is it about?": "¿De qué se trata?",
    "Functionality": "Funcionalidad",
    "Something Haq should do": "Algo que Haq debería hacer",
    "How it works": "Cómo funciona",
    "How it looks": "Cómo se ve",
    "Please write a few words about what should be added.": "Escribe unas palabras sobre lo que se debería añadir.",
    "Back": "Atrás",
    "Continue to email": "Continuar al correo",
    "Thank you": "Gracias",
    "Finish in the page that opened: it opens your email app with everything filled in.": "Termina en la página que se abrió: abre tu app de correo con todo ya escrito.",
    "Back to search": "Volver a la búsqueda",
    "Search": "Buscar", "Search Haq": "Buscar en Haq", "What happened? Search Haq…": "¿Qué pasó? Busca en Haq…",
    "Search: what happened, an app, a law, a scheme…": "Busca: qué pasó, una app, una ley, un programa…",
    "Close": "Cerrar", "Try": "Prueba", "Searches stay on this device.": "Las búsquedas se quedan en este dispositivo.",
    "Nothing found. Try another word, or pick one below.": "No se encontró nada. Prueba otra palabra o elige una opción abajo.",
    "results": "resultados", "Opens the Haq website": "Abre el sitio web de Haq",
    "Do this now": "Haz esto ahora", "Helplines": "Líneas de ayuda", "Sample cases": "Casos de ejemplo", "Apps and websites": "Apps y sitios web",
    "Laws in Haq": "Leyes en Haq", "Government schemes": "Programas del Gobierno", "For businesses": "Para empresas", "Guides": "Guías",
    "SOS: call 112 and share where you are": "SOS: llama al 112 y comparte dónde estás", "If you are in danger right now": "Si estás en peligro ahora mismo",
    "Report abuse or harassment": "Denunciar abuso o acoso", "Laws that may apply, where to complain, FIR ready": "Leyes que pueden aplicarse, dónde denunciar, FIR lista",
    "File an FIR, Zero FIR or e-FIR": "Presentar una FIR, Zero FIR o e-FIR", "Ready FIR text, and where to file it online": "Texto de FIR listo y dónde presentarla en línea",
    "Money lost in an online fraud: call 1930": "Perdiste dinero en un fraude en línea: llama al 1930", "National cyber crime helpline, then cybercrime.gov.in": "Línea nacional de ciberdelitos, luego cybercrime.gov.in",
    "Bank fraud: the RBI 5-day rule from 1 January 2027": "Fraude bancario: la regla de 5 días del RBI desde el 1 de enero de 2027", "Guide on the Haq website": "Guía en el sitio web de Haq",
    "Report a scam": "Denunciar una estafa", "What to do first, where to report in your country, a report ready to copy": "Qué hacer primero, dónde denunciar en tu país, una denuncia lista para copiar",
    "Find government schemes": "Encontrar programas del Gobierno", "Pension, insurance, free treatment, farmers, maternity, scholarships": "Pensiones, seguros, tratamiento gratuito, agricultores, maternidad, becas",
    "I've had a data breach: who to tell and by when": "Tuve una brecha de datos: a quién avisar y cuándo", "Reporting clock for DPDP, GDPR and more": "Reloj de notificación para DPDP, RGPD y más",
    "Check my privacy notice": "Revisar mi aviso de privacidad", "Against India's DPDP Act and the GDPR": "Según la Ley DPDP de la India y el RGPD",
    "Map my compliance": "Mapear mi cumplimiento", "Laws and standards by industry and region": "Leyes y normas por sector y región",
    "Community": "Comunidad", "Ask, suggest or report a problem": "Pregunta, sugiere o informa de un problema",
    "How Haq keeps your data private": "Cómo Haq mantiene tus datos privados", "Privacy notice": "Aviso de privacidad",
    "Emergency: police, fire, ambulance": "Emergencias: policía, bomberos, ambulancia", "Women helpline": "Línea de ayuda para mujeres", "Child helpline": "Línea de ayuda infantil",
    "Cyber fraud helpline": "Línea contra el fraude cibernético", "National Consumer Helpline": "Línea Nacional del Consumidor", "Labour complaints: SAMADHAN": "Quejas laborales: SAMADHAN",
    "Free legal aid (NALSA)": "Asistencia jurídica gratuita (NALSA)",
    "Haq knowledge base": "Base de conocimientos de Haq", "Guide: Report": "Guía: Denunciar", "Guide: report on an app or online": "Guía: denunciar en una app o en línea",
    "Guide: SOS": "Guía: SOS", "Guide: government schemes": "Guía: programas del Gobierno", "Guide: data breach reporting clock": "Guía: reloj de notificación de brechas",
    "Open in Report": "Abrir en Denunciar", "Open in Schemes": "Abrir en Programas", "Open the compliance map": "Abrir el mapa de cumplimiento", "Report on this app": "Denunciar en esta app",
  },
  fr: {
    "Are you in danger now?": "Êtes-vous en danger en ce moment ?",
    "What do you need help with?": "De quoi avez-vous besoin ?",
    "Type in your own words, or tap one of these.": "Écrivez avec vos mots, ou touchez l’une de ces options.",
    "Someone is harassing me": "Quelqu’un me harcèle",
    "I lost money online": "J’ai perdu de l’argent en ligne",
    "Something happened on an app": "Il s’est passé quelque chose sur une app",
    "Which government schemes can I get?": "À quels programmes du gouvernement ai-je droit ?",
    "My company had a data breach": "Mon entreprise a subi une violation de données",
    "I need a free lawyer": "J’ai besoin d’un avocat gratuit",
    "Do you wish to add it to Haq?": "Voulez-vous qu’on l’ajoute à Haq ?",
    "Can't find what you need?": "Vous ne trouvez pas ce qu’il vous faut ?",
    "Ask for it to be added": "Demander qu’on l’ajoute",
    "Tell us what's missing. Your email app opens with this filled in, and nothing is sent until you send it.": "Dites-nous ce qui manque. Votre app de messagerie s’ouvre avec tout cela déjà rempli, et rien n’est envoyé tant que vous ne l’envoyez pas.",
    "Your name": "Votre nom",
    "optional": "facultatif",
    "What should be added, and why?": "Que faudrait-il ajouter, et pourquoi ?",
    "For example: add Snapchat, because someone is harassing me there.": "Par exemple : ajouter Snapchat, car quelqu’un m’y harcèle.",
    "What is it about?": "De quoi s’agit-il ?",
    "Functionality": "Fonctionnalité",
    "Something Haq should do": "Quelque chose que Haq devrait faire",
    "How it works": "Comment ça marche",
    "How it looks": "À quoi ça ressemble",
    "Please write a few words about what should be added.": "Écrivez quelques mots sur ce qu’il faudrait ajouter.",
    "Back": "Retour",
    "Continue to email": "Continuer vers l’e-mail",
    "Thank you": "Merci",
    "Finish in the page that opened: it opens your email app with everything filled in.": "Terminez dans la page qui s’est ouverte : elle ouvre votre messagerie avec tout déjà rempli.",
    "Back to search": "Retour à la recherche",
    "Search": "Rechercher", "Search Haq": "Rechercher dans Haq", "What happened? Search Haq…": "Que s'est-il passé ? Cherchez dans Haq…",
    "Search: what happened, an app, a law, a scheme…": "Cherchez : ce qui s'est passé, une app, une loi, un programme…",
    "Close": "Fermer", "Try": "Essayez", "Searches stay on this device.": "Vos recherches restent sur cet appareil.",
    "Nothing found. Try another word, or pick one below.": "Rien trouvé. Essayez un autre mot, ou choisissez ci-dessous.",
    "results": "résultats", "Opens the Haq website": "Ouvre le site web de Haq",
    "Do this now": "À faire maintenant", "Helplines": "Lignes d'assistance", "Sample cases": "Cas d'exemple", "Apps and websites": "Apps et sites web",
    "Laws in Haq": "Lois dans Haq", "Government schemes": "Programmes du gouvernement", "For businesses": "Pour les entreprises", "Guides": "Guides",
    "SOS: call 112 and share where you are": "SOS : appelez le 112 et partagez où vous êtes", "If you are in danger right now": "Si vous êtes en danger en ce moment",
    "Report abuse or harassment": "Signaler des violences ou du harcèlement", "Laws that may apply, where to complain, FIR ready": "Lois applicables, où porter plainte, FIR prête",
    "File an FIR, Zero FIR or e-FIR": "Déposer une FIR, Zero FIR ou e-FIR", "Ready FIR text, and where to file it online": "Texte de FIR prêt, et où la déposer en ligne",
    "Money lost in an online fraud: call 1930": "Argent perdu dans une fraude en ligne : appelez le 1930", "National cyber crime helpline, then cybercrime.gov.in": "Ligne nationale cybercriminalité, puis cybercrime.gov.in",
    "Bank fraud: the RBI 5-day rule from 1 January 2027": "Fraude bancaire : la règle des 5 jours de la RBI dès le 1er janvier 2027", "Guide on the Haq website": "Guide sur le site web de Haq",
    "Report a scam": "Signaler une arnaque", "What to do first, where to report in your country, a report ready to copy": "Quoi faire d'abord, où signaler dans votre pays, un signalement prêt à copier",
    "Find government schemes": "Trouver des programmes du gouvernement", "Pension, insurance, free treatment, farmers, maternity, scholarships": "Retraite, assurance, soins gratuits, agriculteurs, maternité, bourses",
    "I've had a data breach: who to tell and by when": "J'ai eu une violation de données : qui prévenir et quand", "Reporting clock for DPDP, GDPR and more": "Délais de notification pour DPDP, RGPD et plus",
    "Check my privacy notice": "Vérifier ma politique de confidentialité", "Against India's DPDP Act and the GDPR": "Selon la loi indienne DPDP et le RGPD",
    "Map my compliance": "Cartographier ma conformité", "Laws and standards by industry and region": "Lois et normes par secteur et région",
    "Community": "Communauté", "Ask, suggest or report a problem": "Posez une question, suggérez ou signalez un problème",
    "How Haq keeps your data private": "Comment Haq protège vos données", "Privacy notice": "Politique de confidentialité",
    "Emergency: police, fire, ambulance": "Urgence : police, pompiers, ambulance", "Women helpline": "Ligne d'aide pour les femmes", "Child helpline": "Ligne d'aide pour les enfants",
    "Cyber fraud helpline": "Ligne contre la cyberfraude", "National Consumer Helpline": "Ligne nationale des consommateurs", "Labour complaints: SAMADHAN": "Réclamations liées au travail : SAMADHAN",
    "Free legal aid (NALSA)": "Aide juridique gratuite (NALSA)",
    "Haq knowledge base": "Base de connaissances Haq", "Guide: Report": "Guide : Signaler", "Guide: report on an app or online": "Guide : signaler sur une app ou en ligne",
    "Guide: SOS": "Guide : SOS", "Guide: government schemes": "Guide : programmes du gouvernement", "Guide: data breach reporting clock": "Guide : délais de notification d'une violation",
    "Open in Report": "Ouvrir dans Signaler", "Open in Schemes": "Ouvrir dans Programmes", "Open the compliance map": "Ouvrir la carte de conformité", "Report on this app": "Signaler sur cette app",
  },
  de: {
    "Are you in danger now?": "Bist du gerade in Gefahr?",
    "What do you need help with?": "Wobei brauchst du Hilfe?",
    "Type in your own words, or tap one of these.": "Schreib es in deinen Worten oder tipp auf einen dieser Vorschläge.",
    "Someone is harassing me": "Jemand belästigt mich",
    "I lost money online": "Ich habe online Geld verloren",
    "Something happened on an app": "In einer App ist etwas passiert",
    "Which government schemes can I get?": "Welche staatlichen Programme kann ich bekommen?",
    "My company had a data breach": "Meine Firma hatte eine Datenpanne",
    "I need a free lawyer": "Ich brauche einen kostenlosen Anwalt",
    "Do you wish to add it to Haq?": "Möchtest du, dass wir es zu Haq hinzufügen?",
    "Can't find what you need?": "Nicht gefunden, was du brauchst?",
    "Ask for it to be added": "Darum bitten, es hinzuzufügen",
    "Tell us what's missing. Your email app opens with this filled in, and nothing is sent until you send it.": "Sag uns, was fehlt. Deine E-Mail-App öffnet sich mit allem ausgefüllt, und nichts wird gesendet, bis du es selbst sendest.",
    "Your name": "Dein Name",
    "optional": "optional",
    "What should be added, and why?": "Was sollte hinzukommen, und warum?",
    "For example: add Snapchat, because someone is harassing me there.": "Zum Beispiel: Snapchat hinzufügen, weil mich dort jemand belästigt.",
    "What is it about?": "Worum geht es?",
    "Functionality": "Funktion",
    "Something Haq should do": "Etwas, das Haq können sollte",
    "How it works": "Wie es funktioniert",
    "How it looks": "Wie es aussieht",
    "Please write a few words about what should be added.": "Schreib bitte ein paar Worte dazu, was hinzukommen sollte.",
    "Back": "Zurück",
    "Continue to email": "Weiter zur E-Mail",
    "Thank you": "Danke",
    "Finish in the page that opened: it opens your email app with everything filled in.": "Mach auf der Seite weiter, die sich geöffnet hat: Sie öffnet deine E-Mail-App mit allem ausgefüllt.",
    "Back to search": "Zurück zur Suche",
    "Search": "Suchen", "Search Haq": "In Haq suchen", "What happened? Search Haq…": "Was ist passiert? Such in Haq…",
    "Search: what happened, an app, a law, a scheme…": "Such nach: was passiert ist, einer App, einem Gesetz, einem Programm…",
    "Close": "Schließen", "Try": "Probier", "Searches stay on this device.": "Deine Suche bleibt auf diesem Gerät.",
    "Nothing found. Try another word, or pick one below.": "Nichts gefunden. Versuche ein anderes Wort oder wähle unten etwas aus.",
    "results": "Ergebnisse", "Opens the Haq website": "Öffnet die Haq-Website",
    "Do this now": "Jetzt tun", "Helplines": "Notrufnummern", "Sample cases": "Beispielfälle", "Apps and websites": "Apps und Websites",
    "Laws in Haq": "Gesetze in Haq", "Government schemes": "Staatliche Programme", "For businesses": "Für Unternehmen", "Guides": "Anleitungen",
    "SOS: call 112 and share where you are": "SOS: Ruf 112 an und teil deinen Standort", "If you are in danger right now": "Wenn du gerade in Gefahr bist",
    "Report abuse or harassment": "Missbrauch oder Belästigung melden", "Laws that may apply, where to complain, FIR ready": "Gesetze, die gelten können, wo du dich beschwerst, FIR fertig",
    "File an FIR, Zero FIR or e-FIR": "Eine FIR, Zero FIR oder e-FIR erstatten", "Ready FIR text, and where to file it online": "Fertiger FIR-Text und wo du sie online erstattest",
    "Money lost in an online fraud: call 1930": "Geld durch Online-Betrug verloren: Ruf 1930 an", "National cyber crime helpline, then cybercrime.gov.in": "Nationale Cybercrime-Hotline, danach cybercrime.gov.in",
    "Bank fraud: the RBI 5-day rule from 1 January 2027": "Bankbetrug: die 5-Tage-Regel der RBI ab 1. Januar 2027", "Guide on the Haq website": "Anleitung auf der Haq-Website",
    "Report a scam": "Betrug melden", "What to do first, where to report in your country, a report ready to copy": "Was zuerst zu tun ist, wo du in deinem Land meldest, eine Meldung zum Kopieren",
    "Find government schemes": "Staatliche Programme finden", "Pension, insurance, free treatment, farmers, maternity, scholarships": "Rente, Versicherung, kostenlose Behandlung, Landwirte, Mutterschaft, Stipendien",
    "I've had a data breach: who to tell and by when": "Ich hatte eine Datenpanne: wem ich es bis wann melde", "Reporting clock for DPDP, GDPR and more": "Meldefristen für DPDP, DSGVO und mehr",
    "Check my privacy notice": "Meine Datenschutzerklärung prüfen", "Against India's DPDP Act and the GDPR": "Nach Indiens DPDP-Gesetz und der DSGVO",
    "Map my compliance": "Meine Compliance abbilden", "Laws and standards by industry and region": "Gesetze und Standards nach Branche und Region",
    "Community": "Community", "Ask, suggest or report a problem": "Frag, schlag etwas vor oder meld ein Problem",
    "How Haq keeps your data private": "Wie Haq deine Daten privat hält", "Privacy notice": "Datenschutzerklärung",
    "Emergency: police, fire, ambulance": "Notruf: Polizei, Feuerwehr, Rettungsdienst", "Women helpline": "Hilfetelefon für Frauen", "Child helpline": "Kinder-Hilfetelefon",
    "Cyber fraud helpline": "Hotline bei Online-Betrug", "National Consumer Helpline": "Nationale Verbraucher-Hotline", "Labour complaints: SAMADHAN": "Beschwerden zur Arbeit: SAMADHAN",
    "Free legal aid (NALSA)": "Kostenlose Rechtshilfe (NALSA)",
    "Haq knowledge base": "Haq-Wissensdatenbank", "Guide: Report": "Anleitung: Melden", "Guide: report on an app or online": "Anleitung: in einer App oder online melden",
    "Guide: SOS": "Anleitung: SOS", "Guide: government schemes": "Anleitung: staatliche Programme", "Guide: data breach reporting clock": "Anleitung: Meldefristen bei Datenpannen",
    "Open in Report": "In Melden öffnen", "Open in Schemes": "In Programme öffnen", "Open the compliance map": "Compliance-Karte öffnen", "Report on this app": "In dieser App melden",
  },
  mr: {
    "Are you in danger now?": "तुम्ही आत्ता धोक्यात आहात का?",
    "What do you need help with?": "तुम्हाला कशासाठी मदत हवी आहे?",
    "Type in your own words, or tap one of these.": "तुमच्या शब्दांत टाइप करा, किंवा यांपैकी एक टॅप करा.",
    "Someone is harassing me": "कोणी मला त्रास देत आहे",
    "I lost money online": "माझे पैसे ऑनलाइन गेले",
    "Something happened on an app": "एका ॲपवर काहीतरी घडले",
    "Which government schemes can I get?": "मला कोणत्या सरकारी योजना मिळू शकतात?",
    "My company had a data breach": "माझ्या कंपनीचा डेटा लीक झाला",
    "I need a free lawyer": "मला मोफत वकील हवा आहे",
    "Do you wish to add it to Haq?": "हे Haq मध्ये जोडावे असे तुम्हाला वाटते का?",
    "Can't find what you need?": "तुम्हाला हवे ते सापडत नाही?",
    "Ask for it to be added": "ते जोडण्याची मागणी करा",
    "Tell us what's missing. Your email app opens with this filled in, and nothing is sent until you send it.": "काय कमी आहे ते आम्हाला सांगा. तुमचे ईमेल ॲप हे भरलेले उघडते, आणि तुम्ही पाठवेपर्यंत काहीही पाठवले जात नाही.",
    "Your name": "तुमचे नाव",
    "optional": "ऐच्छिक",
    "What should be added, and why?": "काय जोडावे, आणि का?",
    "For example: add Snapchat, because someone is harassing me there.": "उदाहरणार्थ: Snapchat जोडा, कारण तिथे कोणी मला त्रास देत आहे.",
    "What is it about?": "हे कशाबद्दल आहे?",
    "Functionality": "कार्यक्षमता",
    "Something Haq should do": "Haq ने करावे असे काहीतरी",
    "How it works": "ते कसे काम करते",
    "How it looks": "ते कसे दिसते",
    "Please write a few words about what should be added.": "कृपया काय जोडावे याबद्दल काही शब्द लिहा.",
    "Back": "मागे",
    "Continue to email": "ईमेलकडे पुढे चला",
    "Thank you": "धन्यवाद",
    "Finish in the page that opened: it opens your email app with everything filled in.": "उघडलेल्या पानावर पूर्ण करा: ते सर्व काही भरलेले तुमचे ईमेल ॲप उघडते.",
    "Back to search": "शोधाकडे परत",
    "Search": "शोधा",
    "Search Haq": "Haq मध्ये शोधा",
    "What happened? Search Haq…": "काय घडले? Haq मध्ये शोधा…",
    "Search: what happened, an app, a law, a scheme…": "शोधा: काय घडले, ॲप, कायदा, योजना…",
    "Close": "बंद करा",
    "Try": "वापरून पाहा",
    "Searches stay on this device.": "शोध याच डिव्हाइसवर राहतात.",
    "Nothing found. Try another word, or pick one below.": "काही सापडले नाही. दुसरा शब्द वापरून पाहा, किंवा खालीलपैकी एक निवडा.",
    "results": "निकाल",
    "Opens the Haq website": "Haq ची वेबसाइट उघडते",
    "Do this now": "हे आत्ता करा",
    "Helplines": "हेल्पलाइन",
    "Sample cases": "नमुना प्रकरणे",
    "Apps and websites": "ॲप्स आणि वेबसाइट्स",
    "Laws in Haq": "हक़ मधील कायदे",
    "Government schemes": "सरकारी योजना",
    "For businesses": "व्यवसायांसाठी",
    "Guides": "मार्गदर्शक",
    "SOS: call 112 and share where you are": "SOS: 112 वर कॉल करा आणि तुम्ही कुठे आहात ते शेअर करा",
    "If you are in danger right now": "तुम्ही आत्ता धोक्यात असाल तर",
    "Report abuse or harassment": "छळ किंवा त्रासाची तक्रार करा",
    "Laws that may apply, where to complain, FIR ready": "लागू होऊ शकणारे कायदे, तक्रार कुठे करायची, FIR तयार",
    "File an FIR, Zero FIR or e-FIR": "FIR, Zero FIR किंवा e-FIR दाखल करा",
    "Ready FIR text, and where to file it online": "तयार FIR मजकूर, आणि तो ऑनलाइन कुठे दाखल करायचा",
    "Money lost in an online fraud: call 1930": "ऑनलाइन फसवणुकीत पैसे गेले: 1930 वर कॉल करा",
    "National cyber crime helpline, then cybercrime.gov.in": "राष्ट्रीय सायबर गुन्हे हेल्पलाइन, मग cybercrime.gov.in",
    "Bank fraud: the RBI 5-day rule from 1 January 2027": "बँक फसवणूक: 1 January 2027 पासून RBI चा 5 दिवसांचा नियम",
    "Guide on the Haq website": "Haq च्या वेबसाइटवरील मार्गदर्शक",
    "Report a scam": "घोटाळ्याची तक्रार करा",
    "What to do first, where to report in your country, a report ready to copy": "आधी काय करायचे, तुमच्या देशात तक्रार कुठे करायची, कॉपी करण्यासाठी तयार तक्रार",
    "Find government schemes": "सरकारी योजना शोधा",
    "Pension, insurance, free treatment, farmers, maternity, scholarships": "पेन्शन, विमा, मोफत उपचार, शेतकरी, मातृत्व, शिष्यवृत्ती",
    "I've had a data breach: who to tell and by when": "माझा डेटा लीक झाला: कोणाला आणि कधीपर्यंत कळवायचे",
    "Reporting clock for DPDP, GDPR and more": "DPDP, GDPR आणि इतरांसाठी तक्रारीचे घड्याळ",
    "Check my privacy notice": "माझी प्रायव्हसी नोटीस तपासा",
    "Against India's DPDP Act and the GDPR": "भारताचा DPDP कायदा आणि GDPR नुसार",
    "Map my compliance": "माझे अनुपालन मॅप करा",
    "Laws and standards by industry and region": "क्षेत्र आणि प्रदेशानुसार कायदे आणि मानके",
    "Community": "समुदाय",
    "Ask, suggest or report a problem": "विचारा, सुचवा किंवा समस्या कळवा",
    "How Haq keeps your data private": "Haq तुमचा डेटा खाजगी कसा ठेवते",
    "Privacy notice": "प्रायव्हसी नोटीस",
    "Emergency: police, fire, ambulance": "आणीबाणी: पोलीस, अग्निशमन, ॲम्ब्युलन्स",
    "Women helpline": "महिला हेल्पलाइन",
    "Child helpline": "बाल हेल्पलाइन",
    "Cyber fraud helpline": "सायबर फसवणूक हेल्पलाइन",
    "National Consumer Helpline": "राष्ट्रीय ग्राहक हेल्पलाइन", "Labour complaints: SAMADHAN": "कामगार तक्रारी: SAMADHAN",
    "Free legal aid (NALSA)": "मोफत कायदेशीर मदत (NALSA)",
    "Haq knowledge base": "Haq माहितीसंग्रह",
    "Guide: Report": "मार्गदर्शक: तक्रार",
    "Guide: report on an app or online": "मार्गदर्शक: ॲपवर किंवा ऑनलाइन तक्रार",
    "Guide: SOS": "मार्गदर्शक: SOS",
    "Guide: government schemes": "मार्गदर्शक: सरकारी योजना",
    "Guide: data breach reporting clock": "मार्गदर्शक: डेटा लीक तक्रारीचे घड्याळ",
    "Open in Report": "'तक्रार' मध्ये उघडा",
    "Open in Schemes": "'योजना' मध्ये उघडा",
    "Open the compliance map": "अनुपालन मॅप उघडा",
    "Report on this app": "या ॲपवर तक्रार करा",
  },
  ur: {
    "Are you in danger now?": "کیا آپ اس وقت خطرے میں ہیں؟",
    "What do you need help with?": "آپ کو کس چیز میں مدد چاہیے؟",
    "Type in your own words, or tap one of these.": "اپنے لفظوں میں لکھیں، یا ان میں سے کسی پر ٹیپ کریں۔",
    "Someone is harassing me": "کوئی مجھے ہراساں کر رہا ہے",
    "I lost money online": "میرے پیسے آن لائن چلے گئے",
    "Something happened on an app": "کسی ایپ پر کچھ ہوا",
    "Which government schemes can I get?": "مجھے کون سی سرکاری اسکیمیں مل سکتی ہیں؟",
    "My company had a data breach": "میری کمپنی کا ڈیٹا لیک ہوا",
    "I need a free lawyer": "مجھے مفت وکیل چاہیے",
    "Do you wish to add it to Haq?": "کیا آپ اسے Haq میں شامل کروانا چاہیں گے؟",
    "Can't find what you need?": "جو چاہیے وہ نہیں ملا؟",
    "Ask for it to be added": "اسے شامل کرنے کی درخواست کریں",
    "Tell us what's missing. Your email app opens with this filled in, and nothing is sent until you send it.": "ہمیں بتائیں کیا کمی ہے۔ آپ کی ای میل ایپ یہ سب بھر کر کھلے گی، اور جب تک آپ خود نہ بھیجیں، کچھ نہیں جاتا۔",
    "Your name": "آپ کا نام",
    "optional": "اختیاری",
    "What should be added, and why?": "کیا شامل کیا جائے، اور کیوں؟",
    "For example: add Snapchat, because someone is harassing me there.": "مثلاً: Snapchat شامل کریں، کیونکہ وہاں کوئی مجھے ہراساں کر رہا ہے۔",
    "What is it about?": "یہ کس بارے میں ہے؟",
    "Functionality": "فنکشنلٹی",
    "Something Haq should do": "کوئی کام جو Haq کو کرنا چاہیے",
    "How it works": "یہ کیسے کام کرتا ہے",
    "How it looks": "یہ کیسا دکھتا ہے",
    "Please write a few words about what should be added.": "براہ کرم چند لفظوں میں لکھیں کہ کیا شامل کیا جائے۔",
    "Back": "پیچھے",
    "Continue to email": "ای میل پر آگے بڑھیں",
    "Thank you": "شکریہ",
    "Finish in the page that opened: it opens your email app with everything filled in.": "جو صفحہ کھلا ہے وہاں مکمل کریں: وہ سب کچھ بھر کر آپ کی ای میل ایپ کھولتا ہے۔",
    "Back to search": "تلاش پر واپس جائیں",
    "Search": "تلاش کریں",
    "Search Haq": "Haq میں تلاش کریں",
    "What happened? Search Haq…": "کیا ہوا؟ Haq میں تلاش کریں…",
    "Search: what happened, an app, a law, a scheme…": "تلاش کریں: کیا ہوا، کوئی ایپ، کوئی قانون، کوئی اسکیم…",
    "Close": "بند کریں",
    "Try": "آزمائیں",
    "Searches stay on this device.": "تلاشیں اسی ڈیوائس پر رہتی ہیں۔",
    "Nothing found. Try another word, or pick one below.": "کچھ نہیں ملا۔ کوئی اور لفظ آزمائیں، یا نیچے سے ایک چنیں۔",
    "results": "نتائج",
    "Opens the Haq website": "Haq کی ویب سائٹ کھلتی ہے",
    "Do this now": "ابھی یہ کریں",
    "Helplines": "ہیلپ لائنز",
    "Sample cases": "نمونہ کیس",
    "Apps and websites": "ایپس اور ویب سائٹس",
    "Laws in Haq": "حق میں موجود قوانین",
    "Government schemes": "سرکاری اسکیمیں",
    "For businesses": "کاروباروں کے لیے",
    "Guides": "گائیڈز",
    "SOS: call 112 and share where you are": "SOS: 112 پر کال کریں اور بتائیں کہ آپ کہاں ہیں",
    "If you are in danger right now": "اگر آپ ابھی خطرے میں ہیں",
    "Report abuse or harassment": "بدسلوکی یا ہراسانی کی رپورٹ کریں",
    "Laws that may apply, where to complain, FIR ready": "لاگو ہو سکنے والے قوانین، کہاں شکایت کریں، FIR تیار",
    "File an FIR, Zero FIR or e-FIR": "FIR، Zero FIR یا e-FIR درج کریں",
    "Ready FIR text, and where to file it online": "تیار FIR متن، اور اسے آن لائن کہاں درج کریں",
    "Money lost in an online fraud: call 1930": "آن لائن دھوکہ دہی میں پیسے گئے: 1930 پر کال کریں",
    "National cyber crime helpline, then cybercrime.gov.in": "قومی سائبر کرائم ہیلپ لائن، پھر cybercrime.gov.in",
    "Bank fraud: the RBI 5-day rule from 1 January 2027": "بینک فراڈ: 1 January 2027 سے RBI کا 5 دن کا اصول",
    "Guide on the Haq website": "Haq کی ویب سائٹ پر گائیڈ",
    "Report a scam": "دھوکہ دہی کی رپورٹ کریں",
    "What to do first, where to report in your country, a report ready to copy": "پہلے کیا کریں، اپنے ملک میں کہاں رپورٹ کریں، کاپی کے لیے تیار رپورٹ",
    "Find government schemes": "سرکاری اسکیمیں ڈھونڈیں",
    "Pension, insurance, free treatment, farmers, maternity, scholarships": "پنشن، بیمہ، مفت علاج، کسان، زچگی، وظیفے",
    "I've had a data breach: who to tell and by when": "میرا ڈیٹا لیک ہوا ہے: کسے اور کب تک بتانا ہے",
    "Reporting clock for DPDP, GDPR and more": "DPDP، GDPR اور مزید کے لیے رپورٹنگ کی گھڑی",
    "Check my privacy notice": "میرا پرائیویسی نوٹس جانچیں",
    "Against India's DPDP Act and the GDPR": "بھارت کے DPDP Act اور GDPR کے مطابق",
    "Map my compliance": "میری کمپلائنس کا نقشہ بنائیں",
    "Laws and standards by industry and region": "صنعت اور علاقے کے لحاظ سے قوانین اور معیار",
    "Community": "کمیونٹی",
    "Ask, suggest or report a problem": "پوچھیں، تجویز دیں یا کسی مسئلے کی رپورٹ کریں",
    "How Haq keeps your data private": "Haq آپ کا ڈیٹا نجی کیسے رکھتا ہے",
    "Privacy notice": "پرائیویسی نوٹس",
    "Emergency: police, fire, ambulance": "ایمرجنسی: پولیس، فائر بریگیڈ، ایمبولینس",
    "Women helpline": "خواتین ہیلپ لائن",
    "Child helpline": "چائلڈ ہیلپ لائن",
    "Cyber fraud helpline": "سائبر فراڈ ہیلپ لائن",
    "National Consumer Helpline": "قومی صارف ہیلپ لائن", "Labour complaints: SAMADHAN": "مزدوری کی شکایات: SAMADHAN",
    "Free legal aid (NALSA)": "مفت قانونی امداد (NALSA)",
    "Haq knowledge base": "Haq نالج بیس",
    "Guide: Report": "گائیڈ: رپورٹ",
    "Guide: report on an app or online": "گائیڈ: کسی ایپ پر یا آن لائن رپورٹ",
    "Guide: SOS": "گائیڈ: SOS",
    "Guide: government schemes": "گائیڈ: سرکاری اسکیمیں",
    "Guide: data breach reporting clock": "گائیڈ: ڈیٹا لیک رپورٹنگ کی گھڑی",
    "Open in Report": "رپورٹ میں کھولیں",
    "Open in Schemes": "اسکیموں میں کھولیں",
    "Open the compliance map": "کمپلائنس نقشہ کھولیں",
    "Report on this app": "اس ایپ پر رپورٹ کریں",
  },
  te: {
    "Are you in danger now?": "మీరు ఇప్పుడు ప్రమాదంలో ఉన్నారా?",
    "What do you need help with?": "మీకు దేనిలో సహాయం కావాలి?",
    "Type in your own words, or tap one of these.": "మీ సొంత మాటల్లో టైప్ చేయండి, లేదా వీటిలో ఒకటి ట్యాప్ చేయండి.",
    "Someone is harassing me": "ఎవరో నన్ను వేధిస్తున్నారు",
    "I lost money online": "నేను ఆన్‌లైన్‌లో డబ్బు పోగొట్టుకున్నాను",
    "Something happened on an app": "ఒక యాప్‌లో ఏదో జరిగింది",
    "Which government schemes can I get?": "నేను ఏ ప్రభుత్వ పథకాలు పొందగలను?",
    "My company had a data breach": "నా కంపెనీలో డేటా లీక్ జరిగింది",
    "I need a free lawyer": "నాకు ఉచిత న్యాయవాది కావాలి",
    "Do you wish to add it to Haq?": "దీన్ని Haq కు జోడించాలనుకుంటున్నారా?",
    "Can't find what you need?": "మీకు కావాల్సింది దొరకలేదా?",
    "Ask for it to be added": "దీన్ని జోడించమని అడగండి",
    "Tell us what's missing. Your email app opens with this filled in, and nothing is sent until you send it.": "ఏమి లేదో మాకు చెప్పండి. ఇది నింపి మీ ఈమెయిల్ యాప్ తెరుచుకుంటుంది, మీరు పంపేవరకు ఏదీ పంపబడదు.",
    "Your name": "మీ పేరు",
    "optional": "ఐచ్ఛికం",
    "What should be added, and why?": "ఏమి జోడించాలి, ఎందుకు?",
    "For example: add Snapchat, because someone is harassing me there.": "ఉదాహరణకు: Snapchat జోడించండి, ఎందుకంటే అక్కడ ఎవరో నన్ను వేధిస్తున్నారు.",
    "What is it about?": "ఇది దేని గురించి?",
    "Functionality": "ఫంక్షనాలిటీ",
    "Something Haq should do": "Haq చేయాల్సిన పని",
    "How it works": "ఇది ఎలా పనిచేస్తుంది",
    "How it looks": "ఇది ఎలా కనిపిస్తుంది",
    "Please write a few words about what should be added.": "దయచేసి ఏమి జోడించాలో కొన్ని మాటల్లో రాయండి.",
    "Back": "వెనక్కి",
    "Continue to email": "ఈమెయిల్‌కు కొనసాగించండి",
    "Thank you": "ధన్యవాదాలు",
    "Finish in the page that opened: it opens your email app with everything filled in.": "తెరుచుకున్న పేజీలో పూర్తి చేయండి: అది అంతా నింపి మీ ఈమెయిల్ యాప్‌ను తెరుస్తుంది.",
    "Back to search": "శోధనకు తిరిగి వెళ్లండి",
    "Search": "వెతకండి",
    "Search Haq": "Haq లో వెతకండి",
    "What happened? Search Haq…": "ఏమి జరిగింది? Haq లో వెతకండి…",
    "Search: what happened, an app, a law, a scheme…": "వెతకండి: ఏమి జరిగింది, ఒక యాప్, ఒక చట్టం, ఒక పథకం…",
    "Close": "మూసివేయండి",
    "Try": "ప్రయత్నించండి",
    "Searches stay on this device.": "శోధనలు ఈ పరికరంలోనే ఉంటాయి.",
    "Nothing found. Try another word, or pick one below.": "ఏదీ దొరకలేదు. మరో పదంతో ప్రయత్నించండి, లేదా కింద ఒకటి ఎంచుకోండి.",
    "results": "ఫలితాలు",
    "Opens the Haq website": "Haq వెబ్‌సైట్‌ను తెరుస్తుంది",
    "Do this now": "ఇప్పుడే ఇది చేయండి",
    "Helplines": "హెల్ప్‌లైన్‌లు",
    "Sample cases": "నమూనా కేసులు",
    "Apps and websites": "యాప్‌లు, వెబ్‌సైట్‌లు",
    "Laws in Haq": "హక్‌లోని చట్టాలు",
    "Government schemes": "ప్రభుత్వ పథకాలు",
    "For businesses": "వ్యాపారాల కోసం",
    "Guides": "గైడ్‌లు",
    "SOS: call 112 and share where you are": "SOS: 112 కు కాల్ చేసి, మీరు ఎక్కడ ఉన్నారో పంచుకోండి",
    "If you are in danger right now": "మీరు ఇప్పుడే ప్రమాదంలో ఉంటే",
    "Report abuse or harassment": "వేధింపులు లేదా దుర్వినియోగాన్ని రిపోర్ట్ చేయండి",
    "Laws that may apply, where to complain, FIR ready": "వర్తించే చట్టాలు, ఎక్కడ ఫిర్యాదు చేయాలి, FIR సిద్ధం",
    "File an FIR, Zero FIR or e-FIR": "FIR, జీరో FIR లేదా e-FIR దాఖలు చేయండి",
    "Ready FIR text, and where to file it online": "సిద్ధంగా ఉన్న FIR టెక్స్ట్, దాన్ని ఆన్‌లైన్‌లో ఎక్కడ దాఖలు చేయాలి",
    "Money lost in an online fraud: call 1930": "ఆన్‌లైన్ మోసంలో డబ్బు పోయింది: 1930 కు కాల్ చేయండి",
    "National cyber crime helpline, then cybercrime.gov.in": "జాతీయ సైబర్ క్రైమ్ హెల్ప్‌లైన్, తర్వాత cybercrime.gov.in",
    "Bank fraud: the RBI 5-day rule from 1 January 2027": "బ్యాంక్ మోసం: 1 జనవరి 2027 నుండి RBI 5-రోజుల నియమం",
    "Guide on the Haq website": "Haq వెబ్‌సైట్‌లో గైడ్",
    "Report a scam": "మోసాన్ని రిపోర్ట్ చేయండి",
    "What to do first, where to report in your country, a report ready to copy": "ముందుగా ఏమి చేయాలి, మీ దేశంలో ఎక్కడ రిపోర్ట్ చేయాలి, కాపీ చేసుకోవడానికి సిద్ధంగా ఉన్న రిపోర్ట్",
    "Find government schemes": "ప్రభుత్వ పథకాలను కనుక్కోండి",
    "Pension, insurance, free treatment, farmers, maternity, scholarships": "పెన్షన్, బీమా, ఉచిత వైద్యం, రైతులు, ప్రసూతి, స్కాలర్‌షిప్‌లు",
    "I've had a data breach: who to tell and by when": "నాకు డేటా లీక్ జరిగింది: ఎవరికి, ఎప్పటిలోగా చెప్పాలి",
    "Reporting clock for DPDP, GDPR and more": "DPDP, GDPR, ఇంకా ఇతరాల కోసం రిపోర్టింగ్ గడువు గడియారం",
    "Check my privacy notice": "నా గోప్యతా నోటీసును తనిఖీ చేయండి",
    "Against India's DPDP Act and the GDPR": "భారతదేశ DPDP చట్టం, GDPR తో పోల్చి",
    "Map my compliance": "నా కంప్లయన్స్‌ను మ్యాప్ చేయండి",
    "Laws and standards by industry and region": "పరిశ్రమ, ప్రాంతం వారీగా చట్టాలు, ప్రమాణాలు",
    "Community": "కమ్యూనిటీ",
    "Ask, suggest or report a problem": "అడగండి, సూచించండి లేదా సమస్యను రిపోర్ట్ చేయండి",
    "How Haq keeps your data private": "Haq మీ డేటాను ఎలా గోప్యంగా ఉంచుతుంది",
    "Privacy notice": "గోప్యతా నోటీసు",
    "Emergency: police, fire, ambulance": "అత్యవసరం: పోలీసులు, అగ్నిమాపక దళం, అంబులెన్స్",
    "Women helpline": "మహిళా హెల్ప్‌లైన్",
    "Child helpline": "పిల్లల హెల్ప్‌లైన్",
    "Cyber fraud helpline": "సైబర్ మోసం హెల్ప్‌లైన్",
    "National Consumer Helpline": "జాతీయ వినియోగదారుల హెల్ప్‌లైన్", "Labour complaints: SAMADHAN": "కార్మిక ఫిర్యాదులు: SAMADHAN",
    "Free legal aid (NALSA)": "ఉచిత న్యాయ సహాయం (NALSA)",
    "Haq knowledge base": "Haq నాలెడ్జ్ బేస్",
    "Guide: Report": "గైడ్: రిపోర్ట్",
    "Guide: report on an app or online": "గైడ్: యాప్‌లో లేదా ఆన్‌లైన్‌లో రిపోర్ట్ చేయడం",
    "Guide: SOS": "గైడ్: SOS",
    "Guide: government schemes": "గైడ్: ప్రభుత్వ పథకాలు",
    "Guide: data breach reporting clock": "గైడ్: డేటా లీక్ రిపోర్టింగ్ గడువు గడియారం",
    "Open in Report": "రిపోర్ట్‌లో తెరవండి",
    "Open in Schemes": "పథకాల్లో తెరవండి",
    "Open the compliance map": "కంప్లయన్స్ మ్యాప్ తెరవండి",
    "Report on this app": "ఈ యాప్‌లో రిపోర్ట్ చేయండి",
  },
  ta: {
    "Are you in danger now?": "நீங்கள் இப்போது ஆபத்தில் இருக்கிறீர்களா?",
    "What do you need help with?": "உங்களுக்கு எதில் உதவி தேவை?",
    "Type in your own words, or tap one of these.": "உங்கள் சொந்த வார்த்தைகளில் தட்டச்சு செய்யுங்கள், அல்லது இவற்றில் ஒன்றைத் தட்டுங்கள்.",
    "Someone is harassing me": "யாரோ என்னைத் தொல்லை செய்கிறார்கள்",
    "I lost money online": "ஆன்லைனில் பணத்தை இழந்தேன்",
    "Something happened on an app": "ஒரு ஆப்பில் ஏதோ நடந்தது",
    "Which government schemes can I get?": "எனக்கு எந்த அரசுத் திட்டங்கள் கிடைக்கும்?",
    "My company had a data breach": "என் நிறுவனத்தில் தரவு மீறல் நடந்தது",
    "I need a free lawyer": "எனக்கு இலவச வழக்கறிஞர் தேவை",
    "Do you wish to add it to Haq?": "இதை Haq-இல் சேர்க்க விரும்புகிறீர்களா?",
    "Can't find what you need?": "உங்களுக்குத் தேவையானது கிடைக்கவில்லையா?",
    "Ask for it to be added": "இதைச் சேர்க்கும்படி கோருங்கள்",
    "Tell us what's missing. Your email app opens with this filled in, and nothing is sent until you send it.": "என்ன விடுபட்டுள்ளது என்று எங்களிடம் சொல்லுங்கள். இது நிரப்பப்பட்ட நிலையில் உங்கள் ஈமெயில் ஆப் திறக்கும், நீங்கள் அனுப்பும் வரை எதுவும் அனுப்பப்படாது.",
    "Your name": "உங்கள் பெயர்",
    "optional": "விருப்பத்திற்குரியது",
    "What should be added, and why?": "எதைச் சேர்க்க வேண்டும், ஏன்?",
    "For example: add Snapchat, because someone is harassing me there.": "உதாரணமாக: Snapchat-ஐச் சேருங்கள், ஏனெனில் அங்கே யாரோ என்னைத் தொல்லை செய்கிறார்கள்.",
    "What is it about?": "இது எதைப் பற்றியது?",
    "Functionality": "செயல்பாடு",
    "Something Haq should do": "Haq செய்ய வேண்டிய ஒன்று",
    "How it works": "இது எப்படி வேலை செய்கிறது",
    "How it looks": "இது எப்படித் தெரிகிறது",
    "Please write a few words about what should be added.": "எதைச் சேர்க்க வேண்டும் என்று தயவுசெய்து சில வார்த்தைகள் எழுதுங்கள்.",
    "Back": "பின்செல்",
    "Continue to email": "ஈமெயிலுக்குத் தொடரவும்",
    "Thank you": "நன்றி",
    "Finish in the page that opened: it opens your email app with everything filled in.": "திறந்த பக்கத்தில் முடியுங்கள்: அது எல்லாம் நிரப்பப்பட்ட நிலையில் உங்கள் ஈமெயில் ஆப்பைத் திறக்கும்.",
    "Back to search": "தேடலுக்குத் திரும்பு",
    "Search": "தேடு",
    "Search Haq": "Haq-இல் தேடுங்கள்",
    "What happened? Search Haq…": "என்ன நடந்தது? Haq-இல் தேடுங்கள்…",
    "Search: what happened, an app, a law, a scheme…": "தேடுங்கள்: என்ன நடந்தது, ஒரு ஆப், ஒரு சட்டம், ஒரு திட்டம்…",
    "Close": "மூடு",
    "Try": "முயற்சியுங்கள்",
    "Searches stay on this device.": "தேடல்கள் இந்தச் சாதனத்திலேயே இருக்கும்.",
    "Nothing found. Try another word, or pick one below.": "எதுவும் கிடைக்கவில்லை. வேறு சொல்லை முயலுங்கள், அல்லது கீழே ஒன்றைத் தேர்ந்தெடுங்கள்.",
    "results": "முடிவுகள்",
    "Opens the Haq website": "Haq இணையதளத்தைத் திறக்கும்",
    "Do this now": "இப்போதே இதைச் செய்யுங்கள்",
    "Helplines": "உதவி எண்கள்",
    "Sample cases": "மாதிரி வழக்குகள்",
    "Apps and websites": "ஆப்கள் மற்றும் இணையதளங்கள்",
    "Laws in Haq": "ஹக்கில் உள்ள சட்டங்கள்",
    "Government schemes": "அரசுத் திட்டங்கள்",
    "For businesses": "வணிகங்களுக்கு",
    "Guides": "வழிகாட்டிகள்",
    "SOS: call 112 and share where you are": "SOS: 112-ஐ அழைத்து நீங்கள் எங்கே இருக்கிறீர்கள் என்று பகிருங்கள்",
    "If you are in danger right now": "நீங்கள் இப்போதே ஆபத்தில் இருந்தால்",
    "Report abuse or harassment": "துன்புறுத்தல் அல்லது தொல்லையைப் புகாரளியுங்கள்",
    "Laws that may apply, where to complain, FIR ready": "பொருந்தக்கூடிய சட்டங்கள், எங்கே புகார் அளிப்பது, FIR தயார்",
    "File an FIR, Zero FIR or e-FIR": "FIR, Zero FIR அல்லது e-FIR பதிவு செய்யுங்கள்",
    "Ready FIR text, and where to file it online": "தயாரான FIR உரையும், அதை ஆன்லைனில் எங்கே பதிவு செய்வது என்பதும்",
    "Money lost in an online fraud: call 1930": "ஆன்லைன் மோசடியில் பணம் இழந்தீர்களா: 1930-ஐ அழையுங்கள்",
    "National cyber crime helpline, then cybercrime.gov.in": "தேசிய சைபர் கிரைம் உதவி எண், பிறகு cybercrime.gov.in",
    "Bank fraud: the RBI 5-day rule from 1 January 2027": "வங்கி மோசடி: 1 January 2027 முதல் RBI-இன் 5 நாள் விதி",
    "Guide on the Haq website": "Haq இணையதளத்தில் வழிகாட்டி",
    "Report a scam": "மோசடியைப் புகாரளியுங்கள்",
    "What to do first, where to report in your country, a report ready to copy": "முதலில் என்ன செய்வது, உங்கள் நாட்டில் எங்கே புகாரளிப்பது, நகலெடுக்கத் தயாரான புகார்",
    "Find government schemes": "அரசுத் திட்டங்களைக் கண்டறியுங்கள்",
    "Pension, insurance, free treatment, farmers, maternity, scholarships": "ஓய்வூதியம், காப்பீடு, இலவச சிகிச்சை, விவசாயிகள், மகப்பேறு, கல்வி உதவித்தொகை",
    "I've had a data breach: who to tell and by when": "எனக்குத் தரவு மீறல் நடந்தது: யாரிடம், எப்போதுக்குள் சொல்வது",
    "Reporting clock for DPDP, GDPR and more": "DPDP, GDPR மற்றும் பலவற்றுக்கான புகாரளிப்புக் கடிகாரம்",
    "Check my privacy notice": "என் தனியுரிமை அறிவிப்பைச் சரிபார்",
    "Against India's DPDP Act and the GDPR": "இந்தியாவின் DPDP Act மற்றும் GDPR-உடன் ஒப்பிட்டு",
    "Map my compliance": "என் இணக்கத்தை வரைபடமாக்கு",
    "Laws and standards by industry and region": "தொழில்துறை மற்றும் பிராந்திய வாரியாகச் சட்டங்களும் தரநிலைகளும்",
    "Community": "சமூகம்",
    "Ask, suggest or report a problem": "கேளுங்கள், பரிந்துரையுங்கள் அல்லது சிக்கலைப் புகாரளியுங்கள்",
    "How Haq keeps your data private": "Haq உங்கள் தரவை எப்படித் தனிப்பட்டதாக வைத்திருக்கிறது",
    "Privacy notice": "தனியுரிமை அறிவிப்பு",
    "Emergency: police, fire, ambulance": "அவசரம்: காவல்துறை, தீயணைப்பு, ஆம்புலன்ஸ்",
    "Women helpline": "பெண்கள் உதவி எண்",
    "Child helpline": "குழந்தைகள் உதவி எண்",
    "Cyber fraud helpline": "சைபர் மோசடி உதவி எண்",
    "National Consumer Helpline": "தேசிய நுகர்வோர் உதவி எண்", "Labour complaints: SAMADHAN": "தொழிலாளர் புகார்கள்: SAMADHAN",
    "Free legal aid (NALSA)": "இலவச சட்ட உதவி (NALSA)",
    "Haq knowledge base": "Haq அறிவுத் தளம்",
    "Guide: Report": "வழிகாட்டி: புகார்",
    "Guide: report on an app or online": "வழிகாட்டி: ஒரு ஆப்பில் அல்லது ஆன்லைனில் புகாரளித்தல்",
    "Guide: SOS": "வழிகாட்டி: SOS",
    "Guide: government schemes": "வழிகாட்டி: அரசுத் திட்டங்கள்",
    "Guide: data breach reporting clock": "வழிகாட்டி: தரவு மீறல் புகாரளிப்புக் கடிகாரம்",
    "Open in Report": "Report-இல் திறக்கவும்",
    "Open in Schemes": "Schemes-இல் திறக்கவும்",
    "Open the compliance map": "இணக்க வரைபடத்தைத் திறக்கவும்",
    "Report on this app": "இந்த ஆப்பில் புகாரளியுங்கள்",
  },
  ml: {
    "Are you in danger now?": "നിങ്ങൾ ഇപ്പോൾ അപകടത്തിലാണോ?",
    "What do you need help with?": "നിങ്ങൾക്ക് എന്തിനാണ് സഹായം വേണ്ടത്?",
    "Type in your own words, or tap one of these.": "നിങ്ങളുടെ സ്വന്തം വാക്കുകളിൽ ടൈപ്പ് ചെയ്യുക, അല്ലെങ്കിൽ ഇവയിലൊന്ന് ടാപ്പ് ചെയ്യുക.",
    "Someone is harassing me": "ആരോ എന്നെ ഉപദ്രവിക്കുന്നു",
    "I lost money online": "എനിക്ക് ഓൺലൈനിൽ പണം നഷ്ടപ്പെട്ടു",
    "Something happened on an app": "ഒരു ആപ്പിൽ എന്തോ സംഭവിച്ചു",
    "Which government schemes can I get?": "എനിക്ക് ഏതൊക്കെ സർക്കാർ പദ്ധതികൾ ലഭിക്കും?",
    "My company had a data breach": "എന്റെ കമ്പനിയിൽ ഡേറ്റാ ചോർച്ചയുണ്ടായി",
    "I need a free lawyer": "എനിക്ക് ഒരു സൗജന്യ അഭിഭാഷകനെ വേണം",
    "Do you wish to add it to Haq?": "ഇത് Haq-ൽ ചേർക്കണമെന്ന് നിങ്ങൾ ആഗ്രഹിക്കുന്നുണ്ടോ?",
    "Can't find what you need?": "നിങ്ങൾക്ക് വേണ്ടത് കണ്ടെത്താനായില്ലേ?",
    "Ask for it to be added": "ഇത് ചേർക്കാൻ ആവശ്യപ്പെടുക",
    "Tell us what's missing. Your email app opens with this filled in, and nothing is sent until you send it.": "എന്താണ് ഇല്ലാത്തതെന്ന് ഞങ്ങളോട് പറയുക. ഇത് പൂരിപ്പിച്ച നിലയിൽ നിങ്ങളുടെ ഇമെയിൽ ആപ്പ് തുറക്കും, നിങ്ങൾ അയയ്ക്കുന്നതുവരെ ഒന്നും അയയ്ക്കില്ല.",
    "Your name": "നിങ്ങളുടെ പേര്",
    "optional": "ഐച്ഛികം",
    "What should be added, and why?": "എന്ത് ചേർക്കണം, എന്തുകൊണ്ട്?",
    "For example: add Snapchat, because someone is harassing me there.": "ഉദാഹരണത്തിന്: Snapchat ചേർക്കുക, കാരണം അവിടെ ഒരാൾ എന്നെ ഉപദ്രവിക്കുന്നു.",
    "What is it about?": "ഇത് എന്തിനെക്കുറിച്ചാണ്?",
    "Functionality": "ഫംഗ്ഷണാലിറ്റി",
    "Something Haq should do": "Haq ചെയ്യേണ്ട ഒരു കാര്യം",
    "How it works": "ഇത് എങ്ങനെ പ്രവർത്തിക്കുന്നു",
    "How it looks": "ഇത് എങ്ങനെ കാണപ്പെടുന്നു",
    "Please write a few words about what should be added.": "എന്ത് ചേർക്കണമെന്ന് ദയവായി കുറച്ച് വാക്കുകൾ എഴുതുക.",
    "Back": "പിന്നോട്ട്",
    "Continue to email": "ഇമെയിലിലേക്ക് തുടരുക",
    "Thank you": "നന്ദി",
    "Finish in the page that opened: it opens your email app with everything filled in.": "തുറന്ന പേജിൽ പൂർത്തിയാക്കുക: എല്ലാം പൂരിപ്പിച്ച നിലയിൽ അത് നിങ്ങളുടെ ഇമെയിൽ ആപ്പ് തുറക്കും.",
    "Back to search": "തിരയലിലേക്ക് മടങ്ങുക",
    "Search": "തിരയുക",
    "Search Haq": "Haq-ൽ തിരയുക",
    "What happened? Search Haq…": "എന്താണ് സംഭവിച്ചത്? Haq-ൽ തിരയുക…",
    "Search: what happened, an app, a law, a scheme…": "തിരയുക: എന്ത് സംഭവിച്ചു, ഒരു ആപ്പ്, ഒരു നിയമം, ഒരു പദ്ധതി…",
    "Close": "അടയ്ക്കുക",
    "Try": "പരീക്ഷിക്കുക",
    "Searches stay on this device.": "തിരയലുകൾ ഈ ഉപകരണത്തിൽ തന്നെ നിൽക്കും.",
    "Nothing found. Try another word, or pick one below.": "ഒന്നും കണ്ടെത്തിയില്ല. മറ്റൊരു വാക്ക് പരീക്ഷിക്കൂ, അല്ലെങ്കിൽ താഴെ നിന്ന് ഒന്ന് തിരഞ്ഞെടുക്കൂ.",
    "results": "ഫലങ്ങൾ",
    "Opens the Haq website": "Haq വെബ്സൈറ്റ് തുറക്കുന്നു",
    "Do this now": "ഇപ്പോൾ ഇത് ചെയ്യുക",
    "Helplines": "ഹെൽപ്‌ലൈനുകൾ",
    "Sample cases": "സാമ്പിൾ കേസുകൾ",
    "Apps and websites": "ആപ്പുകളും വെബ്സൈറ്റുകളും",
    "Laws in Haq": "ഹഖിലെ നിയമങ്ങൾ",
    "Government schemes": "സർക്കാർ പദ്ധതികൾ",
    "For businesses": "ബിസിനസുകൾക്ക്",
    "Guides": "ഗൈഡുകൾ",
    "SOS: call 112 and share where you are": "SOS: 112-ൽ വിളിച്ച് നിങ്ങൾ എവിടെയാണെന്ന് പങ്കിടുക",
    "If you are in danger right now": "നിങ്ങൾ ഇപ്പോൾ അപകടത്തിലാണെങ്കിൽ",
    "Report abuse or harassment": "അധിക്ഷേപമോ ഉപദ്രവമോ റിപ്പോർട്ട് ചെയ്യുക",
    "Laws that may apply, where to complain, FIR ready": "ബാധകമായേക്കാവുന്ന നിയമങ്ങൾ, എവിടെ പരാതി നൽകണം, FIR തയ്യാർ",
    "File an FIR, Zero FIR or e-FIR": "ഒരു FIR, Zero FIR അല്ലെങ്കിൽ e-FIR ഫയൽ ചെയ്യുക",
    "Ready FIR text, and where to file it online": "തയ്യാറായ FIR വാചകവും അത് ഓൺലൈനായി എവിടെ ഫയൽ ചെയ്യണമെന്നും",
    "Money lost in an online fraud: call 1930": "ഓൺലൈൻ തട്ടിപ്പിൽ പണം നഷ്ടപ്പെട്ടു: 1930-ൽ വിളിക്കുക",
    "National cyber crime helpline, then cybercrime.gov.in": "ദേശീയ സൈബർ ക്രൈം ഹെൽപ്‌ലൈൻ, പിന്നെ cybercrime.gov.in",
    "Bank fraud: the RBI 5-day rule from 1 January 2027": "ബാങ്ക് തട്ടിപ്പ്: 1 January 2027 മുതലുള്ള RBI 5 ദിവസ നിയമം",
    "Guide on the Haq website": "Haq വെബ്സൈറ്റിലെ ഗൈഡ്",
    "Report a scam": "തട്ടിപ്പ് റിപ്പോർട്ട് ചെയ്യുക",
    "What to do first, where to report in your country, a report ready to copy": "ആദ്യം എന്ത് ചെയ്യണം, നിങ്ങളുടെ രാജ്യത്ത് എവിടെ റിപ്പോർട്ട് ചെയ്യണം, കോപ്പി ചെയ്യാൻ തയ്യാറായ ഒരു റിപ്പോർട്ട്",
    "Find government schemes": "സർക്കാർ പദ്ധതികൾ കണ്ടെത്തുക",
    "Pension, insurance, free treatment, farmers, maternity, scholarships": "പെൻഷൻ, ഇൻഷുറൻസ്, സൗജന്യ ചികിത്സ, കർഷകർ, പ്രസവം, സ്കോളർഷിപ്പുകൾ",
    "I've had a data breach: who to tell and by when": "എനിക്ക് ഡേറ്റാ ചോർച്ചയുണ്ടായി: ആരെ അറിയിക്കണം, എപ്പോഴേക്ക്",
    "Reporting clock for DPDP, GDPR and more": "DPDP, GDPR എന്നിവയ്ക്കും മറ്റുമുള്ള റിപ്പോർട്ടിംഗ് സമയക്രമം",
    "Check my privacy notice": "എന്റെ സ്വകാര്യതാ അറിയിപ്പ് പരിശോധിക്കുക",
    "Against India's DPDP Act and the GDPR": "ഇന്ത്യയുടെ DPDP നിയമവും GDPR-ഉം അനുസരിച്ച്",
    "Map my compliance": "എന്റെ കംപ്ലയൻസ് മാപ്പ് ചെയ്യുക",
    "Laws and standards by industry and region": "വ്യവസായ മേഖലയും പ്രദേശവും അനുസരിച്ച് നിയമങ്ങളും മാനദണ്ഡങ്ങളും",
    "Community": "കമ്മ്യൂണിറ്റി",
    "Ask, suggest or report a problem": "ചോദിക്കുക, നിർദ്ദേശിക്കുക അല്ലെങ്കിൽ ഒരു പ്രശ്നം റിപ്പോർട്ട് ചെയ്യുക",
    "How Haq keeps your data private": "Haq നിങ്ങളുടെ ഡേറ്റ എങ്ങനെ സ്വകാര്യമായി സൂക്ഷിക്കുന്നു",
    "Privacy notice": "സ്വകാര്യതാ അറിയിപ്പ്",
    "Emergency: police, fire, ambulance": "അടിയന്തരം: പോലീസ്, അഗ്നിശമന സേന, ആംബുലൻസ്",
    "Women helpline": "വനിതാ ഹെൽപ്‌ലൈൻ",
    "Child helpline": "ചൈൽഡ് ഹെൽപ്‌ലൈൻ",
    "Cyber fraud helpline": "സൈബർ തട്ടിപ്പ് ഹെൽപ്‌ലൈൻ",
    "National Consumer Helpline": "ദേശീയ ഉപഭോക്തൃ ഹെൽപ്പ്‌ലൈൻ", "Labour complaints: SAMADHAN": "തൊഴിൽ പരാതികൾ: SAMADHAN",
    "Free legal aid (NALSA)": "സൗജന്യ നിയമ സഹായം (NALSA)",
    "Haq knowledge base": "Haq വിജ്ഞാന ശേഖരം",
    "Guide: Report": "ഗൈഡ്: റിപ്പോർട്ട്",
    "Guide: report on an app or online": "ഗൈഡ്: ഒരു ആപ്പിലോ ഓൺലൈനിലോ റിപ്പോർട്ട് ചെയ്യൽ",
    "Guide: SOS": "ഗൈഡ്: SOS",
    "Guide: government schemes": "ഗൈഡ്: സർക്കാർ പദ്ധതികൾ",
    "Guide: data breach reporting clock": "ഗൈഡ്: ഡേറ്റാ ചോർച്ച റിപ്പോർട്ടിംഗ് സമയക്രമം",
    "Open in Report": "റിപ്പോർട്ടിൽ തുറക്കുക",
    "Open in Schemes": "പദ്ധതികളിൽ തുറക്കുക",
    "Open the compliance map": "കംപ്ലയൻസ് മാപ്പ് തുറക്കുക",
    "Report on this app": "ഈ ആപ്പിൽ റിപ്പോർട്ട് ചെയ്യുക",
  },
  kn: {
    "Are you in danger now?": "ನೀವು ಈಗ ಅಪಾಯದಲ್ಲಿದ್ದೀರಾ?",
    "What do you need help with?": "ನಿಮಗೆ ಯಾವುದರಲ್ಲಿ ಸಹಾಯ ಬೇಕು?",
    "Type in your own words, or tap one of these.": "ನಿಮ್ಮದೇ ಮಾತುಗಳಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ, ಅಥವಾ ಇವುಗಳಲ್ಲಿ ಒಂದನ್ನು ಟ್ಯಾಪ್ ಮಾಡಿ.",
    "Someone is harassing me": "ಯಾರೋ ನನಗೆ ಕಿರುಕುಳ ನೀಡುತ್ತಿದ್ದಾರೆ",
    "I lost money online": "ನಾನು ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಹಣ ಕಳೆದುಕೊಂಡೆ",
    "Something happened on an app": "ಆ್ಯಪ್‌ನಲ್ಲಿ ಏನೋ ನಡೆಯಿತು",
    "Which government schemes can I get?": "ನನಗೆ ಯಾವ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಸಿಗಬಹುದು?",
    "My company had a data breach": "ನನ್ನ ಕಂಪನಿಯಲ್ಲಿ ಡೇಟಾ ಸೋರಿಕೆ ಆಯಿತು",
    "I need a free lawyer": "ನನಗೆ ಉಚಿತ ವಕೀಲರು ಬೇಕು",
    "Do you wish to add it to Haq?": "ಇದನ್ನು Haq ಗೆ ಸೇರಿಸಬೇಕೆಂದು ಬಯಸುತ್ತೀರಾ?",
    "Can't find what you need?": "ನಿಮಗೆ ಬೇಕಾದ್ದು ಸಿಗಲಿಲ್ಲವೇ?",
    "Ask for it to be added": "ಇದನ್ನು ಸೇರಿಸಲು ಕೇಳಿ",
    "Tell us what's missing. Your email app opens with this filled in, and nothing is sent until you send it.": "ಏನು ಕಾಣೆಯಾಗಿದೆ ಎಂದು ನಮಗೆ ತಿಳಿಸಿ. ಇದು ತುಂಬಿದ ಸ್ಥಿತಿಯಲ್ಲಿ ನಿಮ್ಮ ಇಮೇಲ್ ಆ್ಯಪ್ ತೆರೆಯುತ್ತದೆ, ಮತ್ತು ನೀವು ಕಳುಹಿಸುವವರೆಗೆ ಏನನ್ನೂ ಕಳುಹಿಸಲಾಗುವುದಿಲ್ಲ.",
    "Your name": "ನಿಮ್ಮ ಹೆಸರು",
    "optional": "ಐಚ್ಛಿಕ",
    "What should be added, and why?": "ಏನನ್ನು ಸೇರಿಸಬೇಕು, ಮತ್ತು ಏಕೆ?",
    "For example: add Snapchat, because someone is harassing me there.": "ಉದಾಹರಣೆಗೆ: Snapchat ಸೇರಿಸಿ, ಏಕೆಂದರೆ ಅಲ್ಲಿ ಯಾರೋ ನನಗೆ ಕಿರುಕುಳ ನೀಡುತ್ತಿದ್ದಾರೆ.",
    "What is it about?": "ಇದು ಯಾವುದರ ಬಗ್ಗೆ?",
    "Functionality": "ಕಾರ್ಯಕ್ಷಮತೆ",
    "Something Haq should do": "Haq ಮಾಡಬೇಕಾದ ಏನಾದರೂ",
    "How it works": "ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
    "How it looks": "ಇದು ಹೇಗೆ ಕಾಣುತ್ತದೆ",
    "Please write a few words about what should be added.": "ದಯವಿಟ್ಟು ಏನನ್ನು ಸೇರಿಸಬೇಕು ಎಂದು ಕೆಲವು ಪದಗಳಲ್ಲಿ ಬರೆಯಿರಿ.",
    "Back": "ಹಿಂದೆ",
    "Continue to email": "ಇಮೇಲ್‌ಗೆ ಮುಂದುವರಿಸಿ",
    "Thank you": "ಧನ್ಯವಾದಗಳು",
    "Finish in the page that opened: it opens your email app with everything filled in.": "ತೆರೆದ ಪುಟದಲ್ಲಿ ಮುಗಿಸಿ: ಅದು ಎಲ್ಲವನ್ನೂ ತುಂಬಿದ ಸ್ಥಿತಿಯಲ್ಲಿ ನಿಮ್ಮ ಇಮೇಲ್ ಆ್ಯಪ್ ತೆರೆಯುತ್ತದೆ.",
    "Back to search": "ಹುಡುಕಾಟಕ್ಕೆ ಹಿಂತಿರುಗಿ",
    "Search": "ಹುಡುಕಿ",
    "Search Haq": "Haq ನಲ್ಲಿ ಹುಡುಕಿ",
    "What happened? Search Haq…": "ಏನು ನಡೆಯಿತು? Haq ನಲ್ಲಿ ಹುಡುಕಿ…",
    "Search: what happened, an app, a law, a scheme…": "ಹುಡುಕಿ: ಏನು ನಡೆಯಿತು, ಆ್ಯಪ್, ಕಾನೂನು, ಯೋಜನೆ…",
    "Close": "ಮುಚ್ಚಿ",
    "Try": "ಪ್ರಯತ್ನಿಸಿ",
    "Searches stay on this device.": "ಹುಡುಕಾಟಗಳು ಈ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತವೆ.",
    "Nothing found. Try another word, or pick one below.": "ಏನೂ ಸಿಗಲಿಲ್ಲ. ಬೇರೆ ಪದ ಪ್ರಯತ್ನಿಸಿ, ಅಥವಾ ಕೆಳಗಿನ ಒಂದನ್ನು ಆರಿಸಿ.",
    "results": "ಫಲಿತಾಂಶಗಳು",
    "Opens the Haq website": "Haq ವೆಬ್‌ಸೈಟ್ ತೆರೆಯುತ್ತದೆ",
    "Do this now": "ಈಗಲೇ ಇದನ್ನು ಮಾಡಿ",
    "Helplines": "ಸಹಾಯವಾಣಿಗಳು",
    "Sample cases": "ಮಾದರಿ ಪ್ರಕರಣಗಳು",
    "Apps and websites": "ಆ್ಯಪ್‌ಗಳು ಮತ್ತು ವೆಬ್‌ಸೈಟ್‌ಗಳು",
    "Laws in Haq": "ಹಕ್‌ನಲ್ಲಿರುವ ಕಾನೂನುಗಳು",
    "Government schemes": "ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು",
    "For businesses": "ವ್ಯವಹಾರಗಳಿಗಾಗಿ",
    "Guides": "ಮಾರ್ಗದರ್ಶಿಗಳು",
    "SOS: call 112 and share where you are": "SOS: 112 ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು ನೀವು ಎಲ್ಲಿದ್ದೀರಿ ಎಂದು ಹಂಚಿಕೊಳ್ಳಿ",
    "If you are in danger right now": "ನೀವು ಈಗಲೇ ಅಪಾಯದಲ್ಲಿದ್ದರೆ",
    "Report abuse or harassment": "ದೌರ್ಜನ್ಯ ಅಥವಾ ಕಿರುಕುಳ ವರದಿ ಮಾಡಿ",
    "Laws that may apply, where to complain, FIR ready": "ಅನ್ವಯವಾಗಬಹುದಾದ ಕಾನೂನುಗಳು, ಎಲ್ಲಿ ದೂರು ನೀಡಬೇಕು, FIR ಸಿದ್ಧ",
    "File an FIR, Zero FIR or e-FIR": "FIR, ಝೀರೋ FIR ಅಥವಾ e-FIR ಸಲ್ಲಿಸಿ",
    "Ready FIR text, and where to file it online": "ಸಿದ್ಧ FIR ಪಠ್ಯ, ಮತ್ತು ಅದನ್ನು ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಎಲ್ಲಿ ಸಲ್ಲಿಸಬೇಕು",
    "Money lost in an online fraud: call 1930": "ಆನ್‌ಲೈನ್ ವಂಚನೆಯಲ್ಲಿ ಹಣ ಕಳೆದುಕೊಂಡಿರಾ: 1930 ಗೆ ಕರೆ ಮಾಡಿ",
    "National cyber crime helpline, then cybercrime.gov.in": "ರಾಷ್ಟ್ರೀಯ ಸೈಬರ್ ಅಪರಾಧ ಸಹಾಯವಾಣಿ, ನಂತರ cybercrime.gov.in",
    "Bank fraud: the RBI 5-day rule from 1 January 2027": "ಬ್ಯಾಂಕ್ ವಂಚನೆ: 1 January 2027 ರಿಂದ RBI ಯ 5 ದಿನಗಳ ನಿಯಮ",
    "Guide on the Haq website": "Haq ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿ ಮಾರ್ಗದರ್ಶಿ",
    "Report a scam": "ವಂಚನೆ ವರದಿ ಮಾಡಿ",
    "What to do first, where to report in your country, a report ready to copy": "ಮೊದಲು ಏನು ಮಾಡಬೇಕು, ನಿಮ್ಮ ದೇಶದಲ್ಲಿ ಎಲ್ಲಿ ವರದಿ ಮಾಡಬೇಕು, ಕಾಪಿ ಮಾಡಲು ಸಿದ್ಧ ವರದಿ",
    "Find government schemes": "ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ",
    "Pension, insurance, free treatment, farmers, maternity, scholarships": "ಪಿಂಚಣಿ, ವಿಮೆ, ಉಚಿತ ಚಿಕಿತ್ಸೆ, ರೈತರು, ಹೆರಿಗೆ, ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು",
    "I've had a data breach: who to tell and by when": "ನನಗೆ ಡೇಟಾ ಸೋರಿಕೆ ಆಗಿದೆ: ಯಾರಿಗೆ ಮತ್ತು ಯಾವಾಗದೊಳಗೆ ತಿಳಿಸಬೇಕು",
    "Reporting clock for DPDP, GDPR and more": "DPDP, GDPR ಮತ್ತು ಇನ್ನಷ್ಟಕ್ಕೆ ವರದಿ ಗಡಿಯಾರ",
    "Check my privacy notice": "ನನ್ನ ಗೌಪ್ಯತಾ ಸೂಚನೆ ಪರಿಶೀಲಿಸಿ",
    "Against India's DPDP Act and the GDPR": "ಭಾರತದ DPDP ಕಾಯ್ದೆ ಮತ್ತು GDPR ಗೆ ಹೋಲಿಸಿ",
    "Map my compliance": "ನನ್ನ ಅನುಸರಣೆಯ ನಕ್ಷೆ",
    "Laws and standards by industry and region": "ಉದ್ಯಮ ಮತ್ತು ಪ್ರದೇಶದ ಪ್ರಕಾರ ಕಾನೂನುಗಳು ಮತ್ತು ಮಾನದಂಡಗಳು",
    "Community": "ಸಮುದಾಯ",
    "Ask, suggest or report a problem": "ಕೇಳಿ, ಸೂಚಿಸಿ ಅಥವಾ ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ",
    "How Haq keeps your data private": "Haq ನಿಮ್ಮ ಡೇಟಾವನ್ನು ಹೇಗೆ ಖಾಸಗಿಯಾಗಿ ಇಡುತ್ತದೆ",
    "Privacy notice": "ಗೌಪ್ಯತಾ ಸೂಚನೆ",
    "Emergency: police, fire, ambulance": "ತುರ್ತು: ಪೊಲೀಸ್, ಅಗ್ನಿಶಾಮಕ, ಆಂಬ್ಯುಲೆನ್ಸ್",
    "Women helpline": "ಮಹಿಳಾ ಸಹಾಯವಾಣಿ",
    "Child helpline": "ಮಕ್ಕಳ ಸಹಾಯವಾಣಿ",
    "Cyber fraud helpline": "ಸೈಬರ್ ವಂಚನೆ ಸಹಾಯವಾಣಿ",
    "National Consumer Helpline": "ರಾಷ್ಟ್ರೀಯ ಗ್ರಾಹಕ ಸಹಾಯವಾಣಿ", "Labour complaints: SAMADHAN": "ಕಾರ್ಮಿಕ ದೂರುಗಳು: SAMADHAN",
    "Free legal aid (NALSA)": "ಉಚಿತ ಕಾನೂನು ನೆರವು (NALSA)",
    "Haq knowledge base": "Haq ಜ್ಞಾನ ಭಂಡಾರ",
    "Guide: Report": "ಮಾರ್ಗದರ್ಶಿ: ವರದಿ",
    "Guide: report on an app or online": "ಮಾರ್ಗದರ್ಶಿ: ಆ್ಯಪ್‌ನಲ್ಲಿ ಅಥವಾ ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ವರದಿ",
    "Guide: SOS": "ಮಾರ್ಗದರ್ಶಿ: SOS",
    "Guide: government schemes": "ಮಾರ್ಗದರ್ಶಿ: ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು",
    "Guide: data breach reporting clock": "ಮಾರ್ಗದರ್ಶಿ: ಡೇಟಾ ಸೋರಿಕೆ ವರದಿ ಗಡಿಯಾರ",
    "Open in Report": "ವರದಿಯಲ್ಲಿ ತೆರೆಯಿರಿ",
    "Open in Schemes": "ಯೋಜನೆಗಳಲ್ಲಿ ತೆರೆಯಿರಿ",
    "Open the compliance map": "ಅನುಸರಣೆ ನಕ್ಷೆ ತೆರೆಯಿರಿ",
    "Report on this app": "ಈ ಆ್ಯಪ್ ಬಗ್ಗೆ ವರದಿ ಮಾಡಿ",
  },
};
addDictionary(DICT);
const tr = (en) => t(en, DICT);

// ---------- Index ----------
let index = null;
const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function entry(e) {
  const shown = (e.pre ? `${e.pre}: ` : "") + tr(e.title);
  return { ...e, shown, shownSub: e.sub ? tr(e.sub) : "", hay: fold([e.pre, e.title, shown, e.sub, e.sub && tr(e.sub), e.kw].filter(Boolean).join(" ")).replace(/[^\p{L}\p{M}\p{N}]+/gu, " "), head: fold(`${e.pre || ""} ${e.title} ${shown}`) };
}

// Hindi (and a few Bengali) words for the sample cases, so "उबर ड्राइवर ने गाली दी" finds the Uber case.
const CASE_HI = {
  "zepto-partner": "ज़ेप्टो जेप्टो डिलीवरी थप्पड़ मारा", "urbancompany-pro": "अर्बन कंपनी ब्यूटीशियन परेशान", "uber-driver": "उबर ऊबर ड्राइवर गाली माँ कैब टैक्सी cab taxi উবার ক্যাব ট্যাক্সি চালক",
  "instagram-teen": "इंस्टाग्राम इंस्टा परेशान बच्चा नाबालिग", "street-assault": "सड़क मारपीट झगड़ा चोट", "trans-workplace": "ट्रांसजेंडर किन्नर दफ़्तर गाली",
  "zomato-delivery": "ज़ोमैटो जोमैटो डिलीवरी धमकी", "linkedin-recruiter": "लिंक्डइन अश्लील मैसेज", "facebook-fake-profile": "फेसबुक नकली प्रोफ़ाइल झूठ बदनामी",
  "morphed-images": "मॉर्फ फोटो तस्वीरें", "school-bullying": "स्कूल बच्चा मारा परेशान", "man-workplace": "दफ़्तर यौन उत्पीड़न सहकर्मी",
  "couple-attacked": "गे जोड़ा हमला पार्क", "family-harassed": "माँ बेटियाँ परेशान छेड़छाड़", "elderly-neighbour": "बुज़ुर्ग पड़ोसी धमकी",
  "uber-eats": "उबर ईट्स", "rapido-touching": "रैपिडो कैप्टन छुआ छेड़छाड़",
};
let building = null;
async function buildIndex() {
  const lang = currentLang();
  const list = inIndia() ? [...ACTIONS, ...HELPLINES, ...GUIDES] : [SOS_ANYWHERE, ...ACTIONS.filter((a) => !a.IN), ...GUIDES];
  // What to do now comes first: it needs only the small model. The rule packs (names of apps, laws, schemes) are much bigger and follow.
  await loadIntent();
  index = list.map(entry); index.lang = lang; index.partial = true;
  redraw();
  // Whole sentences, industries and schemes: bigger, so nobody waits for it. Rows already on screen stay where they are, so nothing moves under a finger.
  loadMeaning().then((ok) => ok && !out.querySelector("a.srch-r") && redraw());
  const safe = (p) => loadPack(p).catch(() => null);
  const [report, dir, ben, map, eng] = await Promise.all([
    safe("packs/report/india.json"), safe("packs/directory/india.json"), safe("packs/benefits/india.json"), safe("packs/map/world.json"),
    import("./report-engine.js").catch(() => null),
  ]);
  for (const x of eng?.EXAMPLES || []) list.push({ g: "cases", ic: "sparkle", title: x.label, sub: "Open in Report", href: `report.html#example=${encodeURIComponent(x.id)}`, kw: `${x.platform || ""} ${x.id.replace(/-/g, " ")} ${CASE_HI[x.id] || ""}` });
  for (const x of ben?.examples || []) list.push({ g: "cases", ic: "sparkle", title: x.label, sub: "Open in Schemes", href: `benefits.html#example=${encodeURIComponent(x.id)}`, kw: x.id.replace(/-/g, " ") });
  for (const x of report?.types || []) list.push({ g: "do", ic: "shield", for: "harass", title: x.label, sub: x.hint, href: "report.html", said: true, kw: `report ${(x.aliases || []).join(" ")}` });
  for (const a of dir?.apps || []) {
    const href = a.pack ? `report.html#app=${encodeURIComponent(a.pack)}` : `report.html#app=other&name=${encodeURIComponent(a.name)}`;
    list.push({ g: "apps", ic: "phone", title: a.name, sub: "Report on this app", href, kw: [...(a.aliases || []), a.kind, a.category].filter(Boolean).join(" ") });
  }
  for (const l of report?.laws || []) list.push({ g: "laws", ic: "scale", pre: l.ref, title: l.title, sub: "Open in Report", href: "report.html", kw: `section ${l.old || ""} ${(l.aliases || []).join(" ")}` });
  for (const s of ben?.schemes || []) list.push({ g: "schemes", id: s.id, ic: "landmark", title: s.name, sub: ben.i18n?.[lang]?.[s.benefit] || s.benefit, href: "benefits.html", kw: `${s.ministry || ""} ${s.id.replace(/-/g, " ")} yojana scheme योजना ${(s.aliases || []).join(" ")}` });
  for (const i of map?.items || []) list.push({ g: "biz", ic: "globe", title: i.name, sub: "Open the compliance map", href: "compliance.html#map", kw: `${i.kind || ""} ${i.what || ""} ${(i.aliases || []).join(" ")} ${Object.values(map.i18n || {}).map((d) => `${d[i.name] || ""} ${d[i.what] || ""}`).join(" ")}` });
  index = list.map(entry);
  index.lang = lang;
  // "I run a hospital" opens the compliance map with Healthcare picked. Found by meaning only, never by a shared word.
  index.industries = (map?.industries || []).map((i) => entry({ g: "do", ic: "globe", id: i.id, title: `${tr("Map my compliance")}: ${map.i18n?.[lang]?.[i.label] || i.label}`, sub: "Laws and standards by industry and region", href: `compliance.html#map&industry=${i.id}&home=${inIndia() ? "in" : ""}&clients=` }));
}

// Little words people type ("uber driver abused me") that never decide a match.
const STOP = new Set(("someone somebody anyone कोई werde কেউ meinen meiner wurde wurden worden hat habe fur জন্য i me my mine from took we us our you your he she it they them the a an and or of to in on at for with by is am are was were be been has have had do did not no this that there what how who where when why please mujhe mera meri mere mein main hai hain tha thi ka ki ke ko se ne aur kya mujhko मुझे मेरा मेरी मेरे में मैं है हैं था थी का की के को से ने और क्या लिए पर तक कौन सी सा वाला वाली वाले थे दी दिया दिए किया करना कर रहा रही रहे हुआ हुई हो गया गई गए गये ले लिया আমি আমার আমাকে আমায় এর এবং কি থেকে করেছে দিয়েছে নিয়েছে নিয়ে হয়েছে গেছে ich mich mir mein meine der die das ein eine und ist bin mit von zu im yo mi me el la los las un una y de en es con le les une et je moi mon ma est avec pour" + " " + STOP_WORDS).split(" "));

function byWords(q) {
  const all = fold(q).split(/[\s,.;:!?()/'’]+/).filter(Boolean);
  // "harassed", "cheating", "payments" also find "harassment", "cheat", "payment".
  let words = all.filter((w) => !STOP.has(w) && (w.length > 1 || /\d/.test(w))).map((w) => { const s = w.replace(/(ment|ing|ed|es|s)$/, ""); return s.length >= 5 ? s : w; }); // "united" stays whole
  if (!words.length) words = all.filter((w) => w.length > 1); // "help" alone still searches
  if (!words.length) return [];
  // Most words must match; with two or more, one may miss ("shouting" finds verbal abuse even if "driver" isn't there).
  const misses = words.length >= 2 ? Math.max(1, Math.floor(words.length * 0.4)) : 0;
  const scored = [];
  for (const e of index) {
    let s = 0, missed = 0;
    for (const w of words) {
      if (!(e.hay.startsWith(w) || e.hay.includes(` ${w}`))) { if (++missed > (e.g === "laws" || e.g === "biz" ? 0 : misses)) { s = -1; break; } continue; }
      s += e.head.startsWith(w) ? 6 : e.head.includes(` ${w}`) ? 4 : e.head.includes(w) ? 2 : 1;
    }
    s -= missed * 0.5;
    if (s > 0) scored.push([s + (e.g === "do" ? 2 : e.g === "help" ? 1 : 0), e]);
  }
  // Never a dead end: if nothing matches every word, the "do" and "help" entries that most words find come first.
  if (!scored.length) for (const e of index) {
    if (e.g !== "do" && e.g !== "help") continue;
    const hit = words.filter((w) => w.length > 2 && (e.hay.startsWith(w) || e.hay.includes(` ${w}`))).length;
    if (hit) scored.push([hit * 2 + (e.g === "do" ? 1 : 0), e]);
  }
  return scored.sort((a, b) => b[0] - a[0]).map(([, e]) => e);
}

// What the person means (search-intent.js) decides what to do now; the words still find names: apps, laws, schemes, standards.
// One word is matched as a word ("apk", "gdpr", "uber"): it says too little about what happened.
// The feature the words point to counts a little too, so a plain "i got scammed" is never outvoted.
const WORDS_COUNT = 0.2;
const SOME_DANGER = 0.2, MAYBE_DANGER = 0.35; // a likely emergency goes first even when something else is a little likelier
function meaning(q, hits = byWords(q)) {
  if (!ready() || !clean(q).includes(" ")) return [];
  const all = intentsOf(q);
  // An emergency the letters see stays first while the bigger model sees some danger too. In "i run a hospital" it sees none.
  const alarm = firstLook(q).find((m) => m.id === "danger"), danger = all.find((m) => m.id === "danger");
  if (alarm?.p >= MAYBE_DANGER && danger.p >= SOME_DANGER) danger.p = Math.max(danger.p, alarm.p);
  if (all[0]?.id === "other" && all[0].p >= 0.5 && all.find((m) => m.id === "danger").p < 0.2) return []; // "weather today": nothing Haq can help with, so the words decide
  // A shared word ("app", "number") never lifts business or schemes over someone who is being harassed, in danger or losing money.
  // An everyday dispute shares its words with abuse and fraud ("landlord", "boss", "deposit"): it leads only when it is clearly likelier.
  const rights = all.find((m) => m.id === "rights"); if (rights) rights.p /= 1.5;
  const p = (id) => all.find((m) => m.id === id)?.p || 0, word = hits[0]?.g === "do" ? hits[0].for : "";
  // And in a sentence with little danger in it, a shared word does not open SOS over lost money, which "money" and "scam" share between them.
  const outvoted = word === "danger" ? p("danger") < MAYBE_DANGER && p("money") + p("scam") + p("rights") > p("danger") + WORDS_COUNT : ["business", "schemes"].includes(word) && ["danger", "harass", "money", "scam"].some((id) => p(id) > p(word)) || 1.5 * p("rights") > p(word);
  const said = outvoted ? "" : word;
  const first = danger.p >= MAYBE_DANGER; // from the sentence alone: a stray "help" does not make an emergency
  // Danger and harassment read alike and can split the vote: when the two together outweigh business or schemes, those come after.
  const calm = (m) => (["business", "schemes"].includes(m.id) && p("danger") + p("harass") > m.p ? 0 : 1);
  return all.filter((m) => m.id !== "other").map((m) => ({ id: m.id, p: (m.p + (m.id === said ? WORDS_COUNT : 0)) / (said ? 1 + WORDS_COUNT : 1) })).sort((a, b) => first && ((b.id === "danger") - (a.id === "danger")) || calm(b) - calm(a) || b.p - a.p);
}
const clean = (q) => fold(q).replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
const EMERGENCY_NAMES = new Set(EMERGENCY.map((w) => clean(w)));
// The feature each intent opens. Outside India lost money opens Scam, which lists that country's own places to report.
const feature = (id) => index.find((e) => e.g === "do" && e.for === (id === "money" && !inIndia() ? "scam" : id));
// Where to take an everyday dispute, in India: the consumer helpline or the labour portal when it is one of those, then free legal aid.
const disputes = (q) => [...likely(rightsOf(q)).map((k) => DISPUTE[k]), "tel:15100"].map((href) => index.find((e) => e.g === "help" && e.href === href)).filter(Boolean);
export function search(q) {
  const hits = byWords(q), typed = clean(q);
  // An emergency, anywhere: Intelligent SOS first, because it knows the numbers of the country the person is in. Report and its laws are for India, so elsewhere SOS stands before it.
  const elsewhere = (e) => e !== feature("harass") && !["laws", "schemes"].includes(e.g);
  if (EMERGENCY_NAMES.has(typed)) return [...new Set([feature("danger"), ...(inIndia() ? [feature("harass"), ...hits] : hits.filter(elsewhere))])];
  // The name of an app, a law, a scheme, a standard or a helpline, or another name for it ("ola cabs", "zero fir"): the words are right.
  const named = (e) => (e.g === "do" ? !e.for : !["cases", "guides"].includes(e.g)) && ` ${clean(e.hay)} `.includes(` ${typed} `);
  if (typed && (hits.some(named) || (/^\p{L}+ \d+\p{L}?$/u.test(typed) && hits.some((e) => e.g === "laws")))) return hits;
  const means = meaning(q, hits);
  if (!means.length) return hits;
  // The likeliest intent first, then the next one when it is close. Danger comes with Report: safety first, then the laws and where to complain.
  const [a, b] = means, use = [a.id];
  if ((b.p >= 0.12 || (a.p < 0.6 && a.id !== "rights")) && !(a.id === "danger" && (["business", "schemes"].includes(b.id) || (b.id === "harass" && !inIndia())))) use.push(b.id); // a person in danger is not asking about compliance or schemes
  // A dispute that may also be danger ("labour pain"): danger first. The letters alone are less sure of it than whole sentences.
  if (a.id === "rights" && means.find((m) => m.id === "danger")?.p >= (whole() ? 0.12 : MAYBE_DANGER)) use.unshift("danger");
  if (a.id === "danger" && inIndia()) use.push("harass"); // Report and its laws are for India
  if (a.id === "scam" && inIndia()) use.push("money"); // money may be gone: 1930 is one tap away
  if (a.id === "harass" && !inIndia()) use.unshift("danger"); // abuse abroad: Intelligent SOS before Report, which covers India
  // Which industry, which scheme: the clear one, or up to three close ones for the person to pick from.
  const pick = (from, list) => likely(list).map((id) => from.find((e) => e.id === id)).filter(Boolean);
  const industry = a.id === "business" ? pick(index.industries || [], industriesOf(q)) : [], scheme = a.id === "schemes" ? pick(index.filter((e) => e.g === "schemes"), schemesOf(q)) : [];
  const first = [...new Set([...use.flatMap((id) => (id === "business" ? [...industry, feature(id)] : id === "rights" ? disputes(q) : [feature(id)])), ...scheme].filter(Boolean))];
  // Names found only through a shared word ("card" finds the e-Shram card) stay only when they belong to what the person means.
  const fits = (e) => (e.g === "schemes" ? a.id === "schemes" || (inIndia() && use.includes("schemes")) : e.g === "biz" ? use.includes("business") || use.includes("breach") : e.g === "laws" ? !["schemes", "business"].includes(a.id) && (a.id !== "danger" || inIndia()) : e.g !== "do" || (e.for ? use.includes(e.for) : a.id !== "rights" || inIndia())); // a refund dispute in Spain never offers an Indian FIR
  const rest = hits.filter((e) => !first.includes(e) && fits(e));
  return Object.assign([...first, ...rest], { lead: first[0]?.g, ask: use[0] === "danger" && a.id !== "harass" }); // "Are you in danger now?" stands above the results // an everyday dispute leads with a helpline, so that group comes first
}

// ---------- Sheet ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
let dlg, input, out, live;

function sheet() {
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.className = "srch";
  dlg.setAttribute("aria-label", tr("Search Haq"));
  dlg.innerHTML = `<div class="srch-box" role="search">
      <span class="srch-ico" aria-hidden="true">${icon("search")}</span>
      <input type="search" id="srch-q" autocomplete="off" enterkeyhint="search" spellcheck="false" data-nodraft
        placeholder="${esc(tr("Search: what happened, an app, a law, a scheme…"))}" aria-label="${esc(tr("Search Haq"))}" aria-controls="srch-out">
      <button type="button" class="srch-x" aria-label="${esc(tr("Close"))}">${icon("close") || "×"}</button>
    </div>
    <div id="srch-out" class="srch-out"></div>
    <p class="srch-foot">${icon("lock")}<span>${esc(tr("Searches stay on this device."))}</span></p>
    <p class="vh" aria-live="polite" id="srch-live"></p>`;
  document.body.append(dlg);
  input = dlg.querySelector("input"); out = dlg.querySelector(".srch-out"); live = dlg.querySelector("#srch-live");
  dlg.querySelector(".srch-x").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  input.addEventListener("input", draw);
  document.addEventListener("haq:lang", () => {
    index = null;
    dlg.setAttribute("aria-label", tr("Search Haq"));
    input.placeholder = tr("Search: what happened, an app, a law, a scheme…");
    input.setAttribute("aria-label", tr("Search Haq"));
    dlg.querySelector(".srch-x").setAttribute("aria-label", tr("Close"));
    dlg.querySelector(".srch-foot span").textContent = tr("Searches stay on this device.");
    if (dlg.open && !out.querySelector(".ask")) openSearch(input.value);
  });
  dlg.addEventListener("keydown", keys);
  out.addEventListener("click", (e) => {
    if (e.target.closest("[data-ask]")) { askView(input.value.trim()); return; }
    const s = e.target.closest("[data-try]");
    if (s) { input.value = s.dataset.try; draw(); input.focus(); return; }
    const a = e.target.closest("a[href]");
    if (a && !a.target) dlg.close();
  });
  dlg.addEventListener("close", () => { input.value = ""; document.documentElement.classList.remove("srch-open"); });
  return dlg;
}

const redraw = () => { if (dlg?.open && index?.lang === currentLang() && !out.querySelector(".ask")) draw(); };
function draw() {
  const q = [...input.value.trim()].slice(0, 300).join(""); // whole characters, so an emoji is never cut in two
  if (!index) { out.innerHTML = `<p class="srch-empty">…</p>`; return; }
  if (!q) {
    out.innerHTML = `<h2 class="srch-ask">${esc(tr("What do you need help with?"))}</h2><p class="srch-ask-sub">${esc(tr("Type in your own words, or tap one of these."))}</p><div class="srch-chips">${SUGGEST.map(([label, q]) => `<button type="button" class="chip" data-try="${esc(q)}">${esc(tr(label))}</button>`).join("")}</div>` + group("do", index.filter((e) => e.g === "do").slice(0, 6)) + askRow(false);
    live.textContent = "";
    return;
  }
  const hits = search(q);
  if (!hits.length && index.partial) { out.innerHTML = `<p class="srch-empty">…</p>`; return; }
  saidLink = `report.html#said=${encodeURIComponent(q)}`;
  // Scam opens with the kind of scam already picked, Schemes with what the person said about themselves. Both can be changed there.
  const kind = clean(q).includes(" ") ? scamKind(q) : "";
  scamLink = kind ? `scam.html#type=${kind}` : "scam.html";
  schemeLink = clean(q).includes(" ") ? `benefits.html#describe=${encodeURIComponent(q)}` : "benefits.html";
  // Nothing to do, no scheme or business result (a sample case is not the person's own case): Report is one tap away.
  // With no result at all Haq cannot tell which of the three fits, so none is marked as the main one.
  // The typed words ride along after the # (never sent to a server), so Report can show the laws they point to.
  const pick = (href, ic, label, main) => `<a class="btn ${main ? "primary" : "ghost"} small" href="${href}">${icon(ic)}<span>${esc(tr(label))}</span></a>`;
  const toReport = hits.lead === "help" || hits.some((e) => ["do", "schemes", "biz"].includes(e.g)) ? "" : `<p class="srch-empty srch-pick">${pick(saidLink, "shield", "Report abuse or harassment", hits.length > 0)}${pick("scam.html", "alert", "Report a scam")}${pick("benefits.html", "landmark", "Find government schemes")}</p>`;
  // An emergency or a breach always has its own button, whatever comes first in the results. One word needs to be a clear one ("fire", "acid").
  const many = clean(q).includes(" "), means = ready() ? intentsOf(q) : [], says = (id, p) => means.some((m) => m.id === id && m.p >= p), has = (href) => hits.some((e) => e.href === href);
  const urgent = [says("danger", many ? 0.06 : 0.55) && !has("sos/sos.html") && pick("sos/sos.html", "siren", "Intelligent SOS"), many && says("breach", 0.12) && !has("compliance.html#clock") && pick("compliance.html#clock", "clock", "Data breach")].filter(Boolean).join("");
  if (!hits.length) { out.innerHTML = `<p class="srch-empty">${esc(tr("Nothing found. Try another word, or pick one below."))}</p><p class="srch-empty srch-pick">${pick("sos/sos.html", "siren", "Intelligent SOS")}</p>${toReport}` + askRow(true); live.textContent = tr("Nothing found. Try another word, or pick one below."); return; }
  out.innerHTML = (hits.ask ? `<p class="srch-empty srch-danger">${esc(tr("Are you in danger now?"))}</p>` : "") + (urgent && `<p class="srch-empty srch-pick">${urgent}</p>`) + toReport + [...GROUPS].sort(([a], [b]) => (b === hits.lead) - (a === hits.lead)).map(([g]) => group(g, hits.filter((e) => e.g === g).slice(0, g === "do" ? 6 : 5))).join("") + askRow(false);
  live.textContent = `${hits.length} ${tr("results")}`;
}

let saidLink = "report.html", scamLink = "scam.html", schemeLink = "benefits.html"; // Report results (marked said) carry the typed words; "File an FIR" and others do not
function group(g, items) {
  if (!items.length) return "";
  const title = GROUPS.find(([id]) => id === g)[1];
  return `<section class="srch-g"><h3 class="srch-h">${esc(tr(title))}</h3><ul role="list">${items.map((e) => `<li><a class="srch-r" href="${esc(e.said ? saidLink : e.href === "scam.html" ? scamLink : e.href === "benefits.html" && e.g === "do" ? schemeLink : e.href)}"${e.ext ? ' target="_blank" rel="noopener noreferrer"' : ""}>
    <span class="srch-ri" aria-hidden="true">${icon(e.ic) || icon("next")}</span>
    <span class="srch-rt"><b>${esc(e.shown)}</b>${e.shownSub ? `<small>${esc(e.shownSub)}</small>` : ""}${e.ext && e.href.startsWith(KB) ? `<span class="vh"> (${esc(tr("Opens the Haq website"))})</span>` : ""}</span>
    <span class="srch-go" aria-hidden="true">${icon(e.ext ? "external" : "next") || icon("next")}</span></a></li>`).join("")}</ul></section>`;
}

function askRow(big) {
  return `<div class="srch-ask-row${big ? " big" : ""}"><p>${esc(tr(big ? "Do you wish to add it to Haq?" : "Can't find what you need?"))}</p><button type="button" class="btn ghost small" data-ask>${icon("bulb")}<span>${esc(tr("Ask for it to be added"))}</span></button></div>`;
}

// "Ask for it to be added": a short sheet. Sending opens a page on the Haq website that
// opens the person's own email app with this filled in; nothing is sent until they send it.
// The words travel after "#" in the link, which browsers never send to a server.
function askView(q) {
  out.innerHTML = `<section class="ask" aria-labelledby="ask-h">
    <h2 id="ask-h" class="srch-ask">${esc(tr("Ask for it to be added"))}</h2>
    <p class="srch-ask-sub">${esc(tr("Tell us what's missing. Your email app opens with this filled in, and nothing is sent until you send it."))}</p>
    <div class="ask-group">
      <label class="ask-field"><span>${esc(tr("Your name"))} <small>${esc(tr("optional"))}</small></span><input id="ask-name" autocomplete="name" maxlength="80" data-nodraft></label>
      <label class="ask-field"><span>${esc(tr("What should be added, and why?"))}</span><textarea id="ask-what" rows="4" maxlength="1500" data-nodraft placeholder="${esc(tr("For example: add Snapchat, because someone is harassing me there."))}">${esc(q)}</textarea></label>
    </div>
    <fieldset class="ask-kind"><legend>${esc(tr("What is it about?"))}</legend>
      ${[["functionality", "Functionality", "Something Haq should do"], ["ux", "UX", "How it works"], ["ui", "UI", "How it looks"]].map(([v, l, h], i) => `<label><input type="radio" name="ask-kind" value="${v}"${i ? "" : " checked"}><b>${esc(tr(l))}</b><small>${esc(tr(h))}</small></label>`).join("")}
    </fieldset>
    <p class="ask-err" id="ask-err" role="alert" hidden>${esc(tr("Please write a few words about what should be added."))}</p>
    <div class="ask-acts"><button type="button" class="btn ghost" data-ask-back>${icon("back")}<span>${esc(tr("Back"))}</span></button><button type="button" class="btn primary" data-ask-send><span>${esc(tr("Continue to email"))}</span>${icon("next")}</button></div>
  </section>`;
  const what = out.querySelector("#ask-what");
  what.focus();
  out.querySelector("[data-ask-back]").addEventListener("click", () => { input.focus(); draw(); });
  out.querySelector("[data-ask-send]").addEventListener("click", () => {
    const text = what.value.trim();
    if (text.length < 5) { out.querySelector("#ask-err").hidden = false; what.focus(); return; }
    const p = new URLSearchParams({ t: out.querySelector('input[name="ask-kind"]:checked').value, w: text, n: out.querySelector("#ask-name").value.trim(), l: currentLang(), p: location.pathname.split("/").pop() || "index.html" });
    const url = `${REQUEST_PAGE}#${p.toString()}`;
    window.open(url, "_blank", "noopener,noreferrer");
    out.innerHTML = `<div class="ask-done">${icon("check")}<h2 class="srch-ask">${esc(tr("Thank you"))}</h2><p class="srch-ask-sub">${esc(tr("Finish in the page that opened: it opens your email app with everything filled in."))}</p><a class="btn primary" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span>${esc(tr("Continue to email"))}</span>${icon("next")}</a> <button type="button" class="btn ghost" data-ask-back>${esc(tr("Back to search"))}</button></div>`;
    out.querySelector("[data-ask-back]").addEventListener("click", () => { input.value = ""; input.focus(); draw(); });
  });
}

function keys(e) {
  if (out.querySelector(".ask")) return;
  const links = [...out.querySelectorAll("a.srch-r")];
  const i = links.indexOf(document.activeElement);
  if (e.key === "ArrowDown") { e.preventDefault(); (links[i + 1] || links[0])?.focus(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); if (i <= 0) input.focus(); else links[i - 1].focus(); }
  else if (e.key === "Enter" && document.activeElement === input) { const go = out.querySelector(".srch-pick a.primary") || links[0]; if (go) { e.preventDefault(); if (go.protocol === "tel:") go.focus(); else go.click(); } }
}

export async function openSearch(prefill = "") {
  sheet();
  if (index && index.lang !== currentLang()) index = null;
  document.documentElement.classList.add("srch-open");
  if (!dlg.open) dlg.showModal();
  input.value = prefill;
  input.focus();
  draw();
  if (!index || index.partial) { await (building ||= buildIndex().finally(() => { building = null; })); if (!dlg.open) return; if (index?.lang !== currentLang()) { index = null; return openSearch(input.value); } draw(); }
}
