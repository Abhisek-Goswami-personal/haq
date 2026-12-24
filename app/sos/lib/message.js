// Message builder. Pure functions.
// First 160 characters: plain GSM letters and digits only (one SMS part, never "±" or "~",
// which switch the SMS to 70-character parts). Latin digits for coordinates. Then the
// person's language. Anything the phone can't give is left out (no battery on iPhone).

import { t } from "./i18n.js";
import { useTag } from "./usecase.js";

export const GSM_SAFE = /^[A-Za-z0-9 .,:%/\-]*$/;
const DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export const KINDS = ["car", "bike", "auto", "bus", "train", "truck"]; // told by the person in one tap; the phone cannot tell them apart
export const compass = (deg) => DIRS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
export const hhmm = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

// fix = { use (accident|fire|followed|hurt|other), phase (day|twilight|night), tod (dawn|morning|afternoon|evening|dusk|night), clock ("21:42"), lat, lon, acc (m), time ("21:42"), kmh, heading (deg), state, guess ("ACCIDENT"|"FALL"|null), floors (whole floors up/down since start|null), battery (0..1|null) }
// Styles (same facts, different words) so people can compare how a message lands:
//   a = "SOS. Need help." (urgent)    b = facts first, "not confirmed", one plain ask (neutral)    c = calm "please check on me"
export const STYLES = { a: "SOS. Need help.", b: "Haq alert from this phone. Please call now.", c: "Please check on me. SOS pressed." };
export function headline(fix, style = "a") {
  const parts = [STYLES[style] || STYLES.a];
  if (fix?.note) parts.push(`${String(fix.note).replace(/[^A-Za-z0-9 ]/g, "").slice(0, 24)}.`); // a fact, not a guess, so it comes first: "Did not check in on time"
  if (fix && Number.isFinite(fix.lat) && Number.isFinite(fix.lon)) {
    let loc = `${fix.lat.toFixed(5)},${fix.lon.toFixed(5)}`;
    if (Number.isFinite(fix.acc)) loc += ` acc ${Math.round(fix.acc)}m`;
    if (fix.time) loc += ` ${fix.time}`;
    parts.push(loc + ".");
    if (fix.floor) parts.push(`Floor typed: ${String(fix.floor).replace(/[^A-Za-z0-9 ]/g, "").slice(0, 6)}.`);
  } else parts.push("Location not found yet.");
  const tag = useTag(fix?.use); if (tag) parts.push(tag);                     // the person's own tap, in their words
  const when = fix?.tod || fix?.phase, placed = fix && Number.isFinite(fix.lat) && Number.isFinite(fix.lon);
  if (when) parts.push(`${when[0].toUpperCase()}${when.slice(1)}${!placed && fix.clock ? " " + fix.clock : ""}.`); // phone clock, dawn or dusk from the sun: "Afternoon." (with no location, the time too)
  if (fix?.rec) parts.push("Recording kept on phone."); // a fact: the person recorded; kept before guesses when space runs out
  // Phone guesses: at most 2.
  const g = [];
  if (fix?.guess) g.push(Number.isFinite(fix.guessAge) ? `${fix.guess} ${fix.guessAge}s ago` : fix.guess);
  if (fix?.state === "vehicle" && Number.isFinite(fix.kmh)) g.push(`in vehicle${KINDS.includes(fix.kind) ? " " + fix.kind : ""} ${Math.round(fix.kmh)}km/h${Number.isFinite(fix.heading) ? " " + compass(fix.heading) : ""}`);
  else if (fix?.state === "still" || fix?.state === "stopped") g.push("still");
  else if (fix?.state === "moving") g.push("moving");
  if (g.length) parts.push(`Phone guesses: ${g.slice(0, style === "b" ? 1 : 2).join(", ")}.${style === "b" ? " Not confirmed." : ""}`);
  if (fix && Number.isFinite(fix.battery)) parts.push(`Battery ${Math.round(fix.battery * 100)}%.`);
  const clean = (a) => a.join(" ").replace(/[^A-Za-z0-9 .,:%/\-]/g, "");
  while (parts.length > (fix?.note ? 3 : 2) && clean(parts).length > 160) parts.pop(); // whole parts go from the end, never a cut sentence
  const s = clean(parts);
  return s.length > 160 ? s.slice(0, 160).replace(/\s+\S*$/, "") : s;
}

export function buildMessage(fix, lang = "en", style = "a") {
  const head = headline(fix, style);
  const tail = t(lang, "msg.tail");
  const map = fix && Number.isFinite(fix.lat) && Number.isFinite(fix.lon) ? `\nMap: https://maps.google.com/?q=${fix.lat.toFixed(5)},${fix.lon.toFixed(5)}` : ""; // after the first 160 characters; a tap opens the place
  const floors = !fix?.floor && Number.isInteger(fix?.floors) ? `\nHeight: about ${Math.abs(fix.floors)} m ${fix.floors > 0 ? "up" : "down"} since start (guess: ${fix.floors > 0 ? "climbed" : "went down"} ${Math.max(1, Math.round(Math.abs(fix.floors) / 4))} floor${Math.abs(fix.floors) >= 6 ? "s" : ""}), not confirmed` : ""; // a typed floor wins
  const people = fix?.people === "dark" ? "\nPeople nearby: too dark for the camera to count" : Number.isInteger(fix?.people) ? `\nPeople nearby: ${fix.people} (camera, not confirmed)` : ""; // only when the camera ran
  const ran = fix?.ran ? `\nMovement: started running ${fix.ran} (phone guess, not confirmed)` : ""; // only after Followed or Hurt was tapped
  const live = fix?.live ? `\nLive: ${fix.live}` : ""; // the private live-location link, end-to-end encrypted
  return `${head}${ran}${people}${floors}\n${tail}${map}${live}`; // fields below the first 160 characters, so they never push out the place or a FALL
}
