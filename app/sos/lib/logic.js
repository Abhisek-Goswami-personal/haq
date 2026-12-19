// Layer 2, LOGIC: rules over the facts. "Several signals must agree." Pure functions.
// A guess is allowed only when at least `need` independent signals are true.
// Signals come from the sensors layer; the logic never reads a sensor itself.
export const NEED = 3;

// signals: { spike (impact peak seen), speedDrop (GPS speed fell from vehicle speed to about 0), freeFall (a long free fall),
//            still (no movement for 10 s), untouched (screen not touched), flipped (gravity direction changed) }
export function agree(signals, need = NEED) {
  const names = Object.keys(signals).filter((k) => signals[k]);
  return { pass: names.length >= need, count: names.length, names };
}

// Rules, one per kind of event. Each returns true/false from the signals only.
export const RULES = {
  ACCIDENT: (s) => s.spike && s.speedDrop && s.still && s.untouched,
  FALL: (s) => s.spike && s.freeFall && s.still && s.untouched,
};

// A rule can fire only if enough signals agree. Anything else stays "no guess".
export function decideLabel(signals) {
  const a = agree(signals);
  if (!a.pass) return null;
  for (const [label, rule] of Object.entries(RULES)) if (rule(signals)) return label;
  return null;
}
