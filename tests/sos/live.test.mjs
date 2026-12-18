// Live location: the link carries the key only in its #fragment, the relay keeps ciphertext only,
// writes need the token, and the receiver can read what the sender sealed.
import test from "node:test";
import assert from "node:assert/strict";
import { newLink, readLink, seal, open, due, LIVE } from "../../app/sos/lib/live.js";
import { LiveBox, liveApi } from "../../src/live.js";

const mem = () => { const m = new Map(); return { m, get: async (k) => m.get(k), put: async (k, v) => { if (typeof k === "object") for (const [a, b] of Object.entries(k)) m.set(a, b); else m.set(k, v); }, setAlarm: async (t) => m.set("__alarm", t), deleteAll: async () => m.clear() }; };

test("link: id and key are random, key only after #, round trip works", async () => {
  const a = await newLink("https://haq.example"), b = await newLink("https://haq.example");
  assert.notEqual(a.id, b.id); assert.match(a.url, /^https:\/\/haq\.example\/sos\/live\.html#[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}$/);
  const r = await readLink(new URL(a.url).hash);
  const box = await seal(a.key, { lat: 23.8357, lon: 91.2712, acc: 4 });
  assert.deepEqual(await open(r.key, box), { lat: 23.8357, lon: 91.2712, acc: 4 });
  assert.ok(!JSON.stringify(box).includes("23.8357"), "the relay never sees the location");
  assert.equal(await readLink("#short.key"), null);
  await assert.rejects(open((await readLink(new URL(b.url).hash)).key, box), "another link's key cannot open it");
});

test("timing: every 15 s, or sooner after 25 m, never within 5 s", () => {
  assert.equal(due(null, 0, 0), true);
  assert.equal(due(100, 105, 2), false); assert.equal(due(100, 106, 3), true, "a few metres is enough");
  assert.equal(due(100, 100 + LIVE.everyS, 0), true);
  assert.equal(due(100, 103, 30), false, "never within 5 s, the relay would refuse");
  assert.equal(due(100, 106, 30), true);
});

test("relay: stores only ciphertext, needs the token, keeps 20, stop ends it, alarm deletes", async () => {
  const s = mem(), box = new LiveBox({ storage: s }), u = "http://x/live/api/AAAAAAAAAAAAAAAAAAAAAA";
  const put = (tok, body) => box.fetch(new Request(u, { method: "PUT", headers: { "X-Live-Token": tok }, body: JSON.stringify(body) }));
  const tok = "t".repeat(32);
  assert.equal((await put("short", { iv: "a", c: "b" })).status, 403);
  assert.equal((await put(tok, { iv: "a", c: "b" })).status, 200);
  assert.ok(s.m.get("__alarm") > Date.now() + 3.9 * 3600e3, "deleted after 4 hours");
  assert.equal((await put("x".repeat(32), { iv: "a", c: "b" })).status, 403, "another token cannot write");
  assert.equal((await put(tok, { iv: "a", c: "b" })).status, 429, "no faster than every 4 s");
  assert.equal((await put(tok, { iv: "a", c: "<script>" })).status, 400);
  s.m.set("last", 0); for (let i = 0; i < 25; i++) { s.m.set("last", 0); await put(tok, { iv: "i", c: `c${i}` }); }
  let g = await (await box.fetch(new Request(u))).json();
  assert.equal(g.pts.length, 20); assert.deepEqual(Object.keys(g.pts[0]).sort(), ["c", "iv", "t"]);
  assert.equal((await box.fetch(new Request(u, { method: "DELETE", headers: { "X-Live-Token": tok } }))).status, 200);
  g = await (await box.fetch(new Request(u))).json(); assert.equal(g.ended, true); assert.equal(g.pts.length, 0);
  s.m.set("last", 0); assert.equal((await put(tok, { iv: "a", c: "b" })).status, 410, "stopped links stay stopped");
  await box.alarm(); assert.equal(s.m.size, 0);
});

test("gate: reading is open with the link, writing needs sign-in, bad ids are refused", async () => {
  const env = { LIVE: { idFromName: (n) => n, get: () => ({ fetch: async () => new Response("ok") }) } };
  const url = (id) => new URL(`https://haq.example/live/api/${id}`);
  assert.equal((await liveApi(new Request(url("A".repeat(22))), env, url("A".repeat(22)), false)).status, 200);
  assert.equal((await liveApi(new Request(url("A".repeat(22)), { method: "PUT", body: "{}" }), env, url("A".repeat(22)), false)).status, 401);
  assert.equal((await liveApi(new Request(url("A".repeat(22)), { method: "PUT", body: "{}" }), env, url("A".repeat(22)), true)).status, 200);
  assert.equal((await liveApi(new Request(url("../x")), env, url("../x"), true)).status, 404);
  assert.equal((await liveApi(new Request(url("A".repeat(22)), { method: "PUT", body: "{}", headers: { Origin: "https://evil.example" } }), env, url("A".repeat(22)), true)).status, 403);
});

test("the public site's worker: live location goes to the relay without a sign-in; every other address is a file", async () => {
  const { default: worker } = await import("../../src/worker.js");
  const seen = [], env = { ASSETS: { fetch: async () => (seen.push("file"), new Response("file")) }, LIVE: { idFromName: (n) => n, get: () => ({ fetch: async (r) => (seen.push(r.method), new Response("{}")) }) } };
  await worker.fetch(new Request("https://haq.example/live/api/" + "a".repeat(22), { method: "PUT", body: "{}" }), env);
  await worker.fetch(new Request("https://haq.example/report.html"), env);
  assert.equal((await worker.fetch(new Request("https://haq.example/live/api/short"), env)).status, 404);
  assert.equal((await worker.fetch(new Request("https://haq.example/live/api/" + "a".repeat(22), { method: "PUT", body: "{}", headers: { Origin: "https://evil.example" } }), env)).status, 403);
  assert.deepEqual(seen, ["PUT", "file"]);
});
