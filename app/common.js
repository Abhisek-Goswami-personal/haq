// Shared by every Haq page: integrity-checked loading of rule packs,
// the "rules updated" line, and offline support.
import "./nav.js";
import { t } from "./i18n.js";
import "./tips.js";

// Network requests go only to Haq's own files on this same site, plus an
// optional translation server that the person chooses (see i18n.js).

const MANIFEST_URL = new URL("./manifest.json", import.meta.url).href;
let manifestPromise = null;

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function sha256(data) {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  return hex(await crypto.subtle.digest("SHA-256", bytes));
}

// The manifest lists every pack with its SHA-256 fingerprint. It exists only
// in the built site; during local development it is missing and checks are skipped.
export function getManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch(MANIFEST_URL, { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  }
  return manifestPromise;
}

// Load a pack such as "packs/report/india.json" and check it against the manifest.
export async function loadPack(path) {
  const res = await fetch(`../${path}`);
  if (!res.ok) throw new Error(`Could not load ${path}.`);
  const buf = await res.arrayBuffer();
  const manifest = await getManifest();
  if (manifest) {
    const entry = manifest.packs.find((p) => p.path === path);
    if (!entry) throw new Error(`${path} is not listed in the manifest.`);
    if ((await sha256(buf)) !== entry.sha256) throw new Error(`${path} failed its integrity check. Reload the page; if it persists, report it on GitHub.`);
  }
  return JSON.parse(new TextDecoder().decode(buf));
}

// If the manifest is signed and a public key is published, check the signature.
// Returns true (valid), false (invalid) or null (not signed / not supported).
async function verifySignature(manifest) {
  if (!manifest || !manifest.signature) return null;
  try {
    const pem = await fetch("./public-key.txt").then((r) => (r.ok ? r.text() : ""));
    if (!pem.includes("PUBLIC KEY")) return null;
    const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0));
    const key = await crypto.subtle.importKey("spki", der, { name: "Ed25519" }, false, ["verify"]);
    const { signature, ...rest } = manifest;
    const sig = Uint8Array.from(atob(signature), (c) => c.charCodeAt(0));
    return await crypto.subtle.verify({ name: "Ed25519" }, key, sig, new TextEncoder().encode(JSON.stringify(rest)));
  } catch {
    return null; // older browsers without Ed25519 support
  }
}

async function showStatus() {
  const el = document.getElementById("rules-status");
  if (!el) return;
  const m = await getManifest();
  if (!m) { el.textContent = "Development build: rule packs are not integrity-checked."; return; }
  const newest = m.packs.map((p) => p.review_date).sort().at(-1);
  const sig = await verifySignature(m);
  const sigText = sig === true ? " · manifest signature verified" : sig === false ? " · WARNING: manifest signature did not verify" : "";
  el.textContent = `Haq ${m.version} · ${m.packs.length} rule packs · rules last reviewed ${newest} · each pack checked against its published fingerprint${sigText}.`;
  if (sig === false) el.classList.add("error");
}

showStatus();

