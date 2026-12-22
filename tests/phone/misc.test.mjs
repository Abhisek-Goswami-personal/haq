import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { requestCounter, inventory, wipe, pageRequests } from "../../app/phone/lib/selfaudit.js";
import { makeIcs } from "../../app/phone/lib/ics.js";
import { companyFor } from "../../app/phone/lib/companies.js";
import { frequencyCards, nightCards, trackerCards, timeline, connections, summaryOf, changed } from "../../app/phone/lib/findings.js";
import { parseText } from "../../app/phone/lib/report.js";
import { sampleReport } from "./fixtures.mjs";

const report = () => parseText(sampleReport(Date.parse("2026-12-12T12:00:00Z")), { tzOffsetMin: 0 });

test("request counter sees fetch, xhr and beacon, and puts things back", () => {
  const calls = []; function XHR() {} XHR.prototype.open = function (m, u) { calls.push(u); };
  const win = { fetch: (u) => { calls.push(u); return 1; }, XMLHttpRequest: XHR, navigator: { sendBeacon: (u) => { calls.push(u); return true; } } };
  const origFetch = win.fetch; const c = requestCounter(win);
  assert.equal(c.count(), 0); win.fetch("https://x.example/a"); new win.XMLHttpRequest().open("GET", "https://x.example/b"); win.navigator.sendBeacon("https://x.example/c");
  assert.equal(c.count(), 3); assert.deepEqual(c.log().map((l) => l.kind), ["fetch", "xhr", "beacon"]);
  c.stop(); assert.equal(win.fetch, origFetch);
});
const fakeStore = (o) => ({ get length() { return Object.keys(o).length; }, key: (i) => Object.keys(o)[i], clear: () => { for (const k of Object.keys(o)) delete o[k]; } });
test("inventory lists what is kept; wipe removes it and says what it removed", async () => {
  const ls = { "haq-phone-os": "ios", "haq-phone-last": "{}" }; const cachesL = ["haq-phone-1"]; const dbs = ["d1"]; let regs = 1;
  const env = { localStorage: fakeStore(ls), sessionStorage: fakeStore({}), caches: { keys: async () => [...cachesL], delete: async (k) => { cachesL.splice(cachesL.indexOf(k), 1); return true; } },
    indexedDB: { databases: async () => dbs.map((name) => ({ name })), deleteDatabase: (n) => { dbs.splice(dbs.indexOf(n), 1); const r = {}; setTimeout(() => r.onsuccess?.(), 0); return r; } },
    navigator: { serviceWorker: { getRegistrations: async () => Array.from({ length: regs }, () => ({ unregister: async () => { regs--; return true; } })) } } };
  const inv = await inventory(env); assert.deepEqual(inv.local, ["haq-phone-os", "haq-phone-last"]); assert.equal(inv.workers, 1);
  const r = await wipe(env); assert.deepEqual(r, { local: 2, session: 0, caches: 1, databases: 1, workers: 1 });
  const after = await inventory(env); assert.equal(after.local.length + after.caches.length + after.databases.length + after.workers, 0);
});
test("inventory copes with a browser that cannot list databases or has no storage", async () => {
  const inv = await inventory({ navigator: {} }); assert.deepEqual([inv.local, inv.caches, inv.databases, inv.workers], [[], [], [], 0]);
});
test("page requests flags anything from another site", () => {
  const perf = { getEntriesByType: () => [{ name: "https://lab.example/a.js" }, { name: "https://tracker.example/x" }] };
  const r = pageRequests(perf, "https://lab.example"); assert.equal(r.total, 2); assert.deepEqual(r.other, ["https://tracker.example/x"]);
});
test("calendar file has CRLF lines, a date-only start 7 days out and a monthly repeat", () => {
  const ics = makeIcs({ title: "Haq, report; now", description: "line1\nline2", now: new Date("2026-12-12T09:00:00Z") });
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/); assert.match(ics, /END:VCALENDAR\r\n$/); assert.match(ics, /DTSTART;VALUE=DATE:20261219/); assert.match(ics, /RRULE:FREQ=MONTHLY/);
  assert.match(ics, /SUMMARY:Haq\\, report\\; now/); assert.match(ics, /DESCRIPTION:line1\\nline2/); assert.ok(!/[^\r]\n/.test(ics));
  const crlf = makeIcs({ title: "a\\b", description: "one\r\ntwo\rthree" }); assert.match(crlf, /SUMMARY:a\\\\b\r\n/); assert.match(crlf, /DESCRIPTION:one\\ntwo\\nthree\r\n/); assert.ok(!/\r(?!\n)/.test(crlf));
});
test("company map: suffix match, bare IP, report-supplied owner, unknown", () => {
  assert.equal(companyFor("stats.g.doubleclick.net").name, "Google"); assert.equal(companyFor("203.0.113.5").confidence, "none");
  assert.equal(companyFor("x.example", "Some Owner").name, "Some Owner"); assert.equal(companyFor("x.example").name, "unknown");
  assert.equal(companyFor("notgoogle-analytics.com").name, "unknown");
});
test("findings: frequency, night, tracker, timeline and connection map build from the sample", () => {
  const r = report(); const f = frequencyCards(r); assert.ok(f[0].title.includes("times") || f[0].title.includes("time"));
  assert.ok(f.some((c) => c.cat === "location")); assert.ok(nightCards(r).length >= 1); assert.ok(trackerCards(r)[0].trackers >= 3);
  const tl = timeline(r); assert.ok(tl.rows.length > 0 && tl.rows.length <= 8); const cn = connections(r); assert.ok(cn.edges.some((e) => e.tracker)); assert.ok(cn.companies.includes("Meta"));
});
test("what changed: new apps, big increases, tracker change; nothing if no earlier summary", () => {
  const prev = { when: 1, apps: { a: { camera: 2 }, b: { location: 10 } }, trackerDomains: 2 };
  const cur = { when: 2, apps: { a: { camera: 9 }, b: { location: 11 }, c: { microphone: 1 } }, trackerDomains: 5 };
  const ch = changed(prev, cur); assert.deepEqual(ch.newApps.map((x) => x.id), ["c"]); assert.deepEqual(ch.more.map((x) => x.id), ["a"]); assert.equal(ch.trackerDelta, 3);
  assert.equal(changed(null, cur), null); assert.equal(summaryOf(report()).trackerDomains, report().totals.trackerDomains);
});

