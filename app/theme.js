// Runs before the page draws, so nothing flashes.
// 1. Applies light or dark. Light is the default; dark is only used when the person picks it.
// 2. On Home, decides the opening: the full welcome the first time, then a short logo
//    opening each time Haq is opened (once per visit, not on every tab change).
(function () {
  var root = document.documentElement;
  try { if (localStorage.getItem("haq.theme") === "dark") root.setAttribute("data-theme", "dark"); } catch (e) { /* private mode: stay light */ }
  var path = location.pathname;
  if (!/(\/|\/index\.html)$/.test(path)) return;
  var seen = null, opened = null;
  try { seen = localStorage.getItem("haq.welcome"); } catch (e) { /* ignore */ }
  try { opened = sessionStorage.getItem("haq.opened"); } catch (e) { /* ignore */ }
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (seen !== "seen") root.classList.add("welcoming", "welcome-full");
  else if (opened !== "1" && !calm) root.classList.add("welcoming", "welcome-splash");
  else return;
  // Safety net: if the page's script can't run, never leave the app hidden.
  setTimeout(function () { if (!root.hasAttribute("data-welcome-ready")) root.classList.remove("welcoming", "welcome-full", "welcome-splash"); }, 4000);
})();
