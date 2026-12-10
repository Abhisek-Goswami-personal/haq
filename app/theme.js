// Runs before the page draws, so nothing flashes.
// 1. Applies light or dark. Light is the default; dark is only used when the person picks it.
// 2. On Home, decides the opening: the welcome with "Get started" each time Haq is
//    opened (once per visit, not on every tab change). It opens the app by itself after 15 seconds.
(function () {
  var root = document.documentElement;
  try { if (localStorage.getItem("haq.theme") === "dark") root.setAttribute("data-theme", "dark"); } catch (e) { /* private mode: stay light */ }
  // 3. In Hindi, Bengali, Spanish, French or German, starts loading that language at once
  //    and holds the page back (at most 0.7 s) until it is translated, so English never flashes.
  var lang = null, files = { hi: "i18n-text.js", bn: "i18n-text.js", es: "i18n-es.js", fr: "i18n-fr.js", de: "i18n-de.js" };
  try { lang = localStorage.getItem("haq.lang"); } catch (e) { /* ignore */ }
  if (lang && files[lang]) {
    var l = document.createElement("link");
    l.rel = "modulepreload"; l.href = files[lang];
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
// 4. The red strip shows the emergency number of the country picked on the Scam page
// (kept on this device), on Home and Community. Report is for India only, so it keeps
// 112, 181 and 1098. Numbers come from the Scam pack at build time. Runs here, early,
// so the number doesn't change after the page shows.
(function () {
  var EMERGENCY = {/*__EMERGENCY__*/}, c = "";
  try { c = localStorage.getItem("haq.country") || ""; } catch (e) { /* storage blocked: India */ }
  var num = EMERGENCY[c];
  if (c === "IN" || !/^[0-9]{2,6}$/.test(num || "") || /report\.html/.test(location.pathname)) return;
  document.addEventListener("DOMContentLoaded", function () {
    var strip = document.querySelector(".emergency"), sos = strip && strip.querySelector(".sos-link");
    if (strip) strip.innerHTML = '<strong data-i18n="emergency.text">In danger right now?</strong> <span data-i18n="em.call">Call</span> <a href="tel:' + num + '">' + num + "</a>." + (sos ? " " + sos.outerHTML : "");
  });
})();
