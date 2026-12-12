// Runs before the page draws, so nothing flashes.
// 1. Applies light or dark. Light is the default; dark is only used when the person picks it.
// 2. On Home, decides the opening: the welcome with "Get started" each time Haq is
//    opened (once per visit, not on every tab change). It opens the app by itself after 15 seconds.
(function () {
  var root = document.documentElement;
  try { if (localStorage.getItem("haq.theme") === "dark") root.setAttribute("data-theme", "dark"); } catch (e) { /* private mode: stay light */ }
  // 3. In a built-in language other than English, starts loading it at once
  //    and holds the page back (at most 0.7 s) until it is translated, so English never flashes.
  var lang = null, files = { hi: "i18n-text.js", bn: "i18n-text.js", es: 1, fr: 1, de: 1, mr: 1, ta: 1, te: 1, ml: 1, kn: 1, ur: 1 };
  try { lang = localStorage.getItem("haq.lang"); } catch (e) { /* ignore */ }
  if (lang && files[lang]) {
    var l = document.createElement("link");
    l.rel = "modulepreload"; l.href = files[lang] === 1 ? "i18n-" + lang + ".js" : files[lang];
    if (lang === "ur") root.dir = "rtl"; // Urdu reads right to left from the first paint
    document.head.appendChild(l);
    root.classList.add("lang-pending");
    setTimeout(function () { root.classList.remove("lang-pending"); }, 700);
  }
  var path = location.pathname;
  if (!/(\/|\/index\.html)$/.test(path)) return;
  var seen = null, opened = null;
  try { seen = localStorage.getItem("haq.welcome"); } catch (e) { /* ignore */ }
  try { opened = sessionStorage.getItem("haq.opened"); } catch (e) { /* ignore */ }
  if (seen !== "seen" || opened !== "1") root.classList.add("welcoming", "welcome-full");
  else return;
  // Safety net: if the page's script can't run, never leave the app hidden. It waits
  // 12 s, so on a slow phone the welcome isn't removed before the script arrives.
  setTimeout(function () { if (!root.hasAttribute("data-welcome-ready")) root.classList.remove("welcoming", "welcome-full", "welcome-splash"); }, 12000);
})();
// 4. The red strip: who to call, with whom each number reaches in brackets, in the
// person's language and word order. The country is the one picked on the Scam page
// (kept on this device); Report is for India only. Numbers come from the Scam pack at
// build time. Runs here, early, so the numbers don't change after the page shows.
(function () {
  var CALLS = {/*__EMERGENCY__*/};
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); } // stored text like "toString" is not a country
  var W = {
    en: { police: "police", ambulance: "ambulance", fire: "fire", women: "women's helpline", children: "child helpline", or: "or", say: "Call {}." },
    hi: { police: "पुलिस", ambulance: "एम्बुलेंस", fire: "फ़ायर ब्रिगेड", women: "महिला हेल्पलाइन", children: "चाइल्ड हेल्पलाइन", or: "या", say: "{} पर कॉल करें।" },
    bn: { police: "পুলিশ", ambulance: "অ্যাম্বুলেন্স", fire: "দমকল", women: "মহিলা হেল্পলাইন", children: "শিশু হেল্পলাইন", or: "বা", say: "{} নম্বরে ফোন করুন।" },
    es: { police: "policía", ambulance: "ambulancia", fire: "bomberos", women: "línea de ayuda a la mujer", children: "línea de ayuda infantil", or: "o al", say: "Llama al {}." },
    fr: { police: "police", ambulance: "ambulance", fire: "pompiers", women: "ligne d’aide aux femmes", children: "ligne d’aide à l’enfance", or: "ou le", say: "Appelez le {}." },
    de: { police: "Polizei", ambulance: "Rettungsdienst", fire: "Feuerwehr", women: "Hilfetelefon für Frauen", children: "Kindernotruf", or: "oder", say: "Ruf {} an." },
    mr: { police: "पोलीस", ambulance: "ॲम्ब्युलन्स", fire: "अग्निशमन", women: "महिला हेल्पलाइन", children: "बाल हेल्पलाइन", or: "किंवा", say: "{} वर कॉल करा." },
    ur: { police: "پولیس", ambulance: "ایمبولینس", fire: "فائر بریگیڈ", women: "خواتین ہیلپ لائن", children: "چائلڈ ہیلپ لائن", or: "یا", say: "{} پر کال کریں۔" },
    te: { police: "పోలీసులు", ambulance: "అంబులెన్స్", fire: "అగ్నిమాపక దళం", women: "మహిళా హెల్ప్‌లైన్", children: "పిల్లల హెల్ప్‌లైన్", or: "లేదా", say: "{} కు కాల్ చేయండి." },
    ta: { police: "காவல்துறை", ambulance: "ஆம்புலன்ஸ்", fire: "தீயணைப்பு", women: "பெண்கள் உதவி எண்", children: "குழந்தைகள் உதவி எண்", or: "அல்லது", say: "{}-ஐ அழையுங்கள்." },
    ml: { police: "പോലീസ്", ambulance: "ആംബുലൻസ്", fire: "അഗ്നിശമന സേന", women: "വനിതാ ഹെൽപ്‌ലൈൻ", children: "ചൈൽഡ് ഹെൽപ്‌ലൈൻ", or: "അല്ലെങ്കിൽ", say: "വിളിക്കുക: {}." },
    kn: { police: "ಪೊಲೀಸ್", ambulance: "ಆಂಬ್ಯುಲೆನ್ಸ್", fire: "ಅಗ್ನಿಶಾಮಕ", women: "ಮಹಿಳಾ ಸಹಾಯವಾಣಿ", children: "ಮಕ್ಕಳ ಸಹಾಯವಾಣಿ", or: "ಅಥವಾ", say: "{} ಗೆ ಕರೆ ಮಾಡಿ." }
  };
  // "112 (police, ambulance, fire)" or "110 (police) or 112 (ambulance, fire)", safe HTML.
  function calls(code, lang) {
    var w = own(W, lang) ? W[lang] : W.en, list = own(CALLS, code) ? CALLS[code] : CALLS.IN, parts = [];
    for (var i = 0; i < list.length; i++) {
      var n = String(list[i][0]), who = [];
      if (!/^[0-9]{2,6}$/.test(n)) continue;
      for (var j = 0; j < list[i][1].length; j++) if (w[list[i][1][j]]) who.push(w[list[i][1][j]]);
      parts.push('<a href="tel:' + n + '">' + n + "</a>\u00a0(" + who.join(", ") + ")"); // the number never ends a line alone
    }
    if (!parts.length) return "";
    var last = parts.pop();
    return w.say.replace("{}", parts.length ? parts.join(", ") + " " + w.or + " " + last : last);
  }
  window.haqCalls = calls;
  function lang() { try { return localStorage.getItem("haq.lang") || "en"; } catch (e) { return "en"; } }
  var c = "";
  try { c = localStorage.getItem("haq.country") || ""; } catch (e) { /* storage blocked: India */ }
  if (!own(CALLS, c) || /\/report(\.html)?$/.test(location.pathname)) c = "IN"; // Cloudflare serves /report too
  function draw(l) {
    var strip = document.querySelector(".emergency"), head = strip && strip.querySelector("strong"), sos = strip && strip.querySelector(".sos-link");
    if (head && !strip.hasAttribute("data-own")) strip.innerHTML = head.outerHTML + " " + calls(c, l) + (sos ? " " + sos.outerHTML : ""); // keeps the translated heading and SOS link
  }
  // Drawn as soon as the strip and what follows it exist, so the page doesn't jump when it grows.
  var mo = new MutationObserver(function () { var s = document.querySelector(".emergency"); if (s && s.nextElementSibling) { mo.disconnect(); draw(lang()); } });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", function () { mo.disconnect(); draw(lang()); });
  document.addEventListener("haq:lang", function (e) { draw(e.detail); });
})();
