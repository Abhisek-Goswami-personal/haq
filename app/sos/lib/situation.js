// situation: ties the phone's guess to what the person sees and what is sent. Pure functions, no I/O.
// A detected event (classify) never sends by itself: it opens a 20 second "Are you OK?" prompt.
// "I'm OK" clears it. If nobody answers, the message is made ready with the guess and how old
// the evidence is, and the person (or whoever holds the phone) taps Send. The guess is always
// worded "Phone guesses", and an old guess is dropped.

import { fresh } from "./maths.js";
export const SIT = { alertS: 20, guessMaxAgeS: 300 };

// The guess to put in a message, with its age in seconds, or null if there is none or it is stale.
export function currentGuess(guess, guessAt, now, score = 1) {
  if (!guess || guessAt == null) return null;
  const age = Math.max(0, Math.round(now - guessAt));
  return fresh(score, age) ? { label: guess, ageS: age } : null; // maths layer: old evidence fades
}

// A new label opens the prompt once. The same label seen again while it is open or answered does nothing.
export function openAlert(alert, label, now) {
  if (!label) return alert;
  if (alert && alert.label === label && now - alert.start < SIT.guessMaxAgeS) return alert;
  return { label, start: now, state: "asking" };
}

export function stepAlert(alert, now) {
  if (!alert || alert.state !== "asking") return { alert, due: false };
  if (now - alert.start >= SIT.alertS) return { alert: { ...alert, state: "ready" }, due: true };
  return { alert, due: false };
}

// Nobody moves and nobody touches the phone while SOS is on: ask, whatever happened before. Devices for people who
// work alone ask after 30 to 120 seconds. Here: 60 s, or 3 minutes during a trip (a traffic light is not a faint) and
// on a phone that gives no motion readings. After "I'm OK" it waits 3 minutes, unless the person moved again since.
// All times in seconds. life: last movement or touch. movedAt: last movement. okAt: last "I'm OK". askedAt: last time it asked.
export const STILL = { s: 60, slowS: 180 };
export function stillAsks({ now, life, movedAt = null, okAt = null, askedAt = null, slow = false }) {
  if (life == null || (askedAt != null && life <= askedAt)) return false; // asked already, and nothing has happened since
  const rested = okAt != null && !(movedAt != null && movedAt > okAt + 5);
  return now - life >= (slow || rested ? STILL.slowS : STILL.s);
}

export const secondsLeft = (alert, now) => (alert && alert.state === "asking" ? Math.max(0, Math.ceil(SIT.alertS - (now - alert.start))) : 0);

// "I'm OK": the prompt is closed and the guess is cleared. The same label will not ask again for 5 minutes.
export const answerOk = (alert) => (alert ? { ...alert, state: "ok" } : alert);

// Altitude from GPS is above the WGS84 ellipsoid, not sea level (about -23 m at 13 m real height in Agartala),
// so only the change from the first good reading this session is used. Shown only when both readings are
// accurate to 10 m or better; worded "since start, not confirmed". Returns whole metres up (+) or down (-), or null under 2 m (GPS noise).
export const FLOOR = { minM: 2, maxAcc: 20 }; // indoors a phone often says "height within 12 to 18 m": still usable once smoothed, but the change must then be bigger
export function floorChange(base, alt, altAcc) {
  if (!base || !Number.isFinite(alt) || !Number.isFinite(altAcc) || altAcc > FLOOR.maxAcc) return null;
  const m = Math.round(alt - base.alt);
  return Math.abs(m) >= Math.max(FLOOR.minM, altAcc / 3) ? m : null;
}
