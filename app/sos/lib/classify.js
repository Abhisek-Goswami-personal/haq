// classify(trace): turns offline sensor readings into a "phone guesses" label.
// Pure function, no I/O. Thresholds from portfolio #133 ("One tap, Haq works out the rest").
//
// trace = {
//   hz: 60,                       // motion samples per second
//   acc: [[x, y, z], ...],        // acceleration INCLUDING gravity, in g (resting phone reads 1 g)
//   gps: [{ t, kmh }, ...],       // GPS speed, t in seconds from the first motion sample
//   touches: [t, ...],            // times the screen was touched
// }
// Returns { label: "ACCIDENT" | "FALL" | null, at, why, flipped }.

export const T = {
  freeG: 0.3,      // below this the phone is in free fall (~0 g)
  spikeG: 4,       // hard braking is at most ~1 g (tyre grip); above ~4 g is an impact
  vehicleKmh: 20,  // "from 20 km/h or more ..."
  stopKmh: 5,      // "... to about 0"
  stopWithinS: 2,  // GPS reports once a second, so "within 1 s" is seen within 2 samples
  fallFreeS: 0.45, // h = 1/2 g t^2: 0.45 s ≈ 1 m (person); 0.3 s ≈ 0.45 m (phone from a hand)
  dropFreeS: 0.2,  // shorter free fall then a spike = a dropped phone, not an accident
  walkKmh: 2,      // a pedestrian hit needs the person moving before
  stillS: 10,      // still and untouched for 10 s after
  stillTolG: 0.15,
  flipDeg: 40,     // gravity direction changed: phone or vehicle turned over
};

import { decideLabel } from "./logic.js";

const mag = (v) => Math.hypot(v[0], v[1], v[2]);

function meanVec(acc, a, b) {
  const s = [0, 0, 0];
  const n = Math.max(1, b - a);
  for (let i = Math.max(0, a); i < b; i++) for (let k = 0; k < 3; k++) s[k] += acc[i][k] / n;
  return s;
}

function angleDeg(u, v) {
  const d = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / ((mag(u) * mag(v)) || 1);
  return (Math.acos(Math.max(-1, Math.min(1, d))) * 180) / Math.PI;
}

export function classify({ hz, acc, gps = [], touches = [] }) {
  const m = acc.map(mag);
  const n = m.length;
  const none = { label: null, at: null, why: [], flipped: false };
  for (let i = 0; i < n; i++) {
    if (m[i] < T.spikeG) continue;
    const t = i / hz;

    // Free fall just before the spike (allow 0.1 s of ramp between them).
    let k = i - 1;
    while (k >= 0 && i - k <= hz * 0.1 && m[k] >= T.freeG) k--;
    let ff = 0;
    while (k >= 0 && m[k] < T.freeG) { ff++; k--; }
    const freeS = ff / hz;

    // End of the event: last big deviation from 1 g within 3 s.
    let e = i;
    for (let j = i; j < Math.min(n, i + 3 * hz); j++) if (Math.abs(m[j] - 1) > 0.5) e = j;
    const from = e + hz;                 // settle 1 s
    const to = from + T.stillS * hz;
    if (to > n) return none;             // not enough data yet: no guess

    const before = gps.filter((g) => g.t >= t - 3 && g.t < t);
    const after = gps.filter((g) => g.t > t && g.t <= t + T.stopWithinS);
    const during = gps.filter((g) => g.t >= from / hz && g.t <= to / hz);
    const vBefore = before.length ? Math.max(...before.map((g) => g.kmh)) : 0;
    const stopped = after.some((g) => g.kmh <= T.stopKmh);
    let still = during.every((g) => g.kmh < T.stopKmh) && !touches.some((x) => x >= t && x <= to / hz);
    for (let j = from; still && j < to; j++) if (Math.abs(m[j] - 1) > T.stillTolG) still = false;
    const flipped = angleDeg(meanVec(acc, i - 2 * hz, i - hz / 2), meanVec(acc, from, to)) > T.flipDeg;

    let peak = 0;
    for (let j = i; j <= e; j++) peak = Math.max(peak, m[j]);
    const why = [`peak ${peak.toFixed(1)} g`, `free fall ${freeS.toFixed(2)} s`, `speed before ${Math.round(vBefore)} km/h`, still ? "still and untouched 10 s" : "moved or touched after"];
    const label = decideLabel({ spike: true, speedDrop: vBefore >= T.vehicleKmh && stopped, freeFall: freeS >= T.fallFreeS, still, untouched: true, flipped });
    if (label) return { label, at: t, why, flipped };
    if (still && freeS < T.dropFreeS && vBefore >= T.walkKmh && vBefore < T.vehicleKmh) return { label: "ACCIDENT", at: t, why, flipped };
    i = e; // skip the rest of this event
  }
  return none;
}
