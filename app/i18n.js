// Haq languages.
//
// 1. Built in, offline: the app's own labels in English, Hindi and Bengali
//    (elements marked data-i18n). Nothing is sent anywhere.
// 2. Optional machine translation of everything else on the page, through a
//    LibreTranslate server you choose (free and open source; you can run your
//    own). Only the page's text is sent, never your typed details, drafts or
//    files. English stays the reference text.

const STRINGS = {
  hi: {
    "nav.community": "💬 समुदाय",
    "tag.community": "समुदाय",
    "community.title": "आपके साथ, खुले में बना",
    "community.open": "चर्चाएँ खोलें →",
    "home.community.title": "समुदाय से जुड़ें",
    "home.community.go": "चर्चा खोलें →",
    "lang.label": "भाषा",
    "lang.machine": "पूरा पेज अनुवाद करें (मशीन अनुवाद)",
    "lang.settings": "अनुवाद सेटिंग्स",
    "lang.note": "पेज का टेक्स्ट आपके चुने हुए LibreTranslate सर्वर पर भेजा जाता है। आपके भरे हुए विवरण, ड्राफ़्ट और फ़ाइलें नहीं भेजी जातीं। सही अर्थ के लिए अंग्रेज़ी पाठ ही मान्य है।",
    "lang.server": "सर्वर",
    "lang.key": "API कुंजी (यदि ज़रूरी हो)",
    "lang.save": "सहेजें",
    "emergency.text": "अभी खतरे में हैं?",
    "notice.strong": "कानून के अनुसार कानूनी जानकारी, कानूनी सलाह नहीं।",
    "home.lede": "कानून के अनुसार मुफ़्त कानूनी और अनुपालन जानकारी। हक़ आपको उन अधिकारों, मदद और अधिकारियों तक पहुँचाता है जो पहले से मौजूद हैं। सब कुछ आपके डिवाइस पर चलता है।",
    "home.report.title": "दुर्व्यवहार या उत्पीड़न की शिकायत",
    "home.report.go": "शिकायत शुरू करें →",
    "home.benefits.title": "सरकारी योजनाएँ खोजें",
    "home.benefits.text": "पेंशन, बीमा, मुफ़्त इलाज, किसान सहायता, मातृत्व लाभ और छात्रवृत्ति। कुछ सवालों के जवाब दें और देखें कि आप किन केंद्रीय योजनाओं से जुड़ सकते हैं।",
    "home.benefits.go": "योजनाएँ देखें →",
    "home.compliance.title": "प्राइवेसी नोटिस जाँचें",
    "home.compliance.go": "नोटिस जाँचें →",
    "home.aid.title": "मुफ़्त कानूनी मदद",
    "nav.home": "होम",
    "nav.report": "शिकायत",
    "nav.schemes": "योजनाएँ",
    "nav.check": "जाँच",
    "nav.forum": "समुदाय",
    "hero.eyebrow": "मुफ़्त · कोई साइन-अप नहीं · भारत में सबके लिए",
    "hero.title1": "अपने अधिकार जानें।",
    "hero.title2": "अपना डेटा अपने पास रखें।",
    "hero.sub": "हक़ एक मुफ़्त मददगार है। बताइए क्या हुआ या आपको क्या चाहिए, और यह दिखाता है कि क़ानून क्या कहता है और कहाँ जाना है। फ़ैसला आपका: हक़ आपकी ओर से कुछ नहीं भेजता।",
    "trust.device": "आप जो लिखते हैं, वह आपके डिवाइस से बाहर नहीं जाता",
    "trust.sources": "हर नियम एक आधिकारिक स्रोत से जुड़ा है",
    "paths.title": "आपको क्या चाहिए?",
    "paths.when": "इसका इस्तेमाल करें जब",
    "paths.get": "आपको मिलेगा",
    "paths.time5": "लगभग 5 मिनट",
    "paths.time2": "लगभग 2 मिनट",
    "paths.time1": "लगभग 1 मिनट",
    "paths.report.when": "किसी ने आपको या आपके किसी जानने वाले को परेशान किया, धमकाया, चोट पहुँचाई या दुर्व्यवहार किया: आमने-सामने, या Instagram, Uber, Zomato जैसे ऐप पर।",
    "paths.report.get": "कौन से क़ानून लागू हो सकते हैं, पहले और फिर कहाँ जाना है, और भेजने के लिए तैयार शिकायतें।",
    "paths.benefits.when": "आप जानना चाहते हैं कि आपको कौन सी सरकारी योजनाएँ मिल सकती हैं: पेंशन, बीमा, मुफ़्त इलाज, मातृत्व लाभ या छात्रवृत्ति।",
    "paths.benefits.get": "योग्यता के हिसाब से क्रम में योजनाएँ, ज़रूरी दस्तावेज़ और आधिकारिक लिंक।",
    "paths.compliance.when": "आप कोई वेबसाइट, ऐप या व्यवसाय चलाते हैं और जानना चाहते हैं कि आपका प्राइवेसी नोटिस DPDP क़ानून और GDPR के अनुसार है या नहीं।",
    "paths.compliance.get": "हर नियम का नतीजा, मिला हुआ वाक्य, और हर कमी का सुधार।",
    "flow.title": "हक़ कैसे काम करता है, 3 कदमों में",
    "flow.1": "आप जवाब देते हैं",
    "flow.1t": "कुछ आसान सवाल। जो न बताना चाहें, छोड़ दें।",
    "flow.2": "हक़ नियम जाँचता है",
    "flow.2t": "प्रकाशित नियम, हर एक आधिकारिक स्रोत से जुड़ा।",
    "flow.3": "आप तय करते हैं",
    "flow.3t": "आप रास्ता और कारण देखते हैं। भेजना या आवेदन करना आपके हाथ में।",
    "home.community.tag": "सबके लिए",
    "how.title": "देखें Haq कैसे काम करता है",
    "how.lead": "एक उदाहरण चुनें और कदम-दर-कदम देखें। यह आपके ब्राउज़र में Haq के असली नियम चलाता है।",
    "tag.benefits": "लाभ · भारत",
    "tag.report": "शिकायत · भारत",
    "benefits.lede": "कुछ सवालों के जवाब दें और देखें कि आप किन केंद्रीय सरकारी योजनाओं से जुड़ सकते हैं। आपके जवाब इसी डिवाइस पर रहते हैं।",
    "benefits.about": "आपके बारे में",
    "benefits.skip": "जो जवाब न देना चाहें, उसे छोड़ दें। हक़ बताएगा कि क्या जाँचना है।",
    "benefits.go": "योजनाएँ दिखाएँ",
    "benefits.results": "आपके लिए योजनाएँ",
    "benefits.notice": "योजनाओं के नियम बदलते रहते हैं। आवेदन से पहले हमेशा आधिकारिक पेज पर पुष्टि करें, और मुफ़्त योजना में पंजीकरण के लिए किसी एजेंट को पैसे न दें।",
    "report.s1": "क्या हुआ?",
    "report.where": "यह कहाँ हुआ?",
    "report.service": "कौन सी सेवा?",
    "report.s2": "कुछ छोटे सवाल",
    "report.s3": "ड्राफ़्ट के लिए विवरण",
    "report.s4": "अपने सबूत जोड़ें",
    "report.go": "मेरा रास्ता दिखाएँ",
    "report.route": "आपका रास्ता"
  },
  bn: {
    "nav.community": "💬 কমিউনিটি",
    "tag.community": "কমিউনিটি",
    "community.title": "আপনার সঙ্গে, খোলাখুলি তৈরি",
    "community.open": "আলোচনা খুলুন →",
    "home.community.title": "কমিউনিটিতে যোগ দিন",
    "home.community.go": "আলোচনা খুলুন →",
    "lang.label": "ভাষা",
    "lang.machine": "পুরো পাতা অনুবাদ করুন (মেশিন অনুবাদ)",
    "lang.settings": "অনুবাদের সেটিংস",
    "lang.note": "পাতার লেখা আপনার বেছে নেওয়া LibreTranslate সার্ভারে পাঠানো হয়। আপনার লেখা বিবরণ, খসড়া আর ফাইল পাঠানো হয় না। সঠিক অর্থের জন্য ইংরেজি লেখাই গ্রাহ্য।",
    "lang.server": "সার্ভার",
    "lang.key": "API কী (দরকার হলে)",
    "lang.save": "সেভ করুন",
    "emergency.text": "এখনই বিপদে আছেন?",
    "notice.strong": "আইন অনুযায়ী আইনি তথ্য, আইনি পরামর্শ নয়।",
    "home.lede": "আইন অনুযায়ী বিনামূল্যে আইনি ও কমপ্লায়েন্স তথ্য। হক আপনাকে আগে থেকেই থাকা অধিকার, সাহায্য আর কর্তৃপক্ষের কাছে পৌঁছে দেয়। সবকিছু আপনার ডিভাইসেই চলে।",
    "home.report.title": "দুর্ব্যবহার বা হয়রানির অভিযোগ",
    "home.report.go": "অভিযোগ শুরু করুন →",
    "home.benefits.title": "সরকারি প্রকল্প খুঁজুন",
    "home.benefits.text": "পেনশন, বিমা, বিনামূল্যে চিকিৎসা, কৃষক সহায়তা, মাতৃত্বকালীন সুবিধা আর বৃত্তি। কয়েকটি প্রশ্নের উত্তর দিন, দেখুন কোন কেন্দ্রীয় প্রকল্পে যোগ দিতে পারেন।",
    "home.benefits.go": "প্রকল্প দেখুন →",
    "home.compliance.title": "প্রাইভেসি নোটিস যাচাই করুন",
    "home.compliance.go": "নোটিস যাচাই করুন →",
    "home.aid.title": "বিনামূল্যে আইনি সাহায্য",
    "nav.home": "হোম",
    "nav.report": "অভিযোগ",
    "nav.schemes": "প্রকল্প",
    "nav.check": "যাচাই",
    "nav.forum": "কমিউনিটি",
    "hero.eyebrow": "বিনামূল্যে · সাইন-আপ নেই · ভারতের সবার জন্য",
    "hero.title1": "আপনার অধিকার জানুন।",
    "hero.title2": "আপনার ডেটা নিজের কাছে রাখুন।",
    "hero.sub": "হক একটি বিনামূল্যের সহায়ক। কী হয়েছে বা কী দরকার বলুন, আর এটি দেখায় আইন কী বলে এবং কোথায় যেতে হবে। সিদ্ধান্ত আপনার: হক আপনার হয়ে কিছু পাঠায় না।",
    "trust.device": "আপনি যা লেখেন তা আপনার ডিভাইসের বাইরে যায় না",
    "trust.sources": "প্রতিটি নিয়ম একটি সরকারি উৎসের সঙ্গে যুক্ত",
    "paths.title": "আপনার কী দরকার?",
    "paths.when": "এটি ব্যবহার করুন যখন",
    "paths.get": "আপনি পাবেন",
    "paths.time5": "প্রায় ৫ মিনিট",
    "paths.time2": "প্রায় ২ মিনিট",
    "paths.time1": "প্রায় ১ মিনিট",
    "paths.report.when": "কেউ আপনাকে বা আপনার পরিচিত কাউকে হয়রানি করেছে, হুমকি দিয়েছে, আঘাত করেছে বা দুর্ব্যবহার করেছে: সামনাসামনি, বা Instagram, Uber, Zomato-র মতো অ্যাপে।",
    "paths.report.get": "কোন আইন প্রযোজ্য হতে পারে, আগে ও পরে কোথায় যেতে হবে, আর পাঠানোর জন্য তৈরি অভিযোগ।",
    "paths.benefits.when": "আপনি জানতে চান কোন সরকারি প্রকল্প পেতে পারেন: পেনশন, বিমা, বিনামূল্যে চিকিৎসা, মাতৃত্বকালীন সুবিধা বা বৃত্তি।",
    "paths.benefits.get": "যোগ্যতার সম্ভাবনা অনুযায়ী সাজানো প্রকল্প, দরকারি কাগজপত্র আর সরকারি লিংক।",
    "paths.compliance.when": "আপনি ওয়েবসাইট, অ্যাপ বা ব্যবসা চালান এবং জানতে চান আপনার প্রাইভেসি নোটিস DPDP আইন ও GDPR মানে কিনা।",
    "paths.compliance.get": "প্রতিটি নিয়মের ফলাফল, মিলে যাওয়া বাক্য, আর প্রতিটি ঘাটতির সমাধান।",
    "flow.title": "হক কীভাবে কাজ করে, ৩ ধাপে",
    "flow.1": "আপনি উত্তর দেন",
    "flow.1t": "কয়েকটি সহজ প্রশ্ন। যা বলতে চান না, বাদ দিন।",
    "flow.2": "হক নিয়ম যাচাই করে",
    "flow.2t": "প্রকাশিত নিয়ম, প্রতিটি সরকারি উৎসের সঙ্গে যুক্ত।",
    "flow.3": "আপনি সিদ্ধান্ত নেন",
    "flow.3t": "আপনি পথ আর কারণ দেখেন। পাঠানো বা আবেদন আপনিই করেন।",
    "home.community.tag": "সবার জন্য",
    "how.title": "দেখুন Haq কীভাবে কাজ করে",
    "how.lead": "একটি উদাহরণ বেছে নিন এবং ধাপে ধাপে দেখুন। এটি আপনার ব্রাউজারে Haq-এর আসল নিয়ম চালায়।",
    "tag.benefits": "সুবিধা · ভারত",
    "tag.report": "অভিযোগ · ভারত",
    "benefits.lede": "কয়েকটি প্রশ্নের উত্তর দিন, দেখুন কোন কেন্দ্রীয় সরকারি প্রকল্পে যোগ দিতে পারেন। আপনার উত্তর এই ডিভাইসেই থাকে।",
    "benefits.about": "আপনার সম্পর্কে",
    "benefits.skip": "যে প্রশ্নের উত্তর দিতে চান না, বাদ দিন। হক বলে দেবে কী যাচাই করতে হবে।",
    "benefits.go": "প্রকল্প দেখান",
    "benefits.results": "আপনার জন্য প্রকল্প",
    "benefits.notice": "প্রকল্পের নিয়ম বদলায়। আবেদনের আগে সবসময় সরকারি পাতায় মিলিয়ে নিন, আর বিনামূল্যের প্রকল্পে নাম লেখাতে কোনো এজেন্টকে টাকা দেবেন না।",
    "report.s1": "কী হয়েছিল?",
    "report.where": "কোথায় হয়েছিল?",
    "report.service": "কোন পরিষেবা?",
    "report.s2": "কয়েকটি ছোট প্রশ্ন",
    "report.s3": "খসড়ার জন্য বিবরণ",
    "report.s4": "আপনার প্রমাণ যোগ করুন",
    "report.go": "আমার পথ দেখান",
    "report.route": "আপনার পথ"
  }
};

