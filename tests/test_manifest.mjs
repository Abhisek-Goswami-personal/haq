// The app manifest that phones and app stores read: every picture exists in the size it claims, and every shortcut opens a real page.
import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const app = new URL("../app/", import.meta.url), m = JSON.parse(readFileSync(new URL("app.webmanifest", app)));
const size = (src) => { const b = readFileSync(new URL(src, app)); assert.equal(b.toString("latin1", 1, 4), "PNG", src); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; };
for (const k of ["id", "name", "short_name", "description", "start_url", "scope", "display", "background_color", "theme_color"]) assert.ok(m[k], k);
const pics = [...m.icons, ...m.screenshots, ...m.shortcuts.flatMap((s) => s.icons)];
for (const p of pics) if (p.type === "image/png") assert.equal(size(p.src), p.sizes, p.src); else assert.ok(existsSync(new URL(p.src, app)), p.src);
for (const [s, use] of [["192x192", "any"], ["512x512", "any"], ["512x512", "maskable"]]) assert.ok(m.icons.some((i) => i.type === "image/png" && i.sizes === s && i.purpose === use), `${s} ${use}`);
for (const f of ["narrow", "wide"]) assert.ok(m.screenshots.some((s) => s.form_factor === f && s.label), f);
for (const s of m.shortcuts) { const u = new URL(s.url, app); assert.ok(existsSync(u) && /\.html$/.test(u.pathname) || existsSync(new URL(s.url + ".html", app)), s.url); }
for (const f of ["index", "benefits", "report", "scam", "community", "privacy", "compliance"]) { const h = readFileSync(new URL(`${f}.html`, app), "utf8"); for (const a of ['rel="manifest"', 'href="icons/haq-apple-180.png"']) assert.ok(h.includes(a), `${f} ${a}`); }
assert.equal(size("icons/haq-apple-180.png"), "180x180");
console.log(`manifest: ${pics.length} pictures and ${m.shortcuts.length} shortcuts are right`);
