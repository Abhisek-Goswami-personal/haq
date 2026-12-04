// Haq Report engine: turns an incident and a few yes/no answers into
// the laws that may apply and an ordered escalation route.
// Pure functions, no network, no storage. Tested in tests/test_report.mjs.

const allTrue = (conds = [], answers = {}) => conds.every((c) => answers[c] === true);

/**
 * @param {object} o
 * @param {object} o.pack       report pack, e.g. packs/report/india.json
 * @param {object|null} o.platform  platform pack, or null for "other" / "none"
 * @param {string} o.platformChoice "uber", "linkedin", "other" or "none"
 * @param {string} o.incidentId
 * @param {object} o.answers    { questionId: true|false }
 * @param {string} [o.service]  for platforms with several services, e.g. "rides" or "eats"
 */
export function buildReport({ pack, platform = null, platformChoice = "none", incidentId, answers = {}, service = null }) {
  const incident = pack.incidents.find((i) => i.id === incidentId);
  if (!incident) throw new Error(`Unknown incident: ${incidentId}`);

  // A platform can list services (Uber: rides, eats). An unavailable service
  // (Uber Eats in India) drops the platform's own routes and explains why.
  const services = platform && platform.services;
  const svcId = services ? (service && services[service] ? service : Object.keys(services)[0]) : null;
  const svc = svcId ? services[svcId] : null;
  const svcUnavailable = svc && svc.available === false;

  const laws = incident.laws.filter((law) => allTrue(law.when, answers));
  const hasPlatform = platformChoice !== "none";
  const routes = [];

  for (const id of incident.routes) {
    const base = pack.routes[id];
    if (!allTrue(base.when, answers)) continue;
    if ((id === "platform_report" || id === "platform_grievance") && (!hasPlatform || svcUnavailable)) continue;
    if (id === "gac" && !(platform && platform.intermediary)) continue;

    const route = { id, title: base.title, text: base.text, url: base.url || null, phone: base.phone || null, email: null, deadline: base.deadline || null, steps: [] };
    if (id === "platform_report") {
      if (platform) {
        route.title = `Report it on ${platform.short_name || platform.name}`;
        route.steps = platform.report.steps;
        route.url = platform.report.url;
        if (svc && svc.safety_line) route.phone = svc.safety_line;
      } else {
        route.text = "Use the platform's own report or help option first, and save any ticket or reference number.";
      }
    }
    if (id === "platform_grievance") {
      if (platform) {
        route.title = `Escalate to ${platform.short_name || platform.name}'s grievance officer`;
        const g = (svc && svc.grievance) || platform.grievance;
        route.text = g.text;
        route.url = g.url;
        route.email = g.email || null;
        route.emailNote = g.email_note || null;
        if (platform.intermediary) {
          route.deadline = base.deadline_intermediary;
          route.extraUrl = { label: "Official list of grievance officers", url: base.officer_list };
        }
      } else {
        route.text = "If the platform does not act, look for its grievance officer or nodal contact for India, usually linked from its help or legal pages. Social media platforms in India must publish one.";
        route.extraUrl = { label: "Official list of grievance officers (social media)", url: base.officer_list };
      }
    }
    routes.push(route);
  }

  // Emergency always goes first when someone is in danger.
  routes.sort((a, b) => (b.id === "emergency") - (a.id === "emergency"));

  return {
    incident: { id: incident.id, title: incident.title },
    emergency: answers.in_danger === true,
    laws,
    platformRules: platform && !svcUnavailable ? platform.rules : [],
    platformName: platform ? platform.short_name || platform.name : null,
    service: svc ? { id: svcId, label: svc.label, available: svc.available !== false, note: svc.note || null } : null,
    routes,
    legalAid: pack.legal_aid,
    evidence: pack.evidence,
  };
}

// ----- Drafts: plain text the user copies into official forms -----

const line = (label, value) => (value ? `${label}: ${value}\n` : "");

function facts(d) {
  return (
    line("Date and time", [d.date, d.time].filter(Boolean).join(" ")) +
    line("Place or platform", d.place) +
    line("Trip ID, profile link or reference", d.reference) +
    line("Person involved", d.otherPerson) +
    line("Witnesses", d.witnesses)
  );
}

export function drafts(report, d) {
  const what = (d.whatHappened || "[Describe what happened, in your own words]").trim();
  const laws = report.laws.map((l) => `${l.ref}${l.old ? ` (earlier ${l.old})` : ""}: ${l.title}`).join("\n");
  const ticket = d.ticket ? `My earlier report reference is ${d.ticket}.\n\n` : "";
  const name = d.yourName || "[Your name]";
  const evidence = "I have kept the original screenshots and files, with SHA-256 fingerprints, and can share the evidence pack on request.";

  return {
    platform: `Subject: Safety report: ${report.incident.title}\n\n${facts(d)}\nWhat happened:\n${what}\n\n${evidence}\n\nI request that you investigate, take action under your community guidelines, and tell me the outcome.\n\n${name}`,
    grievance: `Subject: Grievance: ${report.incident.title}${d.ticket ? ` (ref. ${d.ticket})` : ""}\n\nDear Grievance Officer,\n\nI am writing to escalate a complaint that has not been resolved.\n\n${ticket}${facts(d)}\nWhat happened:\n${what}\n\n${evidence}\n\nPlease acknowledge this grievance and tell me the action taken, within the time allowed under the rules that apply to your platform.\n\nRegards,\n${name}`,
    police: `To the Station House Officer,\n\nSubject: Complaint regarding ${report.incident.title.toLowerCase()}\n\n${facts(d)}\nWhat happened:\n${what}\n\n${laws ? `The facts above may relate to:\n${laws}\n\n` : ""}${evidence}\n\nI request that you register my complaint and take action as per law, and give me a copy of what is recorded.\n\n${name}\n${d.contact ? `Contact: ${d.contact}` : "[Your phone number and address]"}`,
  };
}
