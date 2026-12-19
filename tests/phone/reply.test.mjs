import test from "node:test";
import assert from "node:assert/strict";
import { readReply, followUp, QUESTIONS, daysBetween } from "../../app/phone/lib/reply.js";

const REPLY = "Hello, we have attached a copy of your data. We use it for the purpose of delivery. We keep it for 24 months. Some of it is shared with service providers. Please send a copy of your ID.";
test("finds what the reply mentions and what it leaves out", () => {
  const r = readReply(REPLY);
  const got = Object.fromEntries(r.items.map((i) => [i.id, i.found]));
  assert.equal(got.copy, true); assert.equal(got.purpose, true); assert.equal(got.keep, true); assert.equal(got.shared, true);
  assert.equal(got.source, false); assert.equal(got.ads, false); assert.equal(got.delete, false);
  assert.deepEqual(r.missing, ["Where it came from", "Sharing for ads, analytics or attribution", "Deleting data you no longer need"]);
  assert.match(r.note, /does not prove/);
});
test("flags a request for ID and a pointer to the general policy", () => {
  assert.ok(readReply(REPLY).flags.some((f) => /ID/.test(f.plain)));
  assert.ok(readReply("Please refer to our privacy policy.").flags.length === 1);
});
test("uses Boyer-Moore for long phrases and tolerates accents and case", () => {
  const r = readReply("A COPY OF YOUR DATA is attached. Retención: 12 months."); assert.equal(r.items.find((i) => i.id === "copy").method, "boyer-moore");
});
test("timing: Brazil 15 days and California 45 days are used; other laws say no limit was read", () => {
  const now = new Date("2026-12-12T00:00:00Z");
  assert.equal(readReply("x", { sentOn: "2026-11-20", lawId: "lgpd", now }).timing.over, true);
  assert.equal(readReply("x", { sentOn: "2026-12-01", lawId: "lgpd", now }).timing.over, false);
  assert.equal(readReply("x", { sentOn: "2026-10-01", lawId: "ccpa", now }).timing.over, true);
  const uk = readReply("x", { sentOn: "2026-10-01", lawId: "uk", now }).timing; assert.equal(uk.over, false); assert.match(uk.plain, /not read a time limit/);
  assert.equal(readReply("x", { now }).timing, null); assert.equal(daysBetween("2026-12-01", "2026-12-12"), 11);
});
test("empty reply and bad date do not break", () => { assert.equal(readReply("").empty, true); assert.equal(readReply("x", { sentOn: "soon" }).timing, null); });
test("follow-up asks only about missing points and never accuses", () => {
  const r = readReply(REPLY), t = followUp({ company: "Acme", missing: r.missing, flags: r.flags, lawLabel: "Brazil: LGPD", name: "A Person" });
  assert.match(t, /Where it came from/); assert.doesNotMatch(t, /Why each kind/); assert.match(t, /not a complaint/); assert.match(t, /account details you already hold/);
  assert.doesNotMatch(t, /\b(illegal|scam|fraud|violat|lied|lying)\b/i);
  assert.equal(QUESTIONS.length, 7);
});