// ---- safety rules for the page itself ----
const files = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)]));
const dir = new URL("../../app/phone", import.meta.url).pathname; const all = files(dir);
test("no network code, no HTML injection, no eval anywhere in the page", () => {
  // Bundled third-party OCR files (app/phone/ocr/) are checked by hash in ocr.test.mjs, not read as Haq code.
  for (const f of all.filter((x) => x.endsWith(".js") && !x.endsWith("selfaudit.js") && !x.endsWith("sw.js") && !x.includes("/phone/ocr/"))) {
    let s = readFileSync(f, "utf8").replace(/\/\/.*$/gm, "");
    // The ONE allowed request: the person-approved update of Haq's own lists, same site only (see lists.js).
    if (f.endsWith("phone.js")) { assert.equal((s.match(/\bfetch\s*\(/g) || []).length, 1, "exactly one fetch in phone.js"); assert.match(s, /await fetch\(new URL\(LISTS_FILE, location\.href\), \{[^}]*credentials: "omit"/); s = s.replace(/await fetch\(new URL\(LISTS_FILE, location\.href\)/, "await LISTS_FETCH(0"); }
    assert.doesNotMatch(s, /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|importScripts|\beval\s*\(|new Function|innerHTML|outerHTML|insertAdjacentHTML|document\.write/, f);
  }
});
test("the page has a strict CSP, no inline scripts or styles, no third-party files", () => {
  // The canonical link names Haq's own page and loads nothing.
  const html = readFileSync(join(dir, "phone.html"), "utf8").replace('<link rel="canonical" href="https://haq.abhisek-goswami.com/phone/phone">', "");
  assert.match(html, /connect-src 'self'/); assert.match(html, /script-src 'self' 'wasm-unsafe-eval';/); assert.doesNotMatch(html.replaceAll("'wasm-unsafe-eval'", ""), /unsafe-inline|unsafe-eval/); assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/); assert.doesNotMatch(html, /\sstyle=|<style/); assert.doesNotMatch(html, /(src|href)="https?:/);
  assert.doesNotMatch(readFileSync(join(dir, "phone.css"), "utf8"), /@import|url\(\s*["']?https?:/);
});
test("the offline worker only answers same-origin GET requests", () => {
  const sw = readFileSync(join(dir, "sw.js"), "utf8");
  assert.match(sw, /u\.origin !== location\.origin\) return/); assert.match(sw, /method !== "GET"/); assert.equal((sw.match(/\bfetch\(/g) || []).length, 1); assert.match(sw, /fetch\(e\.request\)/);
});
// The picture reader and the language files are large, so each is saved on the phone the first time it is used, not up front.
test("the offline worker lists every file the page needs", () => {
  const sw = readFileSync(join(dir, "sw.js"), "utf8");
  for (const f of all.map((x) => x.slice(dir.length + 1)).filter((x) => x !== "sw.js" && x !== "lists.json" && !x.startsWith("ocr/") && !x.startsWith("lang/"))) assert.ok(sw.includes(`./${f}`), `${f} missing from sw.js`);
});
test("no storage of the report: the page never writes report data to storage", () => {
  const s = readFileSync(join(dir, "phone.js"), "utf8");
  for (const m of s.matchAll(/store\.set\(([^)]*)\)/g)) assert.doesNotMatch(m[1], /report|domains|apps\b/, m[0]);
  assert.doesNotMatch(s, /indexedDB|caches\.put|sessionStorage\.setItem/);
});

import { hourly, coAccess } from "../../app/phone/lib/findings.js";
test("hourly: counts per hour in the phone's clock, night share, peak", () => {
  const at = (h) => Date.UTC(2026, 11, 1, h, 5); // tz offset 0
  const r = { apps: [{ name: "A", access: { camera: { events: [at(2), at(2), at(14)] } } }, { name: "B", access: { location: { events: [at(14), at(14), at(14)] } } }] };
  const h = hourly(r, 0); assert.equal(h.total, 6); assert.equal(h.peak, 14); assert.equal(h.night, 2); assert.equal(h.nightShare, 33); assert.equal(h.byCat.camera[2], 2);
  assert.equal(hourly({ apps: [] }, 0).peak, -1);
});
test("coAccess: two apps on one sensor within a minute, at least twice", () => {
  const T = 1_700_000_000_000, r = { apps: [{ name: "A", access: { location: { events: [T, T + 600000] } } }, { name: "B", access: { location: { events: [T + 20000, T + 610000, T + 9000000] } } }, { name: "C", access: { camera: { events: [T] } } }] };
  const c = coAccess(r); assert.equal(c.length, 1); assert.deepEqual(c[0].apps, ["A", "B"]); assert.equal(c[0].times, 2); assert.equal(c[0].cat, "location");
  assert.equal(coAccess(r, 60000, 3).length, 0);
});

import { LAW_FOR_COUNTRY, COUNTRIES, appsFor } from "../../app/phone/lib/apps.js";
test("each country with a law maps to a law Haq has read, and Brazil has an app list", () => {
  for (const [c, l] of Object.entries(LAW_FOR_COUNTRY)) { assert.ok(COUNTRIES[c], c); assert.ok(["dpdp", "gdpr", "uk", "lgpd", "ccpa"].includes(l)); }
  assert.ok(appsFor("BR").includes("iFood"));
});
