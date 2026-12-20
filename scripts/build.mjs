// Build the Haq site into ./dist for Cloudflare.
//
//   node scripts/build.mjs
//
// 1. Validates every rule pack (stops the build on any problem).
// 2. Copies the app, rule packs and examples into dist/.
// 3. Writes dist/manifest.json with each pack's module, version, review and SHA-256.
// 4. If HAQ_SIGNING_KEY is set (an Ed25519 private key, PEM), signs the
//    manifest so apps can check it came from you. See docs/deploy.md.
import { createHash, createPrivateKey, createPublicKey, sign } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const dist = join(root, "dist");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

// 1. Validate packs with the same checker the tests use.
try {
  execFileSync("python3", ["-m", "haq.validate"], { cwd: root, stdio: "inherit" });
} catch (e) {
  if (e.code === "ENOENT") {
    console.warn("python3 not found: skipping pack validation here (GitHub Actions validates every change).");
  } else {
    console.error("Build stopped: fix the rule pack problems above.");
    process.exit(1);
  }
}

// 2. Copy files.
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(root, "app"), dist, { recursive: true });
cpSync(join(root, "packs"), join(dist, "packs"), { recursive: true });
// The sample host app is for developers to run themselves (it needs module files copied in), so it is not published.
cpSync(join(root, "examples"), join(dist, "examples"), { recursive: true, filter: (src) => !src.includes("module-in-your-app") });
// Each country's emergency numbers and who they reach, from the Scam pack, for the red strip (theme.js).
{
  const em = Object.fromEntries(JSON.parse(readFileSync(join(root, "packs/scam/world.json"), "utf8")).countries.map((c) => [c.code, c.calls]));
  const navPath = join(dist, "theme.js");
  writeFileSync(navPath, readFileSync(navPath, "utf8").replace("{/*__EMERGENCY__*/}", JSON.stringify(em)));
}

// Put the navigation bar, the search button and every icon into the pages, so they
// show with the first paint instead of waiting for the scripts and language files.
const { icon } = await import(join(root, "app", "icons.js"));
const { navHtml, SEARCH_BUTTON, SEARCH_PILL } = await import(join(root, "app", "chrome.js"));
function closingDiv(html, start) {
  const re = /<div\b|<\/div>/g;
  re.lastIndex = start;
  let depth = 0, m;
  while ((m = re.exec(html))) {
    depth += m[0] === "</div>" ? -1 : 1;
    if (depth === 0) return m.index + m[0].length;
  }
  return -1;
}
for (const f of readdirSync(dist).filter((n) => n.endsWith(".html"))) {
  const file = join(dist, f);
  let html = readFileSync(file, "utf8");
  const page = f === "index.html" ? "home" : f.replace(/\.html$/, "");
  const bar = html.indexOf('<div class="topbar">');
  if (bar !== -1 && !html.includes('class="appnav"')) {
    const end = closingDiv(html, bar);
    if (end !== -1) html = html.slice(0, end) + SEARCH_PILL + navHtml(page) + html.slice(end);
    html = html.replace(/<body(\s[^>]*)?>/, (m, attrs = "") => (/class="/.test(attrs) ? m.replace(/class="/, 'class="has-appnav ') : `<body${attrs} class="has-appnav">`));
  }
  if (!/<div class="topright">\s*<button[^>]*data-search/.test(html)) html = html.replace('<div class="topright">', `<div class="topright">${SEARCH_BUTTON}`);
  // Fetch every script the page needs as early as the stylesheet, all at once,
  // instead of the browser finding them one import level at a time.
  if (!html.includes('rel="modulepreload"')) {
    const mods = new Set(["common.js", "nav.js", "chrome.js", "icons.js", "i18n.js"]);
    const walkImports = (name) => {
      let src = ""; try { src = readFileSync(join(dist, name), "utf8"); } catch { return; }
      for (const [, dep] of src.matchAll(/(?:^|\n)\s*(?:import\s[^"';]*?from\s*|import\s*)["']\.\/([\w.-]+\.js)["']/g)) if (!mods.has(dep)) { mods.add(dep); walkImports(dep); }
    };
    for (const [, src] of html.matchAll(/<script type="module" src="(?:\.\/)?([\w.-]+\.js)"/g)) { mods.add(src); walkImports(src); }
    [...mods].forEach(walkImports);
    html = html.replace('<link rel="stylesheet" href="style.css">', '<link rel="stylesheet" href="style.css">' + [...mods].map((m) => `<link rel="modulepreload" href="${m}">`).join(""));
  }
  html = html.replace(/(<([a-z]+)\b[^>]*\bdata-icon="([a-z]+)"[^>]*>)\s*(<\/\2>)/g, (m, open, tag, name, close) => open + icon(name) + close);
  if (bar !== -1 && (!html.includes('class="appnav"') || !html.includes('rel="modulepreload"'))) console.warn(`build: ${f} has a top bar but no baked nav or modulepreload`);
  writeFileSync(file, html);
}

