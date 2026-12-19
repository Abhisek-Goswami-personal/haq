// The page folds its long parts away (device, browser detail, reference lists, "go deeper"). These tests read what is inside
// them, so the folds open as soon as they appear. layout-browser.test.mjs checks that they start closed for a real person.
export const opened = async (page) => {
  await page.addInitScript(() => { const open = () => document.querySelectorAll("#devicecard, #browserbox, #quickmore, #datasets, #endmore, #shothow").forEach((d) => { if (!d.open) d.open = true; }); const pool = document.getElementById("apppool"); if (pool && !pool.classList.contains("all")) pool.classList.add("all"); new MutationObserver(open).observe(document, { childList: true, subtree: true }); });
  return page;
};
// Answer the quick check from the question on screen to the end. vals: one answer per question, in order; a device with fewer questions stops early.
export const quick = async (page, vals) => { for (const v of vals) { if (!(await page.locator("#appscheck fieldset:not([hidden])").count())) break; await page.locator(`#appscheck fieldset:not([hidden]) input[value="${v}"]`).check(); if (v === "unsure") await page.locator("#appscheck fieldset:not([hidden]) .navrow .btn:not(.alt)").click(); } };
// A plain local server for the app folder, for tests that do not need the security headers.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../app/", import.meta.url)), TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
export const serve = () => new Promise((ok) => { const s = createServer(async (req, res) => { try { const f = normalize(join(root, new URL(req.url, "http://x").pathname)); res.writeHead(200, { "content-type": TYPES[extname(f)] || "text/plain" }); res.end(await readFile(f)); } catch { res.writeHead(404); res.end(); } }).listen(0, "127.0.0.1", () => ok(s)); });
