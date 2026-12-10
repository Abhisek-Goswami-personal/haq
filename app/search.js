// Search across Haq: what happened, apps, laws, schemes, business laws, helplines and guides.
// It runs on this device. What you type is never sent anywhere and never stored.
// The rule packs are loaded (and checked against the manifest) only when search first opens.

import { icon } from "./icons.js";
import { t, addDictionary, currentLang } from "./i18n.js";
import { loadPack } from "./common.js";

const KB = "https://abhisek-goswami.com/haq/";

// Words people use, including Hinglish and Hindi or Bengali script, that point to the same place.
const ACTIONS = [
  { g: "do", ic: "siren", title: "SOS: call 112 and share where you are", sub: "If you are in danger right now", href: "report.html#sos", kw: "sos danger emergency help unsafe follow following stalker police 112 khatra madad bachao bachaao खतरा मदद बचाओ পুলিশ বিপদ সাহায্য peligro urgence notfall gefahr" },
  { g: "do", ic: "shield", title: "Report abuse or harassment", sub: "Laws that may apply, where to complain, FIR ready", href: "report.html", kw: "report harassment abuse complaint shikayat chhed ched chhedchhad eve teasing molest touch threat bully शिकायत छेड़छाड़ উত্যক্ত অভিযোগ hostigamiento acoso harcèlement belästigung" },
  { g: "do", ic: "doc", title: "File an FIR, Zero FIR or e-FIR", sub: "Ready FIR text, and where to file it online", href: "report.html", kw: "fir zero fir efir e-fir digital fir police station thana complaint online एफआईआर थाना এফআইআর থানা denuncia plainte anzeige" },
  { g: "do", ic: "call", title: "Money lost in an online fraud: call 1930", sub: "National cyber crime helpline, then cybercrime.gov.in", href: "tel:1930", kw: "fraud scam upi otp paisa paise money bank card debit credit refund dhokha thagi cyber 1930 धोखा ठगी पैसे প্রতারণা টাকা estafa fraude betrug" },
  { g: "do", ic: "landmark", title: "Bank fraud: the RBI 5-day rule from 1 January 2027", sub: "Guide on the Haq website", href: `${KB}answers/bank-fraud-5-day-rule/`, ext: true, kw: "rbi bank fraud 5 day five days unauthorised transaction zero liability upi card net banking refund बैंक ব্যাংক" },
  { g: "do", ic: "alert", title: "Report a scam", sub: "What to do first, where to report in your country, a report ready to copy", href: "scam.html", kw: "scam fraud phishing otp upi fake call sms whatsapp crypto investment job romance digital arrest cheated ठगी धोखाधड़ी প্রতারণা estafa arnaque betrug" },
  { g: "do", ic: "landmark", title: "Find government schemes", sub: "Pension, insurance, free treatment, farmers, maternity, scholarships", href: "benefits.html", kw: "scheme schemes yojana sarkari government benefit pension insurance bima health treatment kisan farmer scholarship maternity योजना सरकारी পেনশন প্রকল্প programa programme" },
  { g: "do", ic: "clock", title: "I've had a data breach: who to tell and by when", sub: "Reporting clock for DPDP, GDPR and more", href: "compliance.html#clock", kw: "breach data breach leak hacked hack ransomware cert-in 72 hours dpdp gdpr notify report clock डेटा लीक ডেটা brecha violation datenpanne" },
  { g: "do", ic: "doc", title: "Check my privacy notice", sub: "Against India's DPDP Act and the GDPR", href: "compliance.html#step1", kw: "privacy notice policy check dpdp gdpr consent website app business प्राइवेसी গোপনীয়তা privacidad confidentialité datenschutz" },
  { g: "do", ic: "globe", title: "Map my compliance", sub: "Laws and standards by industry and region", href: "compliance.html#map", kw: "compliance map laws standards iso 27001 soc 2 nis2 dora ai act pci hipaa industry region business company startup अनुपालन সম্মতি cumplimiento conformité" },
  { g: "do", ic: "chat", title: "Community", sub: "Ask, suggest or report a problem", href: "community.html", kw: "community forum feedback question idea bug suggest समुदाय কমিউনিটি comunidad communauté" },
  { g: "do", ic: "lock", title: "How Haq keeps your data private", sub: "Privacy notice", href: "privacy.html", kw: "privacy data safe tracking cookies stored private notice" },
];

