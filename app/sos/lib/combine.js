// combine: what all the motion sensors say together. Pure functions, no I/O.
// One movement alone says little: people run for a bus, and lay a phone on a bed. Together with what the person
// tapped, what happened just before, and whether anybody answers, it says a lot more.
//   Followed or Hurt was tapped + the person runs      -> one line in the message. No alarm.
//   ran a moment ago + went down + nobody moves or answers -> "Are you OK?" as for a fall.
//   walking + turned over at the speed of a falling body + a soft knock + nothing moves -> the same.
//   riding + stopped + turned over + a knock + nothing moves -> the same, as an accident.
// More sensors can only add a question or take back a weak one. A hard fall or crash (classify.js) is never cancelled here.
export const C = { runMinKmh: 9, runMaxKmh: 25, runSamples: 4, runWindowS: 15, bounceG: 0.25, ranAgeS: 90, stillS: 20, stillTolG: 0.15, flipDeg: 40,
  turnMin: 30, spinMax: 650, fallS: 0.2, bodyMin: 45, faintMin: 130, faintS: 1.5, faintG: 0.6, stepG: 0.1, stillRot: 6, rideKmh: 18, stopKmh: 5, slideDeg: 55, slideG: 1.2 };

const mag = (v) => Math.hypot(v[0], v[1], v[2]);
const mean = (a, i, j) => [0, 1, 2].map((k) => { let s = 0; for (let q = i; q < j; q++) s += a[q][k]; return s / Math.max(1, j - i); });
const angle = (u, v) => (Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / ((mag(u) * mag(v)) || 1)))) * 180) / Math.PI;
function spread(m) { const a = m.reduce((s, x) => s + x, 0) / m.length; return Math.sqrt(m.reduce((s, x) => s + (x - a) ** 2, 0) / m.length); }

// Running now: the speed of a runner, and the bounce of steps. A rickshaw at the same speed has no steps.
export function running({ hz, acc, gps = [] }) {
  if (acc.length < hz * 3) return false;
  const now = acc.length / hz, fast = gps.filter((g) => g.t > now - C.runWindowS && g.kmh >= C.runMinKmh && g.kmh <= C.runMaxKmh);
  return fast.length >= C.runSamples && spread(acc.slice(-hz * 3).map(mag)) >= C.bounceG;
}

// The phone turned over, and since then nothing has moved and nobody has touched it.
export function wentDown({ hz, acc, touches = [] }) {
  const n = acc.length, from = n - C.stillS * hz;
  if (from < 4 * hz) return false;
  for (let i = from; i < n; i++) if (Math.abs(mag(acc[i]) - 1) > C.stillTolG) return false;
  if (touches.some((t) => t >= from / hz)) return false;
  let b = from; while (b > 3 * hz && spread(acc.slice(b - hz, b).map(mag)) < 0.05) b -= Math.round(hz / 2); // the last second that still moved
  return angle(mean(acc, Math.max(0, b - 4 * hz), Math.max(1, b - 2 * hz)), mean(acc, from, n)) >= C.flipDeg;
}

// How the phone turned while the person went down, from the rotation sensor (degrees per second); null on a phone without one.
//   peak: the fastest turn, turned: how far in all, long: how many seconds, falling: seconds of free fall, bump: the landing, in g.
export function turning({ hz, acc, rot }) {
  if (!rot || rot.length !== acc.length || rot.filter(Boolean).length < rot.length * 0.8) return null;
  const w = rot.map((r) => (r ? mag(r) : 0)), n = w.length;
  let end = n - 1; while (end > 0 && w[end] < C.turnMin) end--;
  let from = end; for (let quiet = 0; from > 0 && quiet < hz * 0.25; from--) quiet = w[from] < C.turnMin ? quiet + 1 : 0;
  const part = w.slice(from, end + 1), net = [0, 1, 2].map((k) => { let a = 0; for (let j = from; j <= end; j++) a += (rot[j]?.[k] || 0) / hz; return a; });
  const near = acc.slice(Math.max(0, from), Math.min(n, end + Math.round(hz * 0.6))).map(mag);
  const rest = mean(acc, n - hz * 3, n); let bump = 0; // the landing: how far the reading jumps from where it comes to rest
  for (let j = end; j < Math.min(n, end + Math.round(hz * 0.6)); j++) bump = Math.max(bump, mag(acc[j].map((x, k) => x - rest[k])));
  let peak = 0; for (let j = 2; j < part.length; j++) peak = Math.max(peak, Math.min(part[j], part[j - 1], part[j - 2])); // three readings in a row, so one jump is not a turn
  return { at: end / hz, peak, turned: mag(net), spun: part.reduce((a, x) => a + x / hz, 0), long: part.filter((x) => x >= C.turnMin).length / hz, falling: near.filter((x) => x < 0.3).length / hz, bump };
}
// A phone that flies or spins was thrown or dropped: a body does not turn like that.
const thrown = (r) => r.falling >= C.fallS || r.peak > C.spinMax || r.spun > 270;
// Steps just before the turn: the bounce of walking.
function walkedBefore({ hz, acc }, at) { const b = Math.round((at - 1.5) * hz), a = b - 4 * hz; return a >= 0 && spread(acc.slice(a, b).map(mag)) >= C.stepG; }
const quiet = ({ hz, rot }) => rot.slice(-C.stillS * hz).every((r) => !r || mag(r) < C.stillRot);

// Ran a moment ago, went down, and nobody moves. With a rotation sensor, a phone that was thrown or laid down slowly does not count.
// ranAt and now in seconds. Quiet use cases (followed, hurt) get the line; the alarm logic stays with situation.js.
export const runLine = (use, ranAt) => (["followed", "hurt"].includes(use) && ranAt != null);
export function collapsed(trace, ranAt, now) {
  if (!wentDown(trace)) return false;
  const r = turning(trace);
  if (ranAt != null && now - ranAt <= C.ranAgeS) return !r || (!thrown(r) && r.peak >= C.bodyMin);
  // Fainted while walking: no hard hit, so every sign must agree. Never on a phone that cannot feel rotation.
  return !!r && !thrown(r) && r.peak >= C.faintMin && r.turned >= C.flipDeg && r.long <= C.faintS && r.bump >= C.faintG && walkedBefore(trace, r.at - r.long) && quiet(trace);
}
// A two-wheeler that slides away: riding speed to a stop, turned over, a knock too soft for a crash, then nothing.
export function slidDown(trace) {
  const r = wentDown(trace) && turning(trace); if (!r || r.falling >= C.fallS || r.turned < C.slideDeg || r.peak < C.faintMin || r.bump < C.slideG) return false;
  const v = (a, b) => trace.gps.filter((g) => g.t >= a && g.t <= b).map((g) => g.kmh), before = v(r.at - r.long - 4, r.at - r.long), after = v(r.at + 1, r.at + 5);
  return before.length > 0 && after.length > 0 && Math.max(...before) >= C.rideKmh && Math.max(...after) <= C.stopKmh && quiet(trace);
}
