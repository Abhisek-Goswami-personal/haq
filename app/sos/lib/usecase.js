// What the person says is happening: one optional tap. The phone never decides this for them.
// Each case says how SOS should behave. Quiet means: no siren, no beeps, nothing a nearby person would hear.

export const USES = {
  accident: { quiet: false, record: false, tag: "accident" },
  fire:     { quiet: false, record: false, tag: "fire" },
  followed: { quiet: true,  record: true,  tag: "followed" },
  hurt:     { quiet: true,  record: true,  tag: "hurt" },
  self:     { quiet: true,  record: false, tag: "may hurt self" },
  other:    { quiet: false, record: false, tag: null },
};
export const USE_KEYS = Object.keys(USES);
export const isQuiet = (u) => !!USES[u]?.quiet;
export const suggestRecord = (u) => !!USES[u]?.record;
// Words in the SMS: only the person's own tap, plain and short, GSM-safe.
export const useTag = (u) => (USES[u]?.tag ? `Typed: ${USES[u].tag}.` : null);