const LANGS = [["en", "English"], ["hi", "हिन्दी"], ["bn", "বাংলা"]];
const DEFAULT_SERVER = "https://libretranslate.com";

// Light, optional per-browser memory; the app works the same without it.
const store = {
  get(k, d) { try { return localStorage.getItem(`haq.${k}`) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`haq.${k}`, v); } catch { /* private mode */ } },
};

const safeServer = () => { const s = store.get("lt.server", DEFAULT_SERVER); return /^https?:\/\/[^\s]+$/i.test(s) ? s : DEFAULT_SERVER; };

const english = new WeakMap(); // original English of each translated node

function applyBuiltIn(lang) {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    if (!english.has(el)) english.set(el, el.textContent);
    const t = lang !== "en" && STRINGS[lang]?.[el.dataset.i18n];
    el.textContent = t || english.get(el);
  });
}

// ----- Machine translation -----
const SKIP = new Set(["SCRIPT", "STYLE", "PRE", "CODE", "TEXTAREA", "INPUT", "SELECT", "OPTION"]);

function textNodes(root) {
  const nodes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      if (!/\p{L}/u.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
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
    <label class="lang sr"><span data-i18n="lang.label">Language</span>
      <select id="lang-select" tabindex="-1">${LANGS.map(([id, name]) => `<option value="${id}"${id === lang ? " selected" : ""}>${name}</option>`).join("")}</select></label>
    <div class="lang-seg notranslate" role="radiogroup" aria-label="Language">${LANGS.map(([id, name]) => `<button type="button" role="radio" data-lang="${id}" aria-checked="${id === lang}" lang="${id}" title="${name}">${{ en: "EN", hi: "हि", bn: "বা" }[id] || name}</button>`).join("")}<span class="lang-glider" aria-hidden="true"></span></div>
    <button type="button" class="btn ghost small" id="mt-go" data-i18n="lang.machine"${lang === "en" ? " hidden" : ""}>Translate the whole page (machine translation)</button>
    <details class="mt-settings"><summary data-i18n="lang.settings">Translation settings</summary><div class="mt-pop">
      <p class="muted" data-i18n="lang.note">The page's text is sent to the LibreTranslate server you choose. Your typed details, drafts and files are not sent. The English text is the reference.</p>
      <label><span data-i18n="lang.server">Server</span><input id="mt-server" type="url"></label>
      <label><span data-i18n="lang.key">API key (if needed)</span><input id="mt-key" type="password" autocomplete="off" value=""></label>
      <button type="button" class="btn ghost small" id="mt-save" data-i18n="lang.save">Save</button>
      <p id="mt-msg" class="muted" aria-live="polite"></p>
    </div></details>`;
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
  select.addEventListener("change", () => {
    store.set("lang", select.value);
    restoreMachine();
    applyBuiltIn(select.value);
    document.getElementById("mt-go").hidden = select.value === "en";
    markSeg();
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

if (typeof document !== "undefined") langBar();
