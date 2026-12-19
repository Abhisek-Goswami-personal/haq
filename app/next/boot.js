// Runs before the page draws: light or dark (light unless the person picked dark), Urdu right to left,
// and the opening animation each time Haq is opened on Home. Nothing is sent anywhere.
(function () {
  var root = document.documentElement;
  try { if (localStorage.getItem("haq.theme") === "dark") root.setAttribute("data-theme", "dark"); } catch (e) { /* stay light */ }
  try { if (localStorage.getItem("haq.lang") === "ur") root.dir = "rtl"; } catch (e) { /* ignore */ }
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var home = !location.hash || location.hash === "#/" || location.hash === "#";
  var seen = false; try { seen = sessionStorage.getItem("haq.splash") === "1"; sessionStorage.setItem("haq.splash", "1"); } catch (e) { /* show it */ }
  if (home && !calm && !seen) root.classList.add("nx-splash"); // once per visit, not on every return to Home
})();
