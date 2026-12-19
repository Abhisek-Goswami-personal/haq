// Reads the small permission icons on a Samsung "Permission usage" style screen (dark theme): each app row ends in
// round-cornered chips, one per permission the app used. Text reading cannot see them, so this looks at their shape.
// It works on pixels on this device only. The shapes are matched to a few coarse 8x8 patterns, and every result is a
// guess ("reported as per the picture"). Other screens, and the light theme, fall back to the words alone.
export const KINDS = {
  contacts: ["contacts", "Contacts"], location: ["location", "Location"], nearby: ["nearby devices", "Nearby devices"], phone: ["phone calls", "Phone calls"], calllog: ["call log", "Call logs"],
  photos: ["photos", "Photos and files"], camera: ["camera", "Camera"], calendar: ["calendar", "Calendar"], sms: ["text messages", "Text messages"],
};
const CHIP = [102, 119, 147], N = 8;
const near = (r, g, b) => Math.abs(r - CHIP[0]) < 26 && Math.abs(g - CHIP[1]) < 26 && Math.abs(b - CHIP[2]) < 26;

// img: { data (RGBA), width, height }. Returns rows of chips: [{ cy, chips: [{ cx, cy, h, vec }], more }]
export function findChipRows(img) {
  const { data, width: w, height: h } = img, x0 = Math.floor(w * 0.55), cnt = new Uint16Array(h);
  for (let y = 0; y < h; y++) { let c = 0; for (let x = x0; x < w; x++) { const i = (y * w + x) * 4; if (near(data[i], data[i + 1], data[i + 2])) c++; } cnt[y] = c; }
  const bands = []; let s = -1;
  for (let y = 0; y <= h; y++) { const on = y < h && cnt[y] > 7; if (on && s < 0) s = y; if (!on && s >= 0) { if (y - s >= 24 && y - s <= 90) bands.push([s, y]); s = -1; } }
  const rows = [];
  for (const [ya, yb] of bands) {
    const H = yb - ya, col = new Uint16Array(w);
    for (let x = x0; x < w; x++) { let c = 0; for (let y = ya; y < yb; y++) { const i = (y * w + x) * 4; if (near(data[i], data[i + 1], data[i + 2])) c++; } col[x] = c; }
    let xa = -1, xb = -1, gap = 0; for (let x = x0; x < w; x++) { if (col[x] > 3) { if (xa < 0) xa = x; xb = x; gap = 0; } else if (xa >= 0 && ++gap > 16 && xb - xa > 20) break; }
    if (xa < 0 || xb - xa < H * 0.6) continue;
    const width = xb - xa + 1, n = Math.max(1, Math.round((width - H) / (H * 0.9)) + 1), pitch = n > 1 ? (width - H) / (n - 1) : 0, chips = [];
    for (let k = 0; k < n; k++) { const cx = Math.round(xa + H / 2 + k * pitch), cy = Math.round((ya + yb) / 2); chips.push({ cx, cy, h: H, vec: glyphVec(img, cx, cy, H) }); }
    // a grey "+2" chip after the last blue one means more permissions are hidden
    const px = Math.min(w - 1, xb + Math.round(H * 0.55)), i = (Math.round((ya + yb) / 2) * w + px) * 4, more = data[i] > 55 && data[i] < 130 && Math.abs(data[i] - data[i + 1]) < 14 && Math.abs(data[i + 1] - data[i + 2]) < 14;
    rows.push({ cy: Math.round((ya + yb) / 2), chips, more });
  }
  return rows;
}
// 8x8 coverage of bright (white) glyph pixels in the middle of a chip, scaled to length 1
export function glyphVec(img, cx, cy, H) {
  const { data, width: w, height: h } = img, half = Math.round(H * 0.32), v = new Float32Array(N * N), cell = (half * 2) / N;
  for (let y = cy - half; y < cy + half; y++) for (let x = cx - half; x < cx + half; x++) {
    if (x < 0 || y < 0 || x >= w || y >= h) continue; const i = (y * w + x) * 4, lum = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    if (lum > 185) v[Math.min(N - 1, Math.floor((y - (cy - half)) / cell)) * N + Math.min(N - 1, Math.floor((x - (cx - half)) / cell))] += 1;
  }
  let n = 0; for (const a of v) n += a * a; n = Math.sqrt(n) || 1; return Array.from(v, (a) => a / n);
}
export const cosine = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
export function classify(vec, refs = REFS) {
  let best = null, score = 0; for (const [kind, rv] of Object.entries(refs)) { const c = cosine(vec, rv); if (c > score) { score = c; best = kind; } }
  return score >= 0.7 ? { kind: best, score: Math.round(score * 100) / 100 } : null;
}
// lines: [{ text, y0, y1 }] from the text reader. Pairs each icon row with the text line at the same height.
export function iconFindings(img, lines, refs = REFS) {
  const out = [];
  for (const row of findChipRows(img)) {
    const line = lines.filter((l) => row.cy >= l.y0 - 12 && row.cy <= l.y1 + 12).sort((a, b) => Math.abs((a.y0 + a.y1) / 2 - row.cy) - Math.abs((b.y0 + b.y1) / 2 - row.cy))[0]; if (!line) continue;
    const app = appName(line.text); if (app.length < 2) continue;
    const kinds = [...new Set(row.chips.map((c) => classify(c.vec, refs)).filter(Boolean).map((c) => c.kind))];
    out.push({ app, kinds, shown: row.chips.length, more: row.more });
  }
  return out;
}
// Lines the matcher already understands: "WhatsApp contacts", "WhatsApp phone calls"
export const iconLines = (finds) => finds.flatMap((f) => f.kinds.map((k) => `${f.app} ${KINDS[k][0]}`));
// Coarse shape patterns (8x8) learned from two real screenshots of this screen. Numbers only, no pictures are stored.
export const REFS = {"contacts":[0,0,0.17,0.19,0.22,0.09,0,0,0,0,0.22,0,0.01,0.22,0,0,0,0,0.2,0.09,0.13,0.15,0,0,0,0,0.02,0.15,0.13,0,0,0,0,0.09,0.2,0.22,0.22,0.2,0.04,0,0.07,0.19,0,0,0,0.02,0.22,0.02,0.17,0.02,0,0,0,0,0.09,0.09,0.1,0.24,0.22,0.22,0.22,0.22,0.24,0.04],"nearby":[0,0,0.03,0.14,0.23,0.13,0.01,0,0,0.03,0.14,0.15,0.07,0.15,0.13,0.01,0.03,0.14,0.16,0.16,0.23,0.16,0.16,0.13,0.13,0.16,0.15,0.13,0.03,0.15,0.16,0.14,0.12,0.16,0.16,0.13,0.07,0.16,0.18,0.15,0.01,0.12,0.16,0.14,0.2,0.15,0.15,0.1,0,0.01,0.12,0.15,0.08,0.15,0.1,0,0,0,0.01,0.12,0.21,0.1,0,0],"location":[0.01,0.18,0.07,0.13,0.04,0.09,0.15,0.07,0.14,0.04,0.13,0.17,0.13,0.12,0.18,0.09,0.15,0,0.25,0.01,0.16,0.11,0.06,0.19,0.15,0,0.26,0.01,0.17,0.12,0.04,0.2,0.14,0.03,0.14,0.18,0.18,0.13,0.19,0.09,0.03,0.16,0.03,0.12,0.01,0.04,0.16,0.03,0,0.04,0.15,0.03,0.13,0.16,0.02,0.12,0,0,0.08,0.14,0.23,0.14,0.12,0.03],"phone":[0.09,0.09,0.2,0,0,0,0,0,0,0,0.24,0.04,0,0,0,0,0.13,0.04,0.27,0,0,0,0,0,0.27,0.07,0.27,0.02,0,0,0,0,0.07,0.27,0.07,0.27,0.02,0.07,0.09,0,0,0.09,0.22,0.07,0.29,0.24,0.2,0.16,0,0,0.07,0.27,0.04,0,0,0.02,0,0,0,0.04,0.24,0.18,0.09,0.21],"photos":[0,0,0.11,0.13,0.13,0.14,0.21,0.03,0.06,0.13,0.13,0.13,0.13,0.05,0.03,0.16,0.19,0.06,0.06,0.06,0.06,0.18,0,0.19,0.13,0.1,0.09,0,0,0.13,0,0.19,0.13,0.03,0.03,0.1,0.22,0.18,0,0.19,0.19,0.19,0.18,0.14,0.02,0.21,0,0.08,0.22,0.02,0,0,0,0.14,0,0,0.14,0.19,0.19,0.19,0.19,0.14,0,0],"camera":[0.22,0.22,0.22,0.22,0.22,0.22,0.22,0.2,0.04,0.06,0,0,0,0,0,0.09,0.06,0.06,0.15,0.19,0.2,0.09,0,0.07,0,0,0.19,0,0,0.19,0,0.07,0,0,0.2,0,0.02,0.19,0,0.07,0,0,0.09,0.19,0.19,0.06,0,0.07,0.09,0.07,0.07,0.07,0.07,0.07,0.07,0.15,0.15,0.15,0.15,0.15,0.15,0.15,0.15,0.13],"calendar":[0.01,0.07,0.14,0.06,0.06,0.16,0.06,0,0.2,0.23,0.23,0.23,0.23,0.23,0.23,0.14,0.2,0.09,0.06,0.06,0.06,0.06,0.08,0.17,0.17,0,0,0.01,0.03,0.04,0,0.17,0.17,0,0,0.03,0.06,0.08,0,0.17,0.17,0.04,0.08,0.13,0,0,0,0.17,0.17,0,0,0,0,0,0,0.17,0.15,0.17,0.17,0.17,0.17,0.17,0.18,0.1],"sms":[0.14,0.26,0.16,0.08,0.12,0.18,0.29,0.06,0.26,0,0,0,0,0,0.02,0.27,0.14,0,0,0,0,0,0,0.16,0.08,0,0,0,0,0,0,0.12,0.14,0,0,0,0,0,0,0.16,0.26,0,0,0,0,0,0.02,0.23,0.14,0.22,0.04,0.08,0.08,0.16,0.26,0.06,0.04,0.34,0.22,0.08,0.08,0.08,0,0],"calllog":[0.25,0.23,0.02,0,0,0.17,0.06,0,0.02,0.08,0.17,0.08,0.23,0.06,0.08,0.15,0.08,0.06,0.19,0.04,0.15,0.04,0.17,0.06,0.21,0.13,0.13,0,0,0.15,0.06,0,0.11,0.15,0.19,0.11,0.02,0.11,0,0,0,0.11,0.17,0.17,0.23,0.15,0.23,0.02,0,0,0.11,0.21,0.02,0,0.1,0.15,0,0,0,0.06,0.21,0.17,0.23,0.04]};

// The words next to an icon row are the app's name plus stray marks from the icons: keep the leading Title Case words.
export function appName(text) {
  const t = String(text).replace(/[^A-Za-z0-9 .+&'-]/g, " ").split(/\s+/).filter(Boolean); while (t.length > 1 && (t[0].length <= 2 || !/^[A-Za-z]/.test(t[0]))) t.shift();
  const out = []; for (const w of t) { if (out.length && !/^[A-Z][a-z]/.test(w)) break; if (!/[A-Za-z]/.test(w)) break; out.push(w); } return out.join(" ");
}
