// Layer 3, MATHS: how sure, and for how long. Pure functions.
// Evidence for a class decays with time: score(t) = score(t0) * exp(-(t - t0) / TAU).
// The number is a SCORE from 0 to 1, not a probability. It has not been calibrated on real data,
// so the app never shows it as a percent. It only decides "fresh enough to mention" and how old to say the evidence is.
export const TAU = 180;       // seconds, a starting guess
export const FRESH = 0.2;     // below this the guess is dropped (about 290 s with TAU = 180)

export const decay = (score, ageS, tau = TAU) => score * Math.exp(-Math.max(0, ageS) / tau);
export const fresh = (score, ageS) => decay(score, ageS) >= FRESH;

// Weights per agreeing signal, in log-odds style, summed then squashed to 0..1. Starting guesses.
const W = { spike: 1.2, speedDrop: 1.0, freeFall: 1.0, still: 0.8, untouched: 0.6, flipped: 0.4 };
export function evidenceScore(names) {
  const L = names.reduce((s, n) => s + (W[n] || 0), 0) - 3; // 3 = bias: three or more signals are needed to pass 0.5
  return 1 / (1 + Math.exp(-L));
}
