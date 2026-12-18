// Sound level and alarm-beep finding. Pure functions over samples from the microphone (-1 to 1).
// The level is relative to the microphone's top (dBFS), NOT real loudness (dB SPL): never say "X dB loud".
// Fire: no sensor exists. Only "an alarm-like sound was heard" is said, never "fire detected" (#133 notes).

export const SOUND = { alarmHz: 3000, onRatio: 0.5, floorDb: -50, beepsNeeded: 3, windowS: 4 };

export function levelDb(samples) {
  if (!samples.length) return -Infinity;
  let s = 0; for (const x of samples) s += x * x;
  const rms = Math.sqrt(s / samples.length);
  return rms > 0 ? 20 * Math.log10(rms) : -Infinity;
}

// Goertzel: power at one frequency. Cheap, no FFT needed.
export function tonePower(samples, rate, hz) {
  const w = (2 * Math.PI * hz) / rate, c = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (const x of samples) { const s0 = x + c * s1 - s2; s2 = s1; s1 = s0; }
  return s1 * s1 + s2 * s2 - c * s1 * s2;
}

// Share of the sound's energy that sits at the alarm pitch, 0 to 1 (a pure tone at that pitch gives 1).
export function toneShare(samples, rate, hz = SOUND.alarmHz) {
  if (!samples.length) return 0;
  let e = 0; for (const x of samples) e += x * x;
  return e > 0 ? Math.min(1, (2 * tonePower(samples, rate, hz)) / (samples.length * e)) : 0;
}

// frames: [{ t (s), on (true when this short frame is loud enough and mostly alarm pitch) }], oldest first.
// Smoke alarms beep in groups of three. Count on-bursts in the last few seconds.
export function alarmHeard(frames, now) {
  let beeps = 0, prev = false;
  for (const f of frames) {
    if (now - f.t > SOUND.windowS) continue;
    if (f.on && !prev) beeps++;
    prev = f.on;
  }
  return beeps >= SOUND.beepsNeeded;
}

export const frameOn = (samples, rate) => levelDb(samples) > SOUND.floorDb && toneShare(samples, rate) >= SOUND.onRatio;
