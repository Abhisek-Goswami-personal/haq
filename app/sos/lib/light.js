// Camera light level. Pure functions. The camera adjusts itself (auto-exposure), so a level is only a hint.
// It is used to cross-check the sun maths, never to decide day or night alone.

export const LIGHT = { dark: 25, dim: 70 }; // mean brightness, 0 to 255

// rgb: { r, g, b } means over a small picture, 0 to 255 each. Weights are the usual eye weights.
export const brightness = ({ r, g, b }) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
export const lightLevel = (y) => (!Number.isFinite(y) ? null : y < LIGHT.dark ? "dark" : y < LIGHT.dim ? "dim" : "bright");

// phase from sun.js. Returns a plain-words clue or null when the two agree and nothing needs saying.
export function lightClue(phase, level) {
  if (!phase || !level) return null;
  if (phase === "night" && level === "bright") return "lit";      // artificial light at night
  if (phase === "day" && level === "dark") return "covered";      // camera covered, pocket, bag or a dark room
  return null;
}

// Shadow: the picture gets much darker for a moment, then comes back (someone or something passing the camera).
// Darker for longer than backS is "covered" (pocket, hand, bag), not a shadow. A hint only, never a guess on its own.
// Low light: people are still there, the picture is just too dark for the counter. Lift it before looking.
// Gain brings the average up to about 110 of 255, at most 8 times (more only lifts noise).
export const gainFor = (y) => (Number.isFinite(y) && y < LIGHT.dim ? Math.min(8, 110 / Math.max(y, 4)) : 1);
export function lift(data, gain) { for (let i = 0; i < data.length; i += 4) { data[i] *= gain; data[i + 1] *= gain; data[i + 2] *= gain; } return data; } // a clamped array stops at 255 by itself
export const SHADOW = { drop: 0.35, minY: 8, backS: 4, learn: 0.05 }; // looked at 10 times a second
// s = { base, since } (start with {}). y = brightness now, t = seconds. Returns { s, passed }.
export function shadowStep(s, y, t) {
  if (!Number.isFinite(y)) return { s, passed: false };
  if (!Number.isFinite(s.base)) return { s: { base: y, since: null }, passed: false };
  const dark = s.base >= SHADOW.minY && y < s.base * (1 - SHADOW.drop);
  if (dark) return { s: { base: s.base, since: s.since ?? t }, passed: false };
  if (s.since != null) {
    const passed = t - s.since <= SHADOW.backS && y >= s.base * (1 - SHADOW.drop / 2);
    return { s: { base: passed ? s.base : y, since: null }, passed }; // covered too long: learn the new light
  }
  return { s: { base: s.base + SHADOW.learn * (y - s.base), since: null }, passed: false };
}