// A new version never reloads the page under someone who is using it. Haq checks now and then
// (and when the page comes back to the front) whether a new build is out. If the person has just
// come back, or leaves the page after the banner showed, it updates by itself; otherwise a small
// banner offers it. Answers are kept for the visit, so updating loses nothing, and the new build's
// worker deletes the old build's saved copy.
async function watchForUpdate() {
  const first = await getManifest();
  if (!first?.build_id) return;
  let pending = false;
  // Let the new build's worker take over first, so the reload gets the new files. If none arrives
  // (a stuck copy keeps serving the old build), drop the saved copy and start fresh.
  const apply = async () => {
    const r = await navigator.serviceWorker?.getRegistration().catch(() => null);
    if (!r) return location.reload();
    const fresh = async () => {
      await r.unregister().catch(() => {});
      for (const k of await caches.keys().catch(() => [])) await caches.delete(k).catch(() => {});
      location.reload();
    };
    const t = setTimeout(fresh, 8000);
    navigator.serviceWorker.addEventListener("controllerchange", () => { clearTimeout(t); location.reload(); }, { once: true });
    await r.update().catch(() => {});
    if (!r.waiting && !r.installing) { clearTimeout(t); fresh(); }
  };
  // Never reload by itself while SOS or another dialog is open, or while a Scam
  // or a Report or Schemes result (for example when the dialer opens from "Call 112" and the page is hidden): the person could lose it.
  const safeToReload = () => !document.querySelector("dialog[open], #scam-main.has-result, #result:not([hidden]), body.tool-mode"); // not while a tool is open on the home page
  const check = async (returned) => {
    if (pending || document.hidden) return;
    try {
      const m = await (await fetch(MANIFEST_URL, { cache: "no-store" })).json();
      if (!m.build_id || m.build_id === first.build_id) return;
      pending = true;
      returned === true && safeToReload() ? apply() : show();
    } catch { /* offline: try again later */ }
  };
  const show = () => {
    const bar = document.createElement("div");
    bar.className = "update-bar";
    bar.setAttribute("role", "status");
    const msg = document.createElement("span"), now = document.createElement("button"), later = document.createElement("button");
    msg.textContent = t("Haq was updated. Your answers are kept.");
    now.type = later.type = "button"; now.className = "btn small primary"; later.className = "btn small ghost";
    now.textContent = t("Update now"); later.textContent = t("Later");
    bar.append(msg, now, later);
    now.addEventListener("click", apply);
    later.addEventListener("click", () => bar.remove());
    document.body.append(bar);
  };
  setInterval(check, 10 * 60 * 1000);
  document.addEventListener("visibilitychange", () => (document.hidden ? pending && safeToReload() && apply() : check(true)));
}
watchForUpdate();

// The sticky strips at the top differ in height by language and screen. Measure them, so a heading the
// page scrolls to (the result, step 1) is never hidden under them. CSS uses --sticky-h.
function trackStickyHeight() {
  const root = document.documentElement;
  const em = document.querySelector(".emergency"), mini = document.querySelector(".minibar");
  const set = () => {
    // The help strip is always at the top; the title bar under it slides in once the page is scrolled.
    const h = (em ? em.getBoundingClientRect().height : 0) + (mini ? mini.offsetHeight : 0);
    root.style.setProperty("--sticky-h", `${Math.round(h)}px`);
  };
  set();
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(set);
    [em, mini].forEach((el) => el && ro.observe(el));
  }
  addEventListener("resize", set);
}
trackStickyHeight();

// The offline copy downloads the whole app, so it starts only once the page has settled.
if ("serviceWorker" in navigator && location.protocol === "https:") {
  // SOS and Know your data keep their own offline copies; saving them now means both open with no signal even if never opened before (#238),
  // and an old copy is replaced on any visit to Haq.
  const save = (u) => navigator.serviceWorker.register(new URL(u, import.meta.url)).catch(() => {});
  // Know your data keeps the words of the chosen language only, so it is saved again when the language changes. The address is the same as in phone/lib/tr.js.
  const phone = () => { let l = ""; try { l = localStorage.getItem("haq.lang") || ""; } catch { /* English */ } save("./phone/sw.js" + (l && l !== "en" ? `?lang=${l}` : "")); };
  const sw = () => setTimeout(() => { save("./sw.js"); save("./sos/sw.js"); phone(); document.addEventListener("haq:lang", phone); }, 4000);
  document.readyState === "complete" ? sw() : addEventListener("load", sw, { once: true }); // Hindi/Bengali can finish loading first
}

// Saves a text document as a PDF through the browser's own "Save as PDF", so every language prints right
// and nothing leaves the device. Lines starting with #, - and **bold** are laid out; the rest is plain text.
export function savePdf(title, text) {
  let box = document.getElementById("pack-print"); const made = !box, keep = box ? box.innerHTML : "", old = document.title;
  if (made) document.body.append(box = Object.assign(document.createElement("section"), { id: "pack-print" }));
  box.textContent = "";
  for (const line of String(text).split("\n")) {
    const h = line.match(/^(#{1,3}) (.*)/), el = document.createElement(h ? "h" + h[1].length : "p");
    el.className = "pre"; el.textContent = (h ? h[2] : line.replace(/^- /, "• ")).replace(/\*\*?/g, "") || "\u00a0";
    box.append(el);
  }
  const done = () => { removeEventListener("afterprint", done); if (made) box.remove(); else box.innerHTML = keep; document.title = old; };
  addEventListener("afterprint", done); document.title = title; window.print();
}
