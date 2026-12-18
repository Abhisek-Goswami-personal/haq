// Haq SOS live location: end-to-end encrypted on the phone. The key lives only in the link's #fragment,
// which browsers never send to a server, so Haq's relay stores scrambled data it cannot read.
// One link = one random id (22 chars) + one random AES-GCM-256 key. Nothing about the person is in it.

const b64u = {
  enc: (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""),
  dec: (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "==".slice((2 - s.length * 3) & 3)), (c) => c.charCodeAt(0)),
};
export const LIVE = { everyS: 15, minMoveM: 3, minGapS: 5, ttlH: 4, maxBytes: 2048 }; // the relay refuses faster than every 4 s
export const ID_RE = /^[A-Za-z0-9_-]{22}$/;

// A new link: random id, random key, random write token (the token stays on the sending phone).
export async function newLink(origin, cryptoObj = globalThis.crypto) {
  const id = b64u.enc(cryptoObj.getRandomValues(new Uint8Array(16)));
  const token = b64u.enc(cryptoObj.getRandomValues(new Uint8Array(24)));
  const key = await cryptoObj.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  const raw = b64u.enc(await cryptoObj.subtle.exportKey("raw", key));
  return { id, token, key, url: `${origin}/sos/live.html#${id}.${raw}` };
}

// Reads "#id.key" from a link. Returns null when it is not a Haq live link.
export async function readLink(hash, cryptoObj = globalThis.crypto) {
  const m = /^#?([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/.exec(hash || "");
  if (!m) return null;
  const key = await cryptoObj.subtle.importKey("raw", b64u.dec(m[2]), { name: "AES-GCM" }, false, ["decrypt"]);
  return { id: m[1], key };
}

export async function seal(key, point, cryptoObj = globalThis.crypto) {
  const iv = cryptoObj.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode(JSON.stringify(point));
  const c = await cryptoObj.subtle.encrypt({ name: "AES-GCM", iv }, key, data);
  return { iv: b64u.enc(iv), c: b64u.enc(c) };
}

export async function open(key, box, cryptoObj = globalThis.crypto) {
  const p = await cryptoObj.subtle.decrypt({ name: "AES-GCM", iv: b64u.dec(box.iv) }, key, b64u.dec(box.c));
  return JSON.parse(new TextDecoder().decode(p));
}

// Share again only when it matters: every 15 s, or sooner after moving 3 m (but never within 5 s).
export function due(last, now, metresMoved) {
  if (!last) return true;
  return now - last >= LIVE.everyS || (metresMoved >= LIVE.minMoveM && now - last >= LIVE.minGapS);
}
