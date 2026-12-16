// A small "existing app" that adds two Haq modules. Each module is one file plus its rule packs, copied into haq/.
// Nothing here is sent anywhere: the modules compare the answers with the rules inside this page.
import { lawsFor, textSuggestions } from "./haq/report-engine.js";
import { routesFor } from "./haq/scam-engine.js";

const $ = (id) => document.getElementById(id);
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });

// Check every pack against manifest.json from the same build before using it.
const manifest = await fetch("./haq/manifest.json").then((r) => r.json());
async function pack(path) {
  const bytes = await fetch("./haq/" + path).then((r) => r.arrayBuffer());
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hash !== manifest.packs.find((p) => p.path === path)?.sha256) throw new Error(`${path} does not match manifest.json`);
  return JSON.parse(new TextDecoder().decode(bytes));
}
const [india, uber, scam] = await Promise.all([pack("packs/report/india.json"), pack("packs/platforms/uber.json"), pack("packs/scam/world.json")]);

// Report module: the person's own words suggest answers, and the answers give the laws.
$("go").addEventListener("click", () => {
  const input = { place: "app", types: [], victims: [], answers: {}, platform: uber };
  const hints = textSuggestions(india, input, $("what").value);
  for (const h of hints) for (const f of h.facts) { const [kind, id] = f.split(":"); if (kind === "type") input.types.push(id); else input.answers[id] = true; }
  $("hints").replaceChildren(...hints.map((h) => el("p", `“${h.words[0]}” points to: ${h.laws.map((l) => l.ref).join(", ")}`)));
  $("laws").replaceChildren(...lawsFor(india, input).map((l) => el("li", `${l.ref}: ${l.title}`)));
});

// Scam module: where to report in the chosen country.
const showRoutes = () => $("routes").replaceChildren(...routesFor(scam, $("country").value, { country: $("country").value, type: "phishing" }).map((r) => el("li", `${r.label}${r.tel ? " (call " + r.tel + ")" : ""}`)));
$("country").addEventListener("change", showRoutes); showRoutes();

$("status").textContent = `Haq ${manifest.version}: 3 packs checked.`;
