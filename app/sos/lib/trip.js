// Trip watch: a message that gets READY by itself, from GPS and a timer, without the person doing anything.
// A web page cannot send a text by itself, so "ready" means the Send button lights up and the person's phone
// can still ask (the page keeps the screen awake). Everything stays in memory on the phone. Nothing leaves it.
//
// Two triggers, both about a trip the person starts on purpose:
//   "checkin"  : the person said how long the trip takes and did not tap "I'm safe" by that time plus a grace period.
//   "stopped"  : the phone was moving, then stayed stopped for a while, away from where the trip began.
// Pure functions: easy to test, no clock of their own.
//
// This is a known kind of safety feature (a check-in timer). Nothing here claims it is new.

export const TRIP = { graceS: 120, stopS: 300, awayM: 200, minTripM: 50 };

// start({ t, lat, lon, minutes }) -> trip. t is seconds on any steady clock.
export function startTrip({ t, lat, lon, minutes }) {
  const m = Math.max(1, Math.min(24 * 60, Math.round(Number(minutes) || 30)));
  return { t0: t, lat, lon, deadline: t + m * 60, minutes: m, safe: false, movedAt: null, stoppedSince: null, away: false };
}

// One step. now = { t, lat, lon, state ("still"|"moving"|"vehicle"|"stopped"), metresFromStart }.
// Returns { trip, trigger: null | { reason: "checkin"|"stopped", note } }. Does not change the input.
export function stepTrip(trip, now) {
  if (!trip || trip.safe) return { trip, trigger: null };
  const x = { ...trip };
  const away = now.metresFromStart != null && now.metresFromStart >= TRIP.awayM;
  x.away = x.away || away;
  const going = now.state === "moving" || now.state === "vehicle";
  if (going && now.metresFromStart >= TRIP.minTripM) { x.movedAt = now.t; x.stoppedSince = null; }
  else if ((now.state === "stopped" || now.state === "still") && x.movedAt != null && x.stoppedSince == null) x.stoppedSince = now.t;
  if (now.t >= trip.deadline + TRIP.graceS) return { trip: x, trigger: { reason: "checkin", note: "Did not check in on time" } };
  if (x.stoppedSince != null && x.away && now.t - x.stoppedSince >= TRIP.stopS && (now.state === "stopped" || now.state === "still")) return { trip: x, trigger: { reason: "stopped", note: "Stopped away" } };
  return { trip: x, trigger: null };
}

export const imSafe = (trip) => (trip ? { ...trip, safe: true } : trip);
export const minutesLeft = (trip, t) => (trip && !trip.safe ? Math.max(0, Math.ceil((trip.deadline - t) / 60)) : null);