const HELPLINES = [
  ["112", "Emergency: police, fire, ambulance", "emergency police ambulance fire 112 khatra"],
  ["181", "Women helpline", "women woman mahila domestic violence 181 महिला মহিলা"],
  ["1098", "Child helpline", "child children kid bachcha 1098 बच्चा শিশু"],
  ["1930", "Cyber fraud helpline", "cyber fraud scam upi money 1930"],
  ["15100", "Free legal aid (NALSA)", "lawyer vakil legal aid free advice nalsa 15100 वकील উকিল abogado avocat anwalt"],
].map(([n, title, kw]) => ({ g: "help", ic: "call", title, sub: n, href: `tel:${n}`, kw }));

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
  ["laws", "Laws that may apply"],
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
    "Nothing found. Try another word, or open Report.": "कुछ नहीं मिला। कोई दूसरा शब्द आज़माएँ, या रिपोर्ट खोलें।",
    "results": "नतीजे", "Opens the Haq website": "Haq की वेबसाइट खुलती है",
    "Do this now": "अभी यह करें", "Helplines": "हेल्पलाइन", "Sample cases": "नमूना मामले", "Apps and websites": "ऐप और वेबसाइट",
    "Laws that may apply": "लागू हो सकने वाले क़ानून", "Government schemes": "सरकारी योजनाएँ", "For businesses": "व्यवसायों के लिए", "Guides": "गाइड",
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
    "Cyber fraud helpline": "साइबर धोखाधड़ी हेल्पलाइन", "Free legal aid (NALSA)": "मुफ़्त क़ानूनी सहायता (NALSA)",
    "Haq knowledge base": "Haq नॉलेज बेस", "Guide: Report": "गाइड: रिपोर्ट", "Guide: report on an app or online": "गाइड: ऐप पर या ऑनलाइन रिपोर्ट",
    "Guide: SOS": "गाइड: SOS", "Guide: government schemes": "गाइड: सरकारी योजनाएँ", "Guide: data breach reporting clock": "गाइड: डेटा लीक रिपोर्टिंग घड़ी",
    "Open in Report": "रिपोर्ट में खोलें", "Open in Schemes": "योजनाओं में खोलें", "Open the compliance map": "अनुपालन मैप खोलें", "Report on this app": "इस ऐप पर रिपोर्ट करें",
  },
  bn: {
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
    "Nothing found. Try another word, or open Report.": "কিছু পাওয়া যায়নি। অন্য শব্দ দিয়ে চেষ্টা করুন, বা রিপোর্ট খুলুন।",
    "results": "ফলাফল", "Opens the Haq website": "Haq-এর ওয়েবসাইট খোলে",
    "Do this now": "এখনই এটা করুন", "Helplines": "হেল্পলাইন", "Sample cases": "নমুনা ঘটনা", "Apps and websites": "অ্যাপ ও ওয়েবসাইট",
    "Laws that may apply": "যে আইন প্রযোজ্য হতে পারে", "Government schemes": "সরকারি প্রকল্প", "For businesses": "ব্যবসার জন্য", "Guides": "গাইড",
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
    "Cyber fraud helpline": "সাইবার প্রতারণা হেল্পলাইন", "Free legal aid (NALSA)": "বিনামূল্যে আইনি সহায়তা (NALSA)",
    "Haq knowledge base": "Haq নলেজ বেস", "Guide: Report": "গাইড: রিপোর্ট", "Guide: report on an app or online": "গাইড: অ্যাপে বা অনলাইনে রিপোর্ট",
    "Guide: SOS": "গাইড: SOS", "Guide: government schemes": "গাইড: সরকারি প্রকল্প", "Guide: data breach reporting clock": "গাইড: ডেটা ফাঁসের রিপোর্টিং ঘড়ি",
    "Open in Report": "রিপোর্টে খুলুন", "Open in Schemes": "প্রকল্পে খুলুন", "Open the compliance map": "সম্মতি ম্যাপ খুলুন", "Report on this app": "এই অ্যাপে রিপোর্ট করুন",
  },
  es: {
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
    "Nothing found. Try another word, or open Report.": "No se encontró nada. Prueba otra palabra o abre Denunciar.",
    "results": "resultados", "Opens the Haq website": "Abre el sitio web de Haq",
    "Do this now": "Haz esto ahora", "Helplines": "Líneas de ayuda", "Sample cases": "Casos de ejemplo", "Apps and websites": "Apps y sitios web",
    "Laws that may apply": "Leyes que pueden aplicarse", "Government schemes": "Programas del Gobierno", "For businesses": "Para empresas", "Guides": "Guías",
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
    "Cyber fraud helpline": "Línea contra el fraude cibernético", "Free legal aid (NALSA)": "Asistencia jurídica gratuita (NALSA)",
    "Haq knowledge base": "Base de conocimientos de Haq", "Guide: Report": "Guía: Denunciar", "Guide: report on an app or online": "Guía: denunciar en una app o en línea",
    "Guide: SOS": "Guía: SOS", "Guide: government schemes": "Guía: programas del Gobierno", "Guide: data breach reporting clock": "Guía: reloj de notificación de brechas",
    "Open in Report": "Abrir en Denunciar", "Open in Schemes": "Abrir en Programas", "Open the compliance map": "Abrir el mapa de cumplimiento", "Report on this app": "Denunciar en esta app",
  },
  fr: {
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
    "Nothing found. Try another word, or open Report.": "Aucun résultat. Essayez un autre mot, ou ouvrez Signaler.",
    "results": "résultats", "Opens the Haq website": "Ouvre le site web de Haq",
    "Do this now": "À faire maintenant", "Helplines": "Lignes d'assistance", "Sample cases": "Cas d'exemple", "Apps and websites": "Apps et sites web",
    "Laws that may apply": "Lois qui peuvent s'appliquer", "Government schemes": "Programmes du gouvernement", "For businesses": "Pour les entreprises", "Guides": "Guides",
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
    "Cyber fraud helpline": "Ligne contre la cyberfraude", "Free legal aid (NALSA)": "Aide juridique gratuite (NALSA)",
    "Haq knowledge base": "Base de connaissances Haq", "Guide: Report": "Guide : Signaler", "Guide: report on an app or online": "Guide : signaler sur une app ou en ligne",
    "Guide: SOS": "Guide : SOS", "Guide: government schemes": "Guide : programmes du gouvernement", "Guide: data breach reporting clock": "Guide : délais de notification d'une violation",
    "Open in Report": "Ouvrir dans Signaler", "Open in Schemes": "Ouvrir dans Programmes", "Open the compliance map": "Ouvrir la carte de conformité", "Report on this app": "Signaler sur cette app",
  },
  de: {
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
    "Nothing found. Try another word, or open Report.": "Nichts gefunden. Probier ein anderes Wort oder öffne Melden.",
    "results": "Ergebnisse", "Opens the Haq website": "Öffnet die Haq-Website",
    "Do this now": "Jetzt tun", "Helplines": "Notrufnummern", "Sample cases": "Beispielfälle", "Apps and websites": "Apps und Websites",
    "Laws that may apply": "Gesetze, die gelten können", "Government schemes": "Staatliche Programme", "For businesses": "Für Unternehmen", "Guides": "Anleitungen",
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
    "Cyber fraud helpline": "Hotline bei Online-Betrug", "Free legal aid (NALSA)": "Kostenlose Rechtshilfe (NALSA)",
    "Haq knowledge base": "Haq-Wissensdatenbank", "Guide: Report": "Anleitung: Melden", "Guide: report on an app or online": "Anleitung: in einer App oder online melden",
    "Guide: SOS": "Anleitung: SOS", "Guide: government schemes": "Anleitung: staatliche Programme", "Guide: data breach reporting clock": "Anleitung: Meldefristen bei Datenpannen",
    "Open in Report": "In Melden öffnen", "Open in Schemes": "In Programme öffnen", "Open the compliance map": "Compliance-Karte öffnen", "Report on this app": "In dieser App melden",
  },
};
addDictionary(DICT);
const tr = (en) => t(en, DICT);

