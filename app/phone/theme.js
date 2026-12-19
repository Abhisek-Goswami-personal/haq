// Runs before the page draws, so nothing flashes. Same rule as Haq: light by default, dark only when the person picks it.
(function () { try { if (localStorage.getItem("haq.theme") === "dark") document.documentElement.setAttribute("data-theme", "dark"); } catch (e) { /* private mode: stay light */ } })();
