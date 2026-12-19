import test from "node:test";
import assert from "node:assert/strict";
import { APP_PAGES, AUTHORITIES, pageFor, authorityFor, FIND_CONTACT } from "../../app/phone/lib/contacts.js";
import { LAW_IDS } from "../../app/phone/lib/lawmap.js";

test("every app page and authority link is https; no e-mail addresses are invented", () => {
  for (const p of APP_PAGES) assert.match(p.url, /^https:\/\//, p.label);
  for (const a of Object.values(AUTHORITIES)) if (a.url) assert.match(a.url, /^https:\/\//, a.name);
  assert.doesNotMatch(JSON.stringify([APP_PAGES, AUTHORITIES]), /@[a-z0-9-]+\./i);
});
test("authority pages are on government or EU sites", () => {
  for (const a of Object.values(AUTHORITIES).filter((x) => x.url)) assert.match(new URL(a.url).hostname, /(gov\.in|europa\.eu|gov\.br|ca\.gov)$/, a.name);
});
test("every mapped law has an authority", () => { for (const id of LAW_IDS) assert.ok(authorityFor(id).name, id); });
test("the UK authority has no page because Haq has not opened it, and says so", () => { assert.equal(AUTHORITIES.uk.url, ""); assert.match(AUTHORITIES.uk.note, /not opened/); });
test("pageFor finds apps by name, ignores case, and returns null for unknown apps", () => {
  assert.match(pageFor("WhatsApp").url, /whatsapp\.com/); assert.match(pageFor("Instagram").url, /privacycenter\.instagram\.com/);
  assert.equal(pageFor("Some Unknown App"), null); assert.equal(pageFor(""), null);
  assert.equal(FIND_CONTACT.length, 3);
});

test("every company in the letter step has a source on its own site, a check date, and an e-mail or none at all", async () => {
  const { COMPANIES } = await import("../../app/phone/lib/proof.js");
  assert.ok(COMPANIES.length >= 8, "more than one company is offered");
  assert.equal(new Set(COMPANIES.map((c) => c.id)).size, COMPANIES.length);
  for (const c of COMPANIES) {
    assert.match(c.source, /^https:\/\//, c.id); assert.match(c.checked, /^\d{4}-\d{2}-\d{2}$/, c.id); assert.ok(c.role && c.note, c.id);
    assert.ok(c.contact === "" || /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(c.contact), c.id + " contact");
    if (!c.contact) assert.match(c.note, /no e-mail|copy it from the page/i, c.id + " says why there is no address");
  }
});
