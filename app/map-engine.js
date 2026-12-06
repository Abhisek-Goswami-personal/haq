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

// Why an entry is listed: the company's own region ("home") or a region where
// its clients or users are ("clients"). Entries from both count as home.
export function whyFor(item, home) {
  return !home || item.regions.includes(home) ? "home" : "clients";
}

// Notes that explain how laws from the clients' regions can reach the company,
// and rules that change what applies (such as India's outsourcing carve-out).
export function notesFor(pack, home, clients = []) {
  const away = clients.filter((c) => c && c !== home);
  const notes = [];
  if (home === "other" || away.includes("other")) notes.push({ text: pack.other_note });
  for (const r of pack.regions) {
    if (r.id !== "other" && away.includes(r.id) && r.client_note) notes.push({ text: r.client_note });
  }
  for (const rule of pack.rules || []) {
    if (rule.home === home && away.some((c) => c !== rule.clients_outside)) notes.push({ text: rule.text, source: rule.source, item: rule.item, rule: rule.id });
  }
  return notes;
}

// A first guess at the company's region from the device's time zone. Only a
// default: people change it with one tap, and nothing leaves the device.
const EU_TZ = /^Europe\/(Amsterdam|Athens|Berlin|Bratislava|Brussels|Bucharest|Budapest|Copenhagen|Dublin|Helsinki|Lisbon|Ljubljana|Luxembourg|Madrid|Malta|Nicosia|Paris|Prague|Riga|Rome|Sofia|Stockholm|Tallinn|Vienna|Vilnius|Warsaw|Zagreb|Busingen|Mariehamn)$|^Atlantic\/(Canary|Madeira|Azores)$|^Asia\/Nicosia$/;
const UK_TZ = /^Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)$/;
const US_TZ = /^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Yakutat|Metlakatla|Adak|Menominee|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)$|^Pacific\/Honolulu$|^US\//;
export function guessHome(tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; } })()) {
  if (!tz || /^Asia\/(Kolkata|Calcutta)$/.test(tz)) return "in";
  return EU_TZ.test(tz) ? "eu" : UK_TZ.test(tz) ? "uk" : US_TZ.test(tz) ? "us" : "other";
}
// Company region plus client regions, as the list mapFor takes.
export function regionsFor(home, clients = []) {
  return [...new Set([home, ...clients].filter(Boolean))];
}

// The checklist and the matched entries as Markdown, for download.
// tr translates English text (the page's language); ticks are the done items.
export function mapMarkdown(pack, { industries = [], regions = [], home = "", clients = [], ticks = [], tr = (x) => x, today = "" } = {}) {
  const label = (list, id) => tr((list.find((x) => x.id === id) || { label: id }).label);
  if (home) regions = regionsFor(home, clients);
  const r = mapFor(pack, industries, regions);
  const away = clients.filter((c) => c !== home);
  const out = [
    `# ${tr("Compliance map and security checklist")}`, "",
    `${tr("Industry")}: ${industries.map((i) => label(pack.industries, i)).join(", ")}  `,
    ...(home
      ? [`${tr("Your company is based in")}: ${label(pack.regions, home)}  `,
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
      out.push(`- **${tr("Official source")}:** ${it.source}`, "");
    }
  };
  section("Laws that may apply", r.laws);
  section("Standards customers often ask for", r.standards);
  out.push(`## ${tr("Security checklist for every business")}`, "");
  pack.checklist.forEach((g, gi) => {
    out.push(`### ${tr(g.title)}`, "");
    g.items.forEach((x, xi) => out.push(`- [${ticks.includes(`${gi}.${xi}`) ? "x" : " "}] ${tr(x)}`));
    out.push("");
  });
  out.push(`${tr("Where to watch for vulnerabilities")}:`, "", ...pack.checklist_sources.map((u) => `- ${u}`), "");
  return out.join("\n");
}
