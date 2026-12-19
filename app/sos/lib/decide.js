// decide(last, now): should the moving loop offer a new location message? Pure function.
// Rules from portfolio #133. A web page can't send by itself: "send" means the big Send
// button lights up for one tap.
//
// last: what was in the last sent message, or null. { t, lat, lon, state, lowBattery }
// now:  { t (s), lat, lon, acc (m), speed (m/s), state ("still"|"moving"|"vehicle"|"stopped"),
//         motion (true when the motion sensor agrees the phone moved), battery (0..1, or null on iPhone) }
// Returns { send, reason }. Reasons: first, low-battery, state, vehicle-300m, moved, heartbeat.

export const RULES = { minGapS: 60, minMoveM: 10, vehicleMs: 6, vehicleStepM: 300, heartbeatS: 300, lowBattery: 0.15 };

export function metres(a, b) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function decide(last, now) {
  const no = (reason) => ({ send: false, reason });
  if (!last) return { send: true, reason: "first" };
  if (now.t - last.t < RULES.minGapS) return no("too-soon");
  if (now.battery != null && now.battery < RULES.lowBattery && !last.lowBattery) return { send: true, reason: "low-battery" };
  if (now.state !== last.state) return { send: true, reason: "state" };
  const d = metres(last, now);
  if (now.speed > RULES.vehicleMs) {
    if (d >= RULES.vehicleStepM) return { send: true, reason: "vehicle-300m" };
  } else if (d > Math.max(RULES.minMoveM, 2 * (now.acc || 0)) && now.motion) {
    return { send: true, reason: "moved" };
  }
  if (now.t - last.t >= RULES.heartbeatS) return { send: true, reason: "heartbeat" };
  return no("nothing-new");
}

// What to remember after a send, for the next decide().
export const sent = (last, now, reason) => ({ t: now.t, lat: now.lat, lon: now.lon, state: now.state, lowBattery: !!last?.lowBattery || reason === "low-battery" });

// still / moving / vehicle / stopped, from GPS speed and the motion sensor.
export function stateOf(speed, motion, prev) {
  if (speed > RULES.vehicleMs) return "vehicle";
  if (prev === "vehicle") return speed < 1 ? "stopped" : "vehicle"; // slow traffic stays "vehicle"
  if (prev === "stopped" && speed < 1 && !motion) return "stopped";
  return motion || speed > 1 ? "moving" : "still";
}
