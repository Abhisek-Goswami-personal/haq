// Every script the app ships must parse. A single stray quote stops a whole page
// from running, and the other tests only load some of the files.
import { readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const app = fileURLToPath(new URL("../app/", import.meta.url));
const files = readdirSync(app).filter((f) => f.endsWith(".js"));
let bad = 0;
for (const f of files) {
  try { execFileSync(process.execPath, ["--check", join(app, f)], { stdio: "pipe" }); }
  catch (e) { bad++; console.error(`${f}: ${String(e.stderr).split("\n").find((l) => /Error/.test(l)) || "does not parse"}`); }
}
if (bad) { console.error(`${bad} of ${files.length} app scripts do not parse`); process.exit(1); }
console.log(`ok: all ${files.length} app scripts parse`);