// ---------- Index ----------
let index = null;
const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function entry(e) {
  const shown = (e.pre ? `${e.pre}: ` : "") + tr(e.title);
  return { ...e, shown, shownSub: e.sub ? tr(e.sub) : "", hay: fold([e.pre, e.title, shown, e.sub, e.sub && tr(e.sub), e.kw].filter(Boolean).join(" ")), head: fold(`${e.pre || ""} ${e.title} ${shown}`) };
}

// Hindi words for the sample cases, so "उबर ड्राइवर ने गाली दी" finds the Uber case.
const CASE_HI = {
  "zepto-partner": "ज़ेप्टो जेप्टो डिलीवरी थप्पड़ मारा", "urbancompany-pro": "अर्बन कंपनी ब्यूटीशियन परेशान", "uber-driver": "उबर ऊबर ड्राइवर गाली माँ",
  "instagram-teen": "इंस्टाग्राम इंस्टा परेशान बच्चा नाबालिग", "street-assault": "सड़क मारपीट झगड़ा चोट", "trans-workplace": "ट्रांसजेंडर किन्नर दफ़्तर गाली",
  "zomato-delivery": "ज़ोमैटो जोमैटो डिलीवरी धमकी", "linkedin-recruiter": "लिंक्डइन अश्लील मैसेज", "facebook-fake-profile": "फेसबुक नकली प्रोफ़ाइल झूठ बदनामी",
  "morphed-images": "मॉर्फ फोटो तस्वीरें", "school-bullying": "स्कूल बच्चा मारा परेशान", "man-workplace": "दफ़्तर यौन उत्पीड़न सहकर्मी",
  "couple-attacked": "गे जोड़ा हमला पार्क", "family-harassed": "माँ बेटियाँ परेशान छेड़छाड़", "elderly-neighbour": "बुज़ुर्ग पड़ोसी धमकी",
  "uber-eats": "उबर ईट्स", "rapido-touching": "रैपिडो कैप्टन छुआ छेड़छाड़",
};
let building = null;
async function buildIndex() {
  const lang = currentLang();
  const list = [...ACTIONS, ...HELPLINES, ...GUIDES];
  const safe = (p) => loadPack(p).catch(() => null);
  const [report, dir, ben, map, eng] = await Promise.all([
    safe("packs/report/india.json"), safe("packs/directory/india.json"), safe("packs/benefits/india.json"), safe("packs/map/world.json"),
    import("./report-engine.js").catch(() => null),
  ]);
  for (const x of eng?.EXAMPLES || []) list.push({ g: "cases", ic: "sparkle", title: x.label, sub: "Open in Report", href: `report.html#example=${encodeURIComponent(x.id)}`, kw: `${x.platform || ""} ${x.id.replace(/-/g, " ")} ${CASE_HI[x.id] || ""}` });
  for (const x of ben?.examples || []) list.push({ g: "cases", ic: "sparkle", title: x.label, sub: "Open in Schemes", href: `benefits.html#example=${encodeURIComponent(x.id)}`, kw: x.id.replace(/-/g, " ") });
  for (const x of report?.types || []) list.push({ g: "do", ic: "shield", title: x.label, sub: x.hint, href: "report.html", kw: `report ${(x.aliases || []).join(" ")}` });
  for (const a of dir?.apps || []) {
    const href = a.pack ? `report.html#app=${encodeURIComponent(a.pack)}` : `report.html#app=other&name=${encodeURIComponent(a.name)}`;
    list.push({ g: "apps", ic: "phone", title: a.name, sub: "Report on this app", href, kw: [...(a.aliases || []), a.kind, a.category].filter(Boolean).join(" ") });
  }
  for (const l of report?.laws || []) list.push({ g: "laws", ic: "scale", pre: l.ref, title: l.title, sub: "Open in Report", href: "report.html", kw: `${l.old || ""} ${l.when || ""} ${(l.aliases || []).join(" ")}` });
  for (const s of ben?.schemes || []) list.push({ g: "schemes", ic: "landmark", title: s.name, sub: s.benefit, href: "benefits.html", kw: `${s.ministry || ""} ${s.id.replace(/-/g, " ")} yojana scheme योजना ${(s.aliases || []).join(" ")}` });
  for (const i of map?.items || []) list.push({ g: "biz", ic: "globe", title: i.name, sub: "Open the compliance map", href: "compliance.html#map", kw: `${i.kind || ""} ${i.what || ""} ${(i.aliases || []).join(" ")} ${Object.values(map.i18n || {}).map((d) => `${d[i.name] || ""} ${d[i.what] || ""}`).join(" ")}` });
  index = list.map(entry);
  index.lang = lang;
}

