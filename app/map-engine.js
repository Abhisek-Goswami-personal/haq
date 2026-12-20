// Haq compliance map: which laws and standards may apply to a business, by
// industry and region, plus a security checklist for everyone.
// Pure functions, no network, no storage. Tested in tests/test_map.mjs.

// Entries for the chosen industries and regions, laws first, then standards.
// An entry matches when one of its regions is chosen and it covers one of the
// chosen industries (or every industry). Proposed rules come after those in force.
export function mapFor(pack, industries = [], regions = []) {
  // The regions as given (the company's own region first, from regionsFor), then pack order.
  const order = [...new Set([...regions, ...pack.regions.map((r) => r.id)])];
  const hit = (it) => it.regions.some((r) => regions.includes(r))
    && (it.industries.includes("all") || it.industries.some((i) => industries.includes(i)));
  const rank = (it) => Math.min(...it.regions.filter((r) => regions.includes(r)).map((r) => order.indexOf(r)));
  const general = (it) => (it.industries.includes("all") ? 1 : 0);
  const sort = (list) => list.sort((a, b) => rank(a) - rank(b)
    || (a.status === "proposed") - (b.status === "proposed")
    || general(b) - general(a));
  const items = industries.length && regions.length ? pack.items.filter(hit) : [];
  return {
    laws: sort(items.filter((i) => i.kind === "law")),
    standards: sort(items.filter((i) => i.kind === "standard")),
  };
}

// One region or several: the company can be registered in more than one place.
const many = (h) => (Array.isArray(h) ? h.filter(Boolean) : h ? [h] : []);

// Why an entry is listed: a region where the company is registered ("home") or
// a region where its clients or users are ("clients"). Entries from both count as home.
export function whyFor(item, home) {
  const homes = many(home);
  return !homes.length || item.regions.some((r) => homes.includes(r)) ? "home" : "clients";
}

// Notes that explain how laws from the clients' regions can reach the company,
// and rules that change what applies (such as India's outsourcing carve-out).
export function notesFor(pack, home, clients = []) {
  const homes = many(home);
  const away = clients.filter((c) => c && !homes.includes(c));
  const notes = [];
  if (homes.includes("other") || away.includes("other")) notes.push({ text: pack.other_note });
  for (const r of pack.regions) {
    if (r.id !== "other" && away.includes(r.id) && r.client_note) notes.push({ text: r.client_note });
  }
  for (const rule of pack.rules || []) {
    if (homes.includes(rule.home) && away.some((c) => c !== rule.clients_outside)) notes.push({ text: rule.text, source: rule.source, item: rule.item, rule: rule.id });
  }
  return notes;
}

// Where the business is registered: India, any of the 27 EU member states,
// the UK or the US (ISO 3166 codes), and the region whose laws follow. "EU"
// stands for the Union as a whole, as in shared links. Haq asks; it never guesses.
export const EU_STATES = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE"];
export const COUNTRIES = ["IN", ...EU_STATES, "GB", "US"];
export function regionOf(code) {
  const c = String(code || "").toUpperCase();
  return c === "IN" ? "in" : c === "GB" ? "uk" : c === "US" ? "us" : c === "EU" || EU_STATES.includes(c) ? "eu" : null;
}
// The regions of the registered countries, once each, in the order chosen.
export function homesFor(countries = []) {
  return [...new Set(countries.map(regionOf).filter(Boolean))];
}
// The notice checks Haq has for those regions. The UK kept the GDPR's rules
// in its UK GDPR, so the EU check is the closest guide until the UK check
// arrives; the UK and US checks are planned.
export function noticePacksFor(homes = []) {
  const packs = [];
  if (homes.includes("eu") || homes.includes("uk")) packs.push("gdpr");
  if (homes.includes("in")) packs.push("dpdp");
  return { packs, planned: homes.filter((h) => h === "uk" || h === "us") };
}

// Company regions plus client regions, as the list mapFor takes.
export function regionsFor(home, clients = []) {
  return [...new Set([...many(home), ...clients].filter(Boolean))];
}

// The checklist and the matched entries as Markdown, for download.
// tr translates English text (the page's language); ticks are the done items.
// The security checklist for the chosen regions: lines tagged with a region (the reporting
// clocks) show only for those regions; every other line shows for everyone. gi and xi keep
// the line's place in the pack, so ticks stay on the right line.
export function checklistFor(pack, regions = []) {
  const only = pack.checklist_regions || {};
  return pack.checklist.map((g, gi) => ({ title: g.title, gi, items: g.items.map((x, xi) => ({ x, xi })).filter(({ x }) => !only[x] || only[x].some((r) => regions.includes(r))) })).filter((g) => g.items.length);
}

