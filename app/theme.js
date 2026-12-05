// Applies the chosen light or dark look before the page draws, so it doesn't flash.
// Light is the default; dark is only used when the person picks it.
try {
  if (localStorage.getItem("haq.theme") === "dark") document.documentElement.setAttribute("data-theme", "dark");
} catch { /* private mode: stay light */ }
