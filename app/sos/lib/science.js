// Layer 1, SCIENCE: physical facts only. No decisions here. Pure functions.
// Every figure is textbook physics; the phone thresholds built on them live in classify.js and are starting guesses until tested on real phones.
export const G = 9.81;                 // m/s^2
export const SOUND = 343;              // m/s in air at about 20 C
export const kmhToMs = (k) => k / 3.6;
export const ms2ToG = (a) => a / G;

// Free fall: h = 1/2 g t^2 (0.3 s is 0.44 m, 0.45 s is 0.99 m, 0.6 s is 1.77 m).
export const dropHeight = (freeFallS) => 0.5 * G * freeFallS * freeFallS;

// Braking cannot beat tyre grip (about 1 g). Average g when stopping from a speed over a time.
export const stopG = (kmh, seconds) => ms2ToG(kmhToMs(kmh) / seconds);
export const HARD_BRAKE_G = 1;

// How long a spike of a given size lasts if it removes a speed (constant deceleration).
export const spikeSeconds = (kmh, g) => kmhToMs(kmh) / (g * G);

// A sound's arrival-time difference between two microphones b metres apart is at most b / c.
export const maxMicDelayS = (b) => b / SOUND;

// Distance and bearing between two coordinates (haversine, initial bearing). Earth radius 6371 km.
const R = 6371000, rad = Math.PI / 180;
export function distanceM(a, b) {
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export function bearingDeg(a, b) {
  const p1 = a.lat * rad, p2 = b.lat * rad, dl = (b.lon - a.lon) * rad;
  const y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return ((Math.atan2(y, x) / rad) + 360) % 360;
}

// Walking has a rhythm: about 1 to 3.5 steps a second, even when the phone is in a hand or a bag and the push is gentle.
// Counts up-crossings of the 4 s mean by |a| (in g) with a small dead band, so sensor noise is not counted.
export const GAIT = { minHz: 1, maxHz: 3.5, bandG: 0.02, seconds: 4, minSteps: 4 };
export function walking(acc, hz) {
  const n = Math.min(acc.length, Math.round(hz * GAIT.seconds));
  if (n < hz * 2) return false;
  const m = acc.slice(-n).map((v) => Math.hypot(...v)), mean = m.reduce((s, x) => s + x, 0) / n;
  let steps = 0, low = true;
  for (const x of m) {
    if (low && x > mean + GAIT.bandG) { steps++; low = false; }
    else if (!low && x < mean - GAIT.bandG) low = true;
  }
  const rate = steps / (n / hz);
  return steps >= GAIT.minSteps && rate >= GAIT.minHz && rate <= GAIT.maxHz;
}
