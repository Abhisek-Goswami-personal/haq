// Tiny static server for the browser test. Applies the headers in _headers for "/*".
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { LiveBox, LIVE_ID } from "../../src/live.js";

// The real live-location relay class, with in-memory storage in place of a Durable Object.
const boxes = new Map();
const memStorage = () => { const m = new Map(); return { get: async (k) => m.get(k), put: async (k, v) => { if (typeof k === "object") for (const [a, b] of Object.entries(k)) m.set(a, b); else m.set(k, v); }, setAlarm: async () => {}, deleteAll: async () => m.clear() }; };
export const liveBoxes = boxes;

const root = fileURLToPath(new URL("../../app/sos/", import.meta.url));
const here = fileURLToPath(new URL(".", import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".txt": "text/plain" };
const headers = Object.fromEntries((await readFile(join(here, "headers.txt"), "utf8")).split("\n/sw.js")[0].split("\n").slice(1).filter((l) => l.includes(":")).map((l) => { const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));

export function serve(port = 0) {
  const server = createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.startsWith("/live/api/")) {
      const id = p.slice(10); if (!LIVE_ID.test(id)) { res.writeHead(404); return res.end(); }
      if (!boxes.has(id)) boxes.set(id, new LiveBox({ storage: memStorage() }));
      const body = ["PUT", "POST"].includes(req.method) ? await new Promise((ok) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => ok(b)); }) : undefined;
      const r = await boxes.get(id).fetch(new Request(`http://x${p}`, { method: req.method, headers: req.headers, body }));
      res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(await r.text());
    }
    if (p.startsWith("/sos/")) p = p.slice(4); // the real site serves SOS under /sos/
    if (p.endsWith("/")) p += "index.html";
    // On the real site SOS lives at /sos/ and imports the Report engine from one level up (../report-engine.js).
    const file = p === "/report-engine.js" ? fileURLToPath(new URL("../../app/report-engine.js", import.meta.url)) : normalize(join(root, p));
    if ((!file.startsWith(root) && p !== "/report-engine.js") || /\/(tests|\.git)\//.test(file)) { res.writeHead(404); return res.end(); }
    try {
      const body = await readFile(file);
      res.writeHead(200, { ...headers, "Content-Type": TYPES[extname(file)] || "application/octet-stream" });
      res.end(body);
    } catch { res.writeHead(404); res.end(); }
  });
  return new Promise((ok) => server.listen(port, "127.0.0.1", () => ok(server)));
}
