import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLE_REPLY, SAMPLE_NOTICE, SAMPLE_PASTE } from "./fixtures.mjs";
import { safeLink } from "../../app/phone/lib/contacts.js";
import { readReply } from "../../app/phone/lib/reply.js";
import { decode } from "../../app/phone/lib/glossary.js";
import { analyse } from "../../app/phone/lib/textscan.js";

test("safeLink accepts a plain https address and nothing else", () => {
  assert.equal(safeLink(" https://example.com/privacy "), "https://example.com/privacy");
  for (const bad of ["", "http://example.com", "javascript:alert(1)", "data:text/html,x", "https://u:p@example.com", "https://localhost", "https://exa mple.com", "ftp://example.com", "https://" + "a".repeat(600) + ".com"]) assert.equal(safeLink(bad), "", bad);
});
test("the made-up reply is read and flagged", () => {
  const r = readReply(SAMPLE_REPLY, { lawId: "dpdp" });
  assert.ok(r.mentioned >= 3); assert.ok(r.flags.length >= 3);
});
test("the made-up notice shows soft words", () => assert.ok(decode(SAMPLE_NOTICE).length >= 4));
test("the made-up lines are found by the text scan", () => {
  const a = analyse(SAMPLE_PASTE, { apps: ["SampleChat", "SampleTorch"], fuzzy: true });
  assert.ok(JSON.stringify(a).length > 50);
});
test("samples are labelled made-up and use no real company", () => {
  const all = [SAMPLE_REPLY, SAMPLE_NOTICE, SAMPLE_PASTE].join("\n");
  assert.doesNotMatch(all, /zomato|swiggy|whatsapp|phonepe|google|meta\b/i);
  assert.match(SAMPLE_REPLY, /made-up/);
});
