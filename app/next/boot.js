// Runs before the page draws: light or dark (light unless the person picked dark), Urdu right to left,
// and the opening animation each time Haq is opened on Home. Nothing is sent anywhere.
(function () {
  var root = document.documentElement;
  try { if (localStorage.getItem("haq.theme") === "dark") root.setAttribute("data-theme", "dark"); } catch (e) { /* stay light */ }
  try { if (localStorage.getItem("haq.lang") === "ur") root.dir = "rtl"; } catch (e) { /* ignore */ }
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var home = !location.hash || location.hash === "#/" || location.hash === "#";
  if (home && !calm) root.classList.add("nx-splash");
})();
