// Haq rule engine, browser copy of haq/engine.py.
// Both are tested against tests/cases.json, so they always agree.
// Runs entirely in the browser: no text is sent anywhere.

export const COVERED = "covered", PARTLY = "partly", MISSING = "missing", NOT_FOUND = "not-found";
const MIN_WORDS = 6; // shorter lines (headings, labels) are only used as a last resort

export function cleanText(text, isHtml = false) {
  if (isHtml) {
    const doc = new DOMParser().parseFromString(text, "text/html");
    doc.querySelectorAll("script,style").forEach((n) => n.remove());
    // Keep block boundaries as line breaks.
    doc.querySelectorAll("p,li,h1,h2,h3,h4,h5,h6,div,br,tr,section,article").forEach((n) => n.after("\n"));
    return doc.body ? doc.body.textContent : text;
  }
  return text;
}

export function sentences(text) {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((p) => p.replace(/\s+/g, " ").trim().replace(/^[#>*\-\s]+/, ""))
    .filter(Boolean);
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Match at the start of a word; the end is open, so "rectif" matches "rectification".
const pattern = (phrase) => new RegExp("(?<![a-z0-9])" + escapeRe(phrase.toLowerCase()));

function find(sents, phrases) {
  const lowered = sents.map((s) => s.toLowerCase());
  for (const fullOnly of [true, false]) {
    for (const phrase of phrases) {
      const pat = pattern(phrase);
      for (let i = 0; i < sents.length; i++) {
        if (fullOnly && sents[i].split(" ").length < MIN_WORDS) continue;
        if (pat.test(lowered[i])) return [phrase, sents[i]];
      }
    }
  }
  return null;
}

const trim = (s, limit = 240) => (s.length <= limit ? s : s.slice(0, limit - 1).trimEnd() + "…");

const REVIEWER_TYPES = { self: "self-review", community: "community review", lawyer: "lawyer", "legal-aid": "legal aid" };

// Human-readable review line. Only a lawyer or legal-aid review is shown as a review.
export function reviewLabel(pack) {
  const r = pack.review || {};
  if (r.reviewer_type === "lawyer" || r.reviewer_type === "legal-aid") {
    const cred = r.credential ? `, ${r.credential}` : "";
    return `Reviewed by ${r.reviewed_by} (${REVIEWER_TYPES[r.reviewer_type]}${cred}), ${r.date || "date unknown"}`;
  }
  return `Written from official sources; not yet reviewed by a lawyer${r.date ? ` (last checked ${r.date})` : ""}`;
}

export function checkRule(rule, sents) {
  const checks = rule.checks.map((chk) => {
    const hit = find(sents, chk.any);
    return { name: chk.name, found: !!hit, matched: hit ? hit[0] : null, evidence: hit ? trim(hit[1]) : null };
  });
  const found = checks.filter((c) => c.found).length;
  const status = found === checks.length ? COVERED : found ? PARTLY : rule.conditional ? NOT_FOUND : MISSING;
  return {
    id: rule.id, title: rule.title, reference: rule.reference, explain: rule.explain, fix: rule.fix,
    conditional: !!rule.conditional, status, checks,
  };
}

export function checkText(text, pack) {
  const sents = sentences(text);
  const rules = pack.rules.map((r) => checkRule(r, sents));
  const count = (s) => rules.filter((r) => r.status === s).length;
  const keys = ["id", "name", "jurisdiction", "law", "source", "version", "status", "note"];
  return {
    pack: { ...Object.fromEntries(keys.map((k) => [k, pack[k] ?? null])), review: pack.review || {}, review_label: reviewLabel(pack) },
    summary: { total: rules.length, covered: count(COVERED), partly: count(PARTLY), missing: count(MISSING), "not-found": count(NOT_FOUND) },
    rules,
  };
}
