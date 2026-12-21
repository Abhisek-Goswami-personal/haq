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
