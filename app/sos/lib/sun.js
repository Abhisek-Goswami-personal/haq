// Day or night from the sky itself: where the sun is, worked out from place and time. No camera, no network.
// Science: NOAA low-precision solar position (about 0.5 degree), enough for day, twilight and night.
// A phone camera cannot tell day from night on its own (auto-exposure, indoor lights), so this is the main signal.

const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;

// Sun height above the horizon in degrees. date: a Date (any zone), lat/lon in degrees (east positive).
export function sunElevation(lat, lon, date) {
  const jd = date.getTime() / 86400000 + 2440587.5, n = jd - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360, gm = rad((357.528 + 0.9856003 * n) % 360);
  const lam = rad(L + 1.915 * Math.sin(gm) + 0.02 * Math.sin(2 * gm)), eps = rad(23.439 - 0.0000004 * n);
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam)), ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const gmst = (18.697374558 + 24.06570982441908 * n) % 24, lst = rad(((gmst * 15 + lon) % 360 + 360) % 360);
  const ha = lst - ra, la = rad(lat);
  return deg(Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha)));
}

// day: sun up. twilight: up to 6 degrees below (dusk or dawn, still some sky light). night: lower than that.
export function dayPhase(elev) {
  if (!Number.isFinite(elev)) return null;
  return elev >= 0 ? "day" : elev >= -6 ? "twilight" : "night";
}


// Time of day for the person and the message. The phone clock is exact; the sun (only with a real location) adds
// whether it is up and tells dawn from dusk. No location: the clock alone, never a guess about the sky.
// Clock: morning 05:00-11:59, afternoon 12:00-16:59, evening 17:00-20:59, night 21:00-04:59.
export function timeOfDay(date, elev, rising) {
  if (Number.isFinite(elev) && elev < 0 && elev >= -6) return rising ? "dawn" : "dusk"; // sun just below the horizon
  const h = date.getHours();
  return h >= 5 && h < 12 ? "morning" : h >= 12 && h < 17 ? "afternoon" : h >= 17 && h < 21 ? "evening" : "night";
}
