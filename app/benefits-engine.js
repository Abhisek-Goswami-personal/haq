// Haq Benefits engine: matches a short profile against the rules in a
// benefits pack. Pure functions, no network, no storage.
// Tested in tests/test_benefits.mjs.
//
// Each scheme lists rules like {field: "age", op: "lte", value: 40, why: "..."}.
// A rule passes, fails, or is unknown (the person skipped that question).
//   likely: every rule passes and nothing needs a separate check
//   check:  nothing fails, but an answer is missing or the scheme needs a check
//   no:     at least one rule fails (we show the first reason)

const OPS = {
  eq: (a, b) => a === b,
  ne: (a, b) => a !== b,
  lt: (a, b) => a < b,
  lte: (a, b) => a <= b,
  gt: (a, b) => a > b,
  gte: (a, b) => a >= b,
  in: (a, b) => b.includes(a),
};

const unknown = (v) => v === undefined || v === null || v === "" || Number.isNaN(v);

export function evaluateRule(rule, profile) {
  const v = profile[rule.field];
  if (unknown(v)) return "unknown";
  const op = OPS[rule.op];
  if (!op) throw new Error(`Unknown operator: ${rule.op}`);
  return op(v, rule.value) ? "pass" : "fail";
}

export function matchSchemes(pack, profile) {
  const out = { likely: [], check: [], no: [] };
  for (const scheme of pack.schemes) {
    const results = scheme.rules.map((r) => ({ rule: r, result: evaluateRule(r, profile) }));
    const failed = results.find((x) => x.result === "fail");
    if (failed) { out.no.push({ scheme, why: failed.rule.why }); continue; }
    const missing = results.filter((x) => x.result === "unknown").map((x) => x.rule.why);
    if (missing.length || scheme.check) {
      out.check.push({ scheme, missing: [...new Set(missing)], note: scheme.check || null });
    } else {
      out.likely.push({ scheme });
    }
  }
  return out;
}
