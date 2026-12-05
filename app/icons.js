// Haq's icon set: simple line icons with a soft duotone fill, drawn for Haq.
// icon(name) returns SVG markup. Elements with data-icon="name" are filled
// in automatically by nav.js on every page.

const P = {
  home: '<path class="f" d="M5 10.5 12 5l7 5.5V19a1 1 0 0 1-1 1h-4v-5h-4v5H6a1 1 0 0 1-1-1z"/><path d="M3 10.5 12 3l9 7.5M5 9v10a1 1 0 0 0 1 1h4v-5h4v5h4a1 1 0 0 0 1-1V9"/>',
  shield: '<path class="f" d="M12 3 4.5 6v5.6c0 4.3 3.1 8.1 7.5 9.4 4.4-1.3 7.5-5.1 7.5-9.4V6z"/><path d="M12 3 4.5 6v5.6c0 4.3 3.1 8.1 7.5 9.4 4.4-1.3 7.5-5.1 7.5-9.4V6z"/><path d="M12 8v4.5M12 15.5v.5"/>',
  shieldcheck: '<path class="f" d="M12 3 4.5 6v5.6c0 4.3 3.1 8.1 7.5 9.4 4.4-1.3 7.5-5.1 7.5-9.4V6z"/><path d="M12 3 4.5 6v5.6c0 4.3 3.1 8.1 7.5 9.4 4.4-1.3 7.5-5.1 7.5-9.4V6z"/><path d="m8.8 12 2.2 2.2 4.4-4.4"/>',
  landmark: '<path class="f" d="M4 9.5 12 4.5l8 5z"/><path d="M3 9.5 12 4l9 5.5M5 10v7m4.67-7v7m4.66-7v7M19 10v7M3 20h18M4 17.5h16"/>',
  doc: '<path class="f" d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 14l2 2 4-4"/>',
  chat: '<path class="f" d="M20 12a7.5 7.5 0 0 1-11 6.6L4.5 19.5l1-4A7.5 7.5 0 1 1 20 12z"/><path d="M20 12a7.5 7.5 0 0 1-11 6.6L4.5 19.5l1-4A7.5 7.5 0 1 1 20 12z"/><path d="M9 12h.01M12.5 12h.01M16 12h.01"/>',
  lock: '<rect class="f" x="5" y="10.5" width="14" height="10" rx="2.5"/><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14.5v2"/>',
  badge: '<circle class="f" cx="12" cy="10" r="6"/><circle cx="12" cy="10" r="6"/><path d="m9.5 10 1.8 1.8 3.2-3.3M8.5 15.2 7.5 21l4.5-2.2 4.5 2.2-1-5.8"/>',
  globe: '<circle class="f" cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.3 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.3-3.5-8.5S9.6 5.9 12 3.5z"/>',
  person: '<circle class="f" cx="12" cy="7" r="3.2"/><circle cx="12" cy="7" r="3.2"/><path d="M6 20.5v-2.2A4.3 4.3 0 0 1 10.3 14h3.4a4.3 4.3 0 0 1 4.3 4.3v2.2"/>',
  pin: '<path class="f" d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  phone: '<rect class="f" x="6.5" y="2.5" width="11" height="19" rx="2.5"/><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  hand: '<path class="f" d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11V5a1.5 1.5 0 0 1 3 0v6V6.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7 6 6 0 0 1-5-2.7l-2.2-3.4a1.5 1.5 0 0 1 2.5-1.6L8 15"/><path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11V5a1.5 1.5 0 0 1 3 0v6V6.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7 6 6 0 0 1-5-2.7l-2.2-3.4a1.5 1.5 0 0 1 2.5-1.6L8 15"/>',
  bolt: '<path class="f" d="M13 2.5 5 13.5h6l-1 8 8-11h-6z"/><path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z"/>',
  megaphone: '<path class="f" d="M4 10v4h3l7 4.5v-13L7 10z"/><path d="M4 10v4h3l7 4.5v-13L7 10zM17.5 9a4 4 0 0 1 0 6M7 14l1.2 5h2.3l-1-4.4"/>',
  at: '<circle class="f" cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.2"/><path d="M15.2 12v1.3a2.3 2.3 0 0 0 4.6 0V12a7.8 7.8 0 1 0-3.1 6.2"/>',
  dots: '<circle class="f" cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="8.5"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/>',
  siren: '<path class="f" d="M6 18v-6a6 6 0 0 1 12 0v6z"/><path d="M6 18v-6a6 6 0 0 1 12 0v6zM4 21h16M12 3V1.5M4.2 6.2 3 5M19.8 6.2 21 5M10 14a2 2 0 0 1 2-2"/>',
  ambulance: '<path class="f" d="M2.5 7.5h11v9h-11zM13.5 10.5h4l3 3.2v2.8h-7z"/><path d="M2.5 7.5h11v9h-11zM13.5 10.5h4l3 3.2v2.8h-7zM8 9.5v5M5.5 12h5"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  play: '<circle class="f" cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5z"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  sparkle: '<path class="f" d="M12 3.5l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8z"/><path d="M12 3.5l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8zM19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z"/>',
  refresh: '<path d="M20 11.5A8 8 0 0 0 6.3 6.3L4 8.5M4 4v4.5h4.5M4 12.5a8 8 0 0 0 13.7 5.2L20 15.5M20 20v-4.5h-4.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  file: '<path class="f" d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5"/>',
  users: '<circle class="f" cx="9" cy="8" r="3"/><circle cx="9" cy="8" r="3"/><path d="M3.5 20v-1.5A4 4 0 0 1 7.5 14.5h3a4 4 0 0 1 4 4V20M16 5.2a3 3 0 0 1 0 5.6M17.5 14.6a4 4 0 0 1 3 3.9V20"/>',
};

export function icon(name, cls = "") {
  const d = P[name];
  if (!d) return "";
  return `<svg class="i${cls ? ` ${cls}` : ""}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
}

export function hydrateIcons(root = document) {
  root.querySelectorAll("[data-icon]").forEach((el) => {
    if (!el.firstElementChild) el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon));
  });
}