// Little words people type ("uber driver abused me") that never decide a match.
const STOP = new Set("i me my mine we us our you your he she it they them the a an and or of to in on at for with by is am are was were be been has have had do did not no this that there what how who where when why please mujhe mera meri mere mein main hai hain tha thi ka ki ke ko se ne aur kya mujhko मुझे मेरा मेरी मेरे में मैं है हैं था थी का की के को से ने और क्या लिए पर तक कौन सी सा वाला वाली थे दी दिया दिए किया करना कर रहा रही रहे हुआ हुई गया गई আমি আমার আমাকে আমায় এর এবং কি ich mich mir mein meine der die das ein eine und ist bin mit von zu im yo mi me el la los las un una y de en es con le les une et je moi mon ma est avec pour".split(" "));

function search(q) {
  const all = fold(q).split(/[\s,.;:!?()/]+/).filter(Boolean);
  const words = all.filter((w) => !STOP.has(w) && (w.length > 1 || /\d/.test(w)));
  if (!words.length) return [];
  // Most words must match; with two or more, one may miss ("shouting" finds verbal abuse even if "driver" isn't there).
  const misses = words.length >= 2 ? Math.max(1, Math.floor(words.length * 0.4)) : 0;
  const scored = [];
  for (const e of index) {
    let s = 0, missed = 0;
    for (const w of words) {
      if (!e.hay.includes(w)) { if (++missed > misses) { s = -1; break; } continue; }
      s += e.head.startsWith(w) ? 6 : e.head.includes(` ${w}`) ? 4 : e.head.includes(w) ? 2 : 1;
    }
    s -= missed * 0.5;
    if (s > 0) scored.push([s + (e.g === "do" ? 2 : e.g === "help" ? 1 : 0), e]);
  }
  return scored.sort((a, b) => b[0] - a[0]).map(([, e]) => e);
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
    const a = e.target.closest("a.srch-r");
    if (a && !a.target) dlg.close();
  });
  dlg.addEventListener("close", () => { input.value = ""; document.documentElement.classList.remove("srch-open"); });
  return dlg;
}