export function mapMarkdown(pack, { industries = [], regions = [], home = "", clients = [], registered = "", ticks = [], tr = (x) => x, today = "" } = {}) {
  const label = (list, id) => tr((list.find((x) => x.id === id) || { label: id }).label);
  const homes = many(home);
  if (homes.length) regions = regionsFor(homes, clients);
  home = homes.length ? homes : "";
  const r = mapFor(pack, industries, regions);
  const away = clients.filter((c) => !homes.includes(c));
  const out = [
    `# ${tr("Compliance map and security checklist")}`, "",
    ...(industries.length ? [`${tr("Industry")}: ${industries.map((i) => label(pack.industries, i)).join(", ")}  `] : []),
    ...(home
      ? [...(registered ? [`${tr("Registered in")}: ${registered}  `] : []),
        `${tr("Your company is based in")}: ${homes.map((h) => label(pack.regions, h)).join(", ")}  `,
        `${tr("Your clients or users are in")}: ${away.length ? away.map((x) => label(pack.regions, x)).join(", ") : tr("Only where your company is")}  `]
      : [`${tr("Regions")}: ${regions.map((x) => label(pack.regions, x)).join(", ")}  `]),
    `${tr("Made with Haq")}${today ? `, ${today}` : ""}. https://haq.abhisek-goswami.com/compliance.html#map`, "",
    `> ${tr("Legal information, not legal advice. This is a starting point, not a full list, and Haq does not certify anything. Check each official source, and ask a lawyer or auditor before you rely on it.")}`, "",
  ];
  const notes = home ? notesFor(pack, home, clients) : [];
  if (notes.length) {
    out.push(`## ${tr("Why other countries' laws can apply to you")}`, "");
    for (const n of notes) out.push(`- ${tr(n.text)}${n.source ? ` ${n.source}` : ""}`);
    out.push("");
  }
  const section = (title, list) => {
    if (!list.length) return;
    out.push(`## ${tr(title)}`, "");
    for (const it of list) {
      out.push(`### ${tr(it.name)}`, "", tr(it.what), "", `- **${tr("May apply if")}:** ${tr(it.applies)}`);
      if (home) out.push(`- **${tr(whyFor(it, home) === "home" ? "Where your company is" : "Where your clients are")}**`);
      if (it.dates) out.push(`- **${tr("Dates")}:** ${tr(it.dates)}`);
      if (it.evidence) out.push(`- **${tr("An auditor will ask for")}:** ${tr(it.evidence)}`);
      for (const d of it.deadlines || []) out.push(`- **${tr("Reporting deadline")}:** ${d.now ? tr("Without delay") : d.hours ? `${d.hours} h` : d.days ? `${d.days} d` : tr(d.after)}: ${tr(d.to)}. ${tr(d.do)}${d.from ? ` (${tr("from")} ${d.from})` : ""}`);
      out.push(`- **${tr("Official source")}:** ${it.source}`, "");
    }
  };
  section("Laws that may apply", r.laws);
  section("Standards customers often ask for", r.standards);
  out.push(`## ${tr("Security checklist for every business")}`, "");
  checklistFor(pack, regions).forEach((g) => {
    out.push(`### ${tr(g.title)}`, "");
    g.items.forEach(({ x, xi }) => out.push(`- [${ticks.includes(`${g.gi}.${xi}`) ? "x" : " "}] ${tr(x)}`));
    out.push("");
  });
  out.push(`${tr("Where to watch for vulnerabilities")}:`, "", ...pack.checklist_sources.map((u) => `- ${u}`), "");
  return out.join("\n");
}

// Reporting clock: the deadlines of the listed laws, counted from when the
// business found out ("aware", a Date). Timed steps come first, soonest
// first; steps whose clock starts later follow, in law order. A duty that
// starts in the future ("from") is kept but marked, never counted as due.
export function clockFor(items, aware) {
  const timed = [], later = [];
  // A "found out" time in the future can only be a slip: count nothing from it.
  if (!(aware instanceof Date) || isNaN(aware) || aware - Date.now() > 60e3) return { timed, later, future: aware instanceof Date && !isNaN(aware) };
  for (const it of items) {
    (it.deadlines || []).forEach((d, i) => {
      const row = { law: it.name, id: it.id, source: d.source || it.source, to: d.to, do: d.do, order: i, onlyIf: it.onlyIf,
        notYet: d.from && aware < new Date(`${d.from}T00:00:00`) ? d.from : null };
      if (d.now) timed.push({ ...row, due: aware, now: true });
      else if (d.hours || d.days) timed.push({ ...row, due: new Date(aware.getTime() + (d.hours || d.days * 24) * 3600e3), span: d.hours ? `${d.hours} h` : `${d.days} d` });
      else later.push({ ...row, after: d.after });
    });
  }
  timed.sort((a, b) => (a.notYet ? 1 : 0) - (b.notYet ? 1 : 0) || a.due - b.due || (a.now ? -1 : 0));
  return { timed, later };
}

// Calendar file (.ics) with one event per timed deadline, so the clock can
// live in the person's own calendar. Built on the device, nothing is sent.
export function clockIcs(rows, stamp = new Date()) {
  const z = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const fold = (s) => String(s).replace(/[\\;,]/g, (c) => "\\" + c).replace(/\r\n?|\n/g, "\\n");
  const ev = rows.filter((r) => !r.notYet).map((r, i) => [
    "BEGIN:VEVENT", `UID:haq-${r.id}-${r.order}-${z(r.due)}@haq`, `DTSTAMP:${z(stamp)}`, `DTSTART:${z(r.due)}`, `DTEND:${z(new Date(r.due.getTime() + 15 * 60e3))}`,
    `SUMMARY:${fold(`Deadline: ${r.to}`)}`, `DESCRIPTION:${fold(`${r.do} (${r.law}) Source: ${r.source}. Legal information, not legal advice.`)}`,
    "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", `DESCRIPTION:${fold(`1 hour left: ${r.to}`)}`, "END:VALARM", "END:VEVENT"].join("\r\n"));
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Haq//Reporting clock//EN", "CALSCALE:GREGORIAN", ...ev, "END:VCALENDAR", ""].join("\r\n");
}

// Laws with reporting deadlines for the chosen regions. With industries
// chosen, only those that fit; with none, every one, and sector-only laws
// carry the industries they are for, so the person can tell at a glance.
export function clockItems(pack, industries = [], regions = []) {
  const label = (id) => (pack.industries.find((i) => i.id === id) || { label: id }).label;
  return mapFor(pack, industries.length ? industries : pack.industries.map((i) => i.id), regions).laws
    .filter((it) => it.deadlines)
    .map((it) => (industries.length || it.industries.includes("all") ? it : { ...it, onlyIf: it.industries.map(label) }));
}
