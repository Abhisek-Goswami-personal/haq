// "Did Haq collect anything?" Everything here looks only at this device's own browser.
// It can say what this page sent and what Haq stores; it cannot see inside the device or the host.
export function requestCounter(win) {
  let n = 0; const log = []; const undo = [];
  const same = (t) => { try { return new URL(String(t), win.location.href).origin === win.location.origin; } catch { return false; } };
  const note = (kind, target) => { n++; log.push({ kind, target: String(target).slice(0, 120), same: same(target) }); };
  if (win.fetch) { const f = win.fetch; win.fetch = function (...a) { note("fetch", a[0]?.url ?? a[0]); return f.apply(this, a); }; undo.push(() => { win.fetch = f; }); }
  const X = win.XMLHttpRequest?.prototype;
  if (X?.open) { const o = X.open; X.open = function (m, u, ...r) { note("xhr", u); return o.call(this, m, u, ...r); }; undo.push(() => { X.open = o; }); }
  const nav = win.navigator;
  if (nav?.sendBeacon) { const b = nav.sendBeacon; try { nav.sendBeacon = function (u, ...r) { note("beacon", u); return b.call(this, u, ...r); }; undo.push(() => { nav.sendBeacon = b; }); } catch {} }
  return { count: () => n, outside: () => log.filter((l) => !l.same).length, log: () => log.slice(), note, stop: () => undo.forEach((u) => u()) };
}

export async function inventory(env) {
  const out = { local: [], session: [], caches: [], databases: [], workers: 0, notes: [] };
  const keys = (s) => { try { return Array.from({ length: s.length }, (_, i) => s.key(i)); } catch { return null; } };
  const lk = env.localStorage && keys(env.localStorage); const sk = env.sessionStorage && keys(env.sessionStorage);
  out.local = lk || []; out.session = sk || [];
  try { out.caches = env.caches ? await env.caches.keys() : []; } catch { out.notes.push("Could not list caches."); }
  try { out.databases = env.indexedDB?.databases ? (await env.indexedDB.databases()).map((d) => d.name) : []; if (!env.indexedDB?.databases) out.notes.push("This browser cannot list databases; Haq does not use any."); } catch { out.notes.push("Could not list databases."); }
  try { out.workers = env.navigator?.serviceWorker?.getRegistrations ? (await env.navigator.serviceWorker.getRegistrations()).length : 0; } catch { out.notes.push("Could not list service workers."); }
  return out;
}

export async function wipe(env) {
  const removed = { local: 0, session: 0, caches: 0, databases: 0, workers: 0 };
  const inv = await inventory(env);
  try { env.localStorage?.clear(); removed.local = inv.local.length; } catch {}
  try { env.sessionStorage?.clear(); removed.session = inv.session.length; } catch {}
  for (const k of inv.caches) { try { if (await env.caches.delete(k)) removed.caches++; } catch {} }
  for (const n of inv.databases) { try { await new Promise((res) => { const r = env.indexedDB.deleteDatabase(n); r.onsuccess = r.onerror = r.onblocked = () => res(); }); removed.databases++; } catch {} }
  try { for (const r of await env.navigator.serviceWorker.getRegistrations()) { if (await r.unregister()) removed.workers++; } } catch {}
  return removed;
}

export function pageRequests(perf, origin) {
  const e = perf?.getEntriesByType ? perf.getEntriesByType("resource") : [];
  const other = e.filter((x) => { try { return new URL(x.name).origin !== origin; } catch { return true; } });
  return { total: e.length, other: other.map((x) => x.name) };
}