function draw() {
  const q = input.value.trim();
  if (!index) { out.innerHTML = `<p class="srch-empty">…</p>`; return; }
  if (!q) {
    out.innerHTML = `<h2 class="srch-ask">${esc(tr("What do you need help with?"))}</h2><p class="srch-ask-sub">${esc(tr("Type in your own words, or tap one of these."))}</p><div class="srch-chips">${SUGGEST.map(([label, q]) => `<button type="button" class="chip" data-try="${esc(q)}">${esc(tr(label))}</button>`).join("")}</div>` + group("do", index.filter((e) => e.g === "do").slice(0, 6)) + askRow(false);
    live.textContent = "";
    return;
  }
  const hits = search(q);
  if (!hits.length) { out.innerHTML = `<p class="srch-empty">${esc(tr("Nothing found. Try another word, or open Report."))}</p>` + askRow(true); live.textContent = tr("Nothing found. Try another word, or open Report."); return; }
  out.innerHTML = GROUPS.map(([g]) => group(g, hits.filter((e) => e.g === g).slice(0, g === "do" ? 6 : 5))).join("") + askRow(false);
  live.textContent = `${hits.length} ${tr("results")}`;
}

function group(g, items) {
  if (!items.length) return "";
  const title = GROUPS.find(([id]) => id === g)[1];
  return `<section class="srch-g"><h3 class="srch-h">${esc(tr(title))}</h3><ul role="list">${items.map((e) => `<li><a class="srch-r" href="${esc(e.href)}"${e.ext ? ' target="_blank" rel="noopener noreferrer"' : ""}>
    <span class="srch-ri" aria-hidden="true">${icon(e.ic) || icon("next")}</span>
    <span class="srch-rt"><b>${esc(e.shown)}</b>${e.shownSub ? `<small>${esc(e.shownSub)}</small>` : ""}${e.ext ? `<span class="vh"> (${esc(tr("Opens the Haq website"))})</span>` : ""}</span>
    <span class="srch-go" aria-hidden="true">${icon(e.ext ? "external" : "next") || icon("next")}</span></a></li>`).join("")}</ul></section>`;
}

function askRow(big) {
  return `<div class="srch-ask-row${big ? " big" : ""}"><p>${esc(tr(big ? "Do you wish to add it to Haq?" : "Can't find what you need?"))}</p><button type="button" class="btn${big ? " primary" : " ghost"} small" data-ask>${icon("bulb")}<span>${esc(tr("Ask for it to be added"))}</span></button></div>`;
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
  else if (e.key === "Enter" && document.activeElement === input && links[0]) { e.preventDefault(); links[0].click(); }
}

export async function openSearch(prefill = "") {
  sheet();
  if (index && index.lang !== currentLang()) index = null;
  document.documentElement.classList.add("srch-open");
  if (!dlg.open) dlg.showModal();
  input.value = prefill;
  input.focus();
  draw();
  if (!index) { await (building ||= buildIndex().finally(() => { building = null; })); if (!dlg.open) return; if (index?.lang !== currentLang()) { index = null; return openSearch(input.value); } draw(); }
}
