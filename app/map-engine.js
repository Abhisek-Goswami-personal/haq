// Haq compliance map: which laws and standards may apply to a business, by
// industry and region, plus a security checklist for everyone.
// Pure functions, no network, no storage. Tested in tests/test_map.mjs.

// Entries for the chosen industries and regions, laws first, then standards.
// An entry matches when one of its regions is chosen and it covers one of the
// chosen industries (or every industry). Proposed rules come after those in force.
export function mapFor(pack, industries = [], regions = []) {
  const order = pack.regions.map((r) => r.id);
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

// The checklist and the matched entries as Markdown, for download.
// tr translates English text (the page's language); ticks are the done items.
export function mapMarkdown(pack, { industries = [], regions = [], ticks = [], tr = (x) => x, today = "" } = {}) {
  const label = (list, id) => tr((list.find((x) => x.id === id) || { label: id }).label);
  const r = mapFor(pack, industries, regions);
  const out = [
    `# ${tr("Compliance map and security checklist")}`, "",
    `${tr("Industry")}: ${industries.map((i) => label(pack.industries, i)).join(", ")}  `,
    `${tr("Regions")}: ${regions.map((x) => label(pack.regions, x)).join(", ")}  `,
    `${tr("Made with Haq")}${today ? `, ${today}` : ""}. https://haq.abhisek-goswami.com/compliance.html#map`, "",
    `> ${tr("Legal information, not legal advice. This is a starting point, not a full list, and Haq does not certify anything. Check each official source, and ask a lawyer or auditor before you rely on it.")}`, "",
  ];
  const section = (title, list) => {
    if (!list.length) return;
    out.push(`## ${tr(title)}`, "");
    for (const it of list) {
      out.push(`### ${tr(it.name)}`, "", tr(it.what), "", `- **${tr("May apply if")}:** ${tr(it.applies)}`);
      if (it.dates) out.push(`- **${tr("Dates")}:** ${tr(it.dates)}`);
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
