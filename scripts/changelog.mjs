// Moves the notes in changelog.d/*.md into the Unreleased section of CHANGELOG.md, then deletes them.
// Run at release time: node scripts/changelog.mjs   (add --dry to only print what would change)
import fs from "node:fs";
import path from "node:path";
const dir = "changelog.d", file = "CHANGELOG.md", dry = process.argv.includes("--dry");
const notes = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md").sort() : [];
if (!notes.length) { console.log("No notes in changelog.d."); process.exit(0); }
const lines = notes.flatMap((f) => fs.readFileSync(path.join(dir, f), "utf8").split("\n").map((l) => l.trimEnd()).filter(Boolean));
let s = fs.readFileSync(file, "utf8");
const m = s.match(/## Unreleased\n\n?/);
if (!m) { console.error('No "## Unreleased" heading in CHANGELOG.md'); process.exit(1); }
const at = m.index + m[0].length;
s = s.slice(0, at) + lines.join("\n") + "\n" + (s.slice(at).startsWith("-") ? "" : "\n") + s.slice(at);
if (dry) { console.log(lines.join("\n")); process.exit(0); }
fs.writeFileSync(file, s);
for (const f of notes) fs.unlinkSync(path.join(dir, f));
console.log(`Moved ${notes.length} note(s) into CHANGELOG.md.`);
