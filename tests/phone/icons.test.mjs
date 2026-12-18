import { test } from "node:test";
import assert from "node:assert/strict";
import { appName, classify, iconLines, REFS, cosine } from "../../app/phone/lib/icons.js";
import { analyse } from "../../app/phone/lib/textscan.js";
test("app names are cleaned of icon noise", () => {
  for (const [a, b] of [["Google EE IORY", "Google"], ["© WhatsApp aa", "WhatsApp"], ["0) Contacts &", "Contacts"], ["® True Balance oO", "True Balance"], ["Y PhonePe 200", "PhonePe"], ["oF Chrome ~v", "Chrome"]]) assert.equal(appName(a), b);
});
test("a shape matches its own pattern and not a different one", () => {
  for (const k of Object.keys(REFS)) assert.equal(classify(REFS[k]).kind, k);
  assert.equal(classify(new Array(64).fill(0)), null);
  assert.ok(cosine(REFS.contacts, REFS.camera) < 0.9);
});
test("icon lines are understood by the matcher as access", () => {
  const lines = iconLines([{ app: "WhatsApp", kinds: ["phone", "contacts", "photos"] }, { app: "Spotify", kinds: ["nearby"] }]);
  assert.deepEqual(lines, ["WhatsApp phone calls", "WhatsApp contacts", "WhatsApp photos", "Spotify nearby devices"]);
  const r = analyse(lines, { apps: ["WhatsApp", "Spotify"], fuzzy: true, ocr: true });
  const got = r.rows.map((x) => `${x.app}:${x.sensor}`).sort(); assert.deepEqual(got, ["Spotify:bluetooth", "WhatsApp:calls", "WhatsApp:contacts", "WhatsApp:photos"]);
});
test("chips are found by position: three overlapping chips on a dark row, plus a grey +2", async () => {
  const { findChipRows, iconFindings } = await import("../../app/phone/lib/icons.js");
  const w = 1080, h = 400, data = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { data[i * 4] = 23; data[i * 4 + 1] = 23; data[i * 4 + 2] = 25; data[i * 4 + 3] = 255; }
  const box = (x0, y0, x1, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; } };
  for (let k = 0; k < 3; k++) { const x0 = 810 + k * 45; box(x0, 150, x0 + 50, 200, [102, 119, 147]); box(x0 + 15, 165, x0 + 35, 185, [247, 251, 255]); }
  box(945, 150, 995, 200, [85, 85, 85]);
  const rows = findChipRows({ data, width: w, height: h }); assert.equal(rows.length, 1); assert.equal(rows[0].chips.length, 3); assert.equal(rows[0].more, true);
  const f = iconFindings({ data, width: w, height: h }, [{ text: "© WhatsApp aa", y0: 140, y1: 190 }]); assert.equal(f[0].app, "WhatsApp"); assert.equal(f[0].shown, 3);
});
