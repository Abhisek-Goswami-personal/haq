// Haq SOS live location relay (Durable Object). It stores only what the phone already encrypted: { iv, c }.
// The key is in the link's #fragment and never reaches this server, so Haq cannot read any location.
// Writes need the link's write token. Reads are open to whoever has the link.
// Kept: the last 20 points. Deleted: 4 hours after the first share, or 10 minutes after the sender stops.
const MAX_POINTS = 20, TTL_MS = 4 * 3600e3, AFTER_STOP_MS = 10 * 60e3, MIN_GAP_MS = 4000, MAX_BYTES = 2048;
export const LIVE_ID = /^[A-Za-z0-9_-]{22}$/;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } });
const hash = async (s) => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))));
const isB64u = (s, max) => typeof s === "string" && s.length > 0 && s.length <= max && /^[A-Za-z0-9_-]+$/.test(s);

export class LiveBox {
  constructor(state) { this.s = state.storage; }
  async fetch(req) {
    const now = Date.now();
    if (req.method === "GET") {
      const [pts, ended, exp] = await Promise.all([this.s.get("pts"), this.s.get("ended"), this.s.get("exp")]);
      return json({ pts: pts || [], ended: !!ended, exp: exp || null, now });
    }
    const tok = req.headers.get("X-Live-Token") || "";
    if (!isB64u(tok, 64) || tok.length < 20) return json({ error: "token" }, 403);
    const saved = await this.s.get("tok");
    if (saved && saved !== (await hash(tok))) return json({ error: "token" }, 403);
    if (req.method === "DELETE") {
      if (!saved) return json({ ok: true });
      await this.s.put({ ended: true, pts: [] });
      await this.s.setAlarm(now + AFTER_STOP_MS);
      return json({ ok: true });
    }
    if (req.method !== "PUT") return json({ error: "method" }, 405);
    if (await this.s.get("ended")) return json({ error: "stopped" }, 410);
    const text = await req.text();
    if (text.length > MAX_BYTES) return json({ error: "size" }, 413);
    let box; try { box = JSON.parse(text); } catch { return json({ error: "json" }, 400); }
    if (!isB64u(box?.iv, 24) || !isB64u(box?.c, MAX_BYTES)) return json({ error: "box" }, 400);
    const last = (await this.s.get("last")) || 0;
    if (now - last < MIN_GAP_MS) return json({ error: "slow down" }, 429);
    const pts = ((await this.s.get("pts")) || []).concat({ iv: box.iv, c: box.c, t: now }).slice(-MAX_POINTS);
    if (!saved) { const exp = now + TTL_MS; await this.s.put({ tok: await hash(tok), exp }); await this.s.setAlarm(exp); }
    await this.s.put({ pts, last: now });
    return json({ ok: true, n: pts.length });
  }
  async alarm() { await this.s.deleteAll(); }
}

// /live/api/<id>: GET for anyone with the link. PUT and DELETE need the link's write token (checked in LiveBox); a site that
// sits behind a sign-in passes signedIn = false to refuse writes from people who are not signed in.
export async function liveApi(req, env, url, signedIn) {
  const id = url.pathname.slice("/live/api/".length);
  if (!LIVE_ID.test(id) || !env.LIVE) return json({ error: "not found" }, 404);
  const read = req.method === "GET" || req.method === "HEAD";
  if (!read && !signedIn) return json({ error: "sign in" }, 401);
  if (!read && req.headers.get("Origin") && new URL(req.headers.get("Origin")).host !== url.host) return json({ error: "origin" }, 403);
  return env.LIVE.get(env.LIVE.idFromName(id)).fetch(req);
}
