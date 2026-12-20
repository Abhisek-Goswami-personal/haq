// A calendar reminder file (no push server). One event, then repeats.
const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n?|\n/g, "\\n");
const ymd = (d) => d.toISOString().slice(0, 10).replace(/-/g, "");
const stamp = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
export function makeIcs({ title, description = "", startInDays = 7, repeat = "MONTHLY", now = new Date() }) {
  const start = new Date(now.getTime() + startInDays * 864e5);
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Haq//Know your data//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:haq-${stamp(now)}@haq.invalid`, `DTSTAMP:${stamp(now)}`, `DTSTART;VALUE=DATE:${ymd(start)}`, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(description)}`];
  if (repeat) L.push(`RRULE:FREQ=${repeat}`);
  L.push("END:VEVENT", "END:VCALENDAR");
  return L.join("\r\n") + "\r\n";
}