// 3. Manifest.
const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const packs = walk(join(dist, "packs")).filter((f) => f.endsWith(".json")).sort().map((file) => {
  const bytes = readFileSync(file);
  const p = JSON.parse(bytes);
  return {
    path: relative(dist, file),
    id: p.id,
    module: p.module,
    version: p.version,
    status: p.status,
    reviewer_type: p.review.reviewer_type,
    review_date: p.review.date,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
});
const buildId = createHash("sha256").update(JSON.stringify(packs) + pkg.version + Date.now()).digest("hex").slice(0, 12);
const manifest = { name: "haq", version: pkg.version, built: new Date().toISOString(), build_id: buildId, packs };

// 4. Optional signature over the manifest without its signature field.
// The secret may arrive with real line breaks, "\n", spaces or quotes, depending on how it was pasted:
// keep only the key text between the PEM markers. A key that can't be read, or that doesn't match the
// published app/public-key.txt, never fails the build: Haq is deployed unsigned and the log says why.
if (process.env.HAQ_SIGNING_KEY) {
  try {
    const raw = process.env.HAQ_SIGNING_KEY.replace(/\\n/g, "\n");
    const body = (raw.match(/-----BEGIN PRIVATE KEY-----([\s\S]*?)-----END PRIVATE KEY-----/)?.[1] ?? raw).replace(/[^A-Za-z0-9+/=]/g, "");
    const key = createPrivateKey(`-----BEGIN PRIVATE KEY-----\n${body.match(/.{1,64}/g).join("\n")}\n-----END PRIVATE KEY-----\n`);
    const published = existsSync(join(root, "app", "public-key.txt")) ? readFileSync(join(root, "app", "public-key.txt"), "utf8").replace(/\s/g, "") : "";
    if (published && createPublicKey(key).export({ type: "spki", format: "pem" }).replace(/\s/g, "") !== published) throw new Error("it does not match app/public-key.txt");
    manifest.signature = sign(null, Buffer.from(JSON.stringify({ ...manifest, signature: undefined })), key).toString("base64");
    console.log("Manifest signed.");
  } catch (e) {
    console.warn(`HAQ_SIGNING_KEY could not be used (${e.code || e.message}): manifest is not signed (SHA-256 checks still run).`);
  }
} else {
  console.log("HAQ_SIGNING_KEY not set: manifest is not signed (SHA-256 checks still run).");
}
writeFileSync(join(dist, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

// Give the service worker a fresh cache name for this build.
for (const swPath of ["sw.js", "sos/sw.js", "phone/sw.js"].map((f) => join(dist, f))) writeFileSync(swPath, readFileSync(swPath, "utf8").replace("__BUILD_ID__", buildId));
// The sitemap's dates are the build date, so search engines see when the pages last changed.
const mapPath = join(dist, "sitemap.xml");
const builtOn = new Date().toISOString().slice(0, 10);
writeFileSync(mapPath, readFileSync(mapPath, "utf8").replace(/<lastmod>[^<]*<\/lastmod>/g, `<lastmod>${builtOn}</lastmod>`));

console.log(`Built Haq ${pkg.version} (${buildId}) with ${packs.length} rule packs into dist/.`);
