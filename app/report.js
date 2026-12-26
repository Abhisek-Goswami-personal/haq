// Haq Report page (v0.4): a step-by-step flow with a live law panel.
// Nothing typed or added here is stored or sent anywhere.
import { here } from "./sos/lib/help.js";
import { buildReport, matches, tokensFor, victimsFrom, whoText, drafts, lawsFor, textSuggestions, findApp, directoryPlatform, parseCoords, mapsLink, mailtoLink, locationText, sosMessage, EXAMPLES, firInformation } from "./report-engine.js";
import { PLACES } from "./places-in.js";
import { icon } from "./icons.js";
import { keepDraft } from "./draft.js";
import { loadPack, sha256 } from "./common.js";
import { t, currentLang } from "./i18n.js";
import { reviewLabel } from "./engine.js";

// Sample cases use placeholders such as <your name>. They are shown in the
// language the person uses, and are recognised in every language, so a sample
// loaded in Hindi and then viewed in English still counts as "not filled in".
const PLACEHOLDERS = {
  "<your name> (parent of the child)": { hi: "<आपका नाम> (बच्चे के माता-पिता)", bn: "<আপনার নাম> (শিশুর অভিভাবক)", es: "<tu nombre> (madre o padre del menor)", fr: "<votre nom> (parent de l'enfant)", de: "<dein Name> (Elternteil des Kindes)", mr: "<तुमचे नाव> (मुलाचे पालक)", ur: "<آپ کا نام> (بچے کے والدین)", te: "<మీ పేరు> (పిల్లల తల్లి/తండ్రి)", ta: "<உங்கள் பெயர்> (குழந்தையின் பெற்றோர்)", ml: "<നിങ്ങളുടെ പേര്> (കുട്ടിയുടെ മാതാപിതാക്കൾ)", kn: "<ನಿಮ್ಮ ಹೆಸರು> (ಮಗುವಿನ ಪೋಷಕರು)" },
  "<your name>": { hi: "<आपका नाम>", bn: "<আপনার নাম>", es: "<tu nombre>", fr: "<votre nom>", de: "<dein Name>", mr: "<तुमचे नाव>", ur: "<آپ کا نام>", te: "<మీ పేరు>", ta: "<உங்கள் பெயர்>", ml: "<നിങ്ങളുടെ പേര്>", kn: "<ನಿಮ್ಮ ಹೆಸರು>" },
  "<your phone number>": { hi: "<आपका फ़ोन नंबर>", bn: "<আপনার ফোন নম্বর>", es: "<tu número de teléfono>", fr: "<votre numéro de téléphone>", de: "<deine Telefonnummer>", mr: "<तुमचा फोन नंबर>", ur: "<آپ کا فون نمبر>", te: "<మీ ఫోన్ నంబర్>", ta: "<உங்கள் போன் எண்>", ml: "<നിങ്ങളുടെ ഫോൺ നമ്പർ>", kn: "<ನಿಮ್ಮ ಫೋನ್ ಸಂಖ್ಯೆ>" },
  "<your address>": { hi: "<आपका पता>", bn: "<আপনার ঠিকানা>", es: "<tu dirección>", fr: "<votre adresse>", de: "<deine Adresse>", mr: "<तुमचा पत्ता>", ur: "<آپ کا پتا>", te: "<మీ అడ్రస్>", ta: "<உங்கள் முகவரி>", ml: "<നിങ്ങളുടെ വിലാസം>", kn: "<ನಿಮ್ಮ ವಿಳಾಸ>" },
  "<name in the app>": { hi: "<ऐप में दिखा नाम>", bn: "<অ্যাপে দেখানো নাম>", es: "<nombre en la app>", fr: "<nom dans l'appli>", de: "<Name in der App>", mr: "<ॲपमधील नाव>", ur: "<ایپ میں دکھایا گیا نام>", te: "<యాప్‌లో కనిపించే పేరు>", ta: "<ஆப்பில் உள்ள பெயர்>", ml: "<ആപ്പിലെ പേര്>", kn: "<ಆ್ಯಪ್‌ನಲ್ಲಿರುವ ಹೆಸರು>" },
  "<vehicle number>": { hi: "<गाड़ी का नंबर>", bn: "<গাড়ির নম্বর>", es: "<matrícula>", fr: "<numéro d'immatriculation>", de: "<Kennzeichen>", mr: "<वाहन क्रमांक>", ur: "<گاڑی کا نمبر>", te: "<వాహన నంబర్>", ta: "<வாகன எண்>", ml: "<വാഹന നമ്പർ>", kn: "<ವಾಹನ ಸಂಖ್ಯೆ>" },
};
const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PLACEHOLDER = new RegExp(Object.entries(PLACEHOLDERS).flatMap(([en, tr]) => [en, ...Object.values(tr)]).map(reEsc).join("|"));
const localPlaceholders = (v) => {
  const lang = currentLang();
  if (!v || lang === "en") return v;
  return Object.entries(PLACEHOLDERS).reduce((s, [en, tr]) => s.split(en).join(tr[lang] || en), v);
};

const PLATFORM_IDS = ["instagram", "facebook", "linkedin", "uber", "ola", "rapido", "zomato", "swiggy", "blinkit", "zepto", "urbancompany"];
const STEPS = ["Where", "What", "Who", "Details", "Proof", "Review"];
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const tel = (n) => `<a class="btn ghost small" href="tel:${esc(n)}">${icon("call")}Call ${esc(n)}</a>`;
const link = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label || url)}</a>`;

let pack, dir = null, platforms = {}, files = [], last = null, step = 1, coords = null, draft = null;
// A quiet note when answers from earlier in this visit come back.
function keptNote() {
  const n = document.createElement("p");
  n.className = "callout amber kept";
  n.textContent = t("Your answers from this visit are back. Files need adding again. Tap Start over to clear them.");
  $("form").prepend(n);
  setTimeout(() => n.remove(), 9000);
}
// Words carried in from search: say plainly that they were kept, since the first screen shows no law yet.
// Built with textContent only: the words are the person's own and are never treated as markup.
function saidNote(said, added) {
  const n = document.createElement("p");
  n.className = "callout amber kept";
  const q = document.createElement("q"); q.className = "notranslate"; q.textContent = said.slice(0, 80) + (said.length > 80 ? "…" : ""); // the person's words never go to page translation
  n.append(`${t("Your words are kept in What happened:")} `, q, `. ${added ? t("Added below what you wrote before. Remove anything that is not part of this case.") + " " : ""}${t("Answer the questions to see the laws.")}`);
  $("form").prepend(n);
  $("form").addEventListener("change", () => n.remove(), { once: true });
}

// ---------- Setup ----------
async function init() {
  initSos(); // first, so SOS works before the packs arrive, or if the network drops
  try {
    // All packs download at the same time (one after another took seconds on a slow phone).
    // The app directory only adds suggestions; Report works without it.
    const [main, apps, directory] = await Promise.all([
      loadPack("packs/report/india.json"),
      Promise.all(PLATFORM_IDS.map((id) => loadPack(`packs/platforms/${id}.json`))),
      loadPack("packs/directory/india.json").catch(() => null),
    ]);
    pack = main;
    PLATFORM_IDS.forEach((id, i) => { platforms[id] = apps[i]; });
    dir = directory;
  } catch (e) {
    return showError(t("No internet right now. In danger, tap SOS. Lost money, tap Cyber fraud."));
  }

  if (dir) {
    $("apps-list").innerHTML = dir.apps.map((a) => `<option value="${esc(a.name)}"></option>`).join("");
    $("paid-q").textContent = dir.paid_question;
  }
  $("places").innerHTML = pack.places.map((p) => `
    <label class="tile"><input type="radio" name="place" value="${esc(p.id)}">
      <span class="ico" aria-hidden="true">${icon(p.id === "in_person" ? "person" : "phone")}</span>
      <strong>${esc(p.label)}</strong><span class="muted">${esc(p.hint)}</span></label>`).join("");

  const groups = {};
  for (const id of PLATFORM_IDS) (groups[platforms[id].category] ||= []).push(platforms[id]);
  $("platform").innerHTML = `<option value="">Choose an app or website…</option>` +
    Object.entries(groups).map(([g, list]) => `<optgroup label="${esc(g)}">${list.map((p) => `<option value="${p.id}">${esc(p.short_name)}</option>`).join("")}</optgroup>`).join("") +
    `<optgroup label="Not listed"><option value="other">Another app or website</option></optgroup>`;

  const ICONS = { sexual: "hand", physical: "bolt", verbal: "megaphone", online: "at", other: "dots" };
  $("types").innerHTML = pack.types.map((t) => `
    <label class="tile"><input type="checkbox" name="type" value="${esc(t.id)}">
      <span class="ico" aria-hidden="true">${icon(ICONS[t.id] || "dots")}</span>
      <strong>${esc(t.label)}</strong><span class="muted">${esc(t.hint)}</span></label>`).join("");

  // Who it happened to: one choice; a group lists who it includes; LGBTQ+ can be added to any.
  $("victims").innerHTML = pack.victims.filter((v) => !v.extra).map((v) => `
    <label class="chip"><input type="radio" name="who" value="${esc(v.id)}"> ${esc(v.label)}</label>`).join("");
  $("group").innerHTML = pack.victims.filter((v) => v.group_label).map((v) => `
    <label class="chip"><input type="checkbox" name="grp" value="${esc(v.id)}"> ${esc(v.group_label)}</label>`).join("");
  $("victim-extra").innerHTML = pack.victims.filter((v) => v.extra).map((v) => `
    <label class="chip"><input type="checkbox" name="vextra" value="${esc(v.id)}"> ${esc(v.label)}</label>`).join("");

  $("questions").innerHTML = pack.questions.map((q) => `
    <label class="toggle"${q.only_if ? ` data-only-if="${esc(q.only_if)}" hidden` : ""}>
      <input type="checkbox" name="q" value="${esc(q.id)}"><span class="switch" aria-hidden="true"></span><span>${esc(q.text)}</span></label>`).join("");

  $("example").innerHTML += EXAMPLES.map((x) => `<option value="${x.id}">${esc(x.label)}</option>`).join("");
  $("step-nav").innerHTML = STEPS.map((s, i) => `<li><button type="button" data-go="${i + 1}"><span class="dot">${i + 1}</span><span class="lbl">${s}</span></button></li>`).join("");
  $("pack-review").textContent = `Rules: ${pack.name}, version ${pack.version}${pack.status === "verified" ? ", verified" : ""}. ${reviewLabel(pack)}.`;

  // Any change anywhere refreshes the dependent parts and the live law panel.
  $("form").addEventListener("change", refresh);
  let typing;
  $("form").addEventListener("input", (e) => {
    if (e.target.id === "maps-link") readMapsLink();
    if (e.target.id === "d-what" || e.target.id === "other-text") { clearTimeout(typing); typing = setTimeout(renderLive, 350); }
    if (e.target.id === "app-name") { clearTimeout(typing); typing = setTimeout(refresh, 250); }
  });
  for (const id of ["text-hints", "live-hints"]) $(id).addEventListener("click", (e) => {
    const b = e.target.closest("[data-facts]");
    if (b) addFacts(b.dataset.facts.split(" "));
  });
  // The step bar can go back freely, but going forward checks each step on the way,
  // so the required answers can't be skipped by tapping a later step.
  $("step-nav").addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (!b) return;
    const to = Number(b.dataset.go);
    for (let k = step; k < to; k++) if (!validate(k)) { if (k !== step) goTo(k), validate(k); return; }
    goTo(to);
  });
  $("next").addEventListener("click", () => validate(step) && goTo(step + 1));
  $("back").addEventListener("click", () => goTo(step - 1));
  $("locate").addEventListener("click", locate);
  $("proof-list").addEventListener("change", (e) => {
    const c = e.target.closest("[data-proof]");
    if (!c) return;
    c.checked ? proofTicks.add(c.dataset.proof) : proofTicks.delete(c.dataset.proof);
    renderProof();
  });
  $("proof-list").addEventListener("click", (e) => {
    const y = e.target.closest("[data-ask-yes]");
    if (!y) return;
    goTo(4);
    setTimeout(() => { const f = $("d-ticket"); f.scrollIntoView({ behavior: "smooth", block: "center" }); f.focus({ preventScroll: true }); }, 350);
  });
  $("out").addEventListener("click", (e) => {
    if (!e.target.closest("[data-goto-proof]")) return;
    $("result").hidden = true;
    $("form").hidden = false;
    goTo(5);
  });
  $("places-list").innerHTML = PLACES.map(([n, st]) => `<option value="${esc(n)}, ${esc(st)}"></option>`).join("");
  $("d-city").addEventListener("change", cityPicked);
  $("questions").addEventListener("change", (e) => {
    const t = e.target;
    if (t.name === "q" && t.checked && URGENT[t.value]) showAlert(t.value);
  });
  $("alert-close").addEventListener("click", () => $("alert-dialog").close());
  $("example").addEventListener("change", () => $("example").value && loadExample($("example").value));
  $("clear-all").addEventListener("click", () => { draft?.clear(); history.replaceState(null, "", location.pathname); location.reload(); });
  $("edit").addEventListener("click", () => { $("result").hidden = true; $("form").hidden = false; goTo(6); });
  if (matchMedia("(max-width: 820px)").matches) $("live-box").open = false;
  goTo(1, false); // opening the page keeps the title in view
  refresh();
  // Links such as report.html#example=uber-driver open a sample case (used by the home page demo).
  const fromLink = new URLSearchParams(location.hash.slice(1)).get("example");
  if (fromLink && EXAMPLES.some((e) => e.id === fromLink)) { $("example").value = fromLink; loadExample(fromLink); }
  // A link from search such as report.html#said=he%20slapped%20me carries the person's own words. They go into
  // "What happened, in your own words", and the laws they point to show at once. The words stay on the phone.
  // They are read and cleared from the address here, and added below, after this visit's answers are back,
  // so a second search never loses its words to the first one.
  const readSaid = () => { const w = (new URLSearchParams(location.hash.slice(1)).get("said") || "").slice(0, 300).trim(); if (w) history.replaceState(null, "", location.pathname + location.search); return w; };
  const said = readSaid();
  // Links from search such as report.html#app=uber (or #app=other&name=Dunzo) start a report about that app.
  const appLink = (h) => {
    const p = new URLSearchParams(h.slice(1)), id = p.get("app");
    if (!id) return false;
    const radio = document.querySelector('input[name="place"][value="app"]');
    if (!radio) return false;
    radio.checked = true;
    // "other" is in the list too, but it means "an app Haq doesn't know", so its name comes from the link.
    const known = id !== "other" && [...$("platform").options].some((o) => o.value === id);
    $("platform").value = known ? id : "other";
    if (!known) $("app-name").value = (p.get("name") || "").slice(0, 80);
    refresh();
    goTo(1, false);
    return true;
  };
  // Answers are kept for this visit, so a reload or an app update loses nothing.
  draft = keepDraft($("form"), "haq.draft.report");
  if (!fromLink) {
    const d = draft.restore();
    if (d) {
      (d.proof || []).forEach((x) => proofTicks.add(x));
      refresh();
      goTo(Math.min(Math.max(d.step || 1, 1), STEPS.length));
      keptNote();
    }
    const wanted = new URLSearchParams(location.hash.slice(1)).get("app");
    if (wanted && (!d || wanted !== $("platform").value)) appLink(location.hash);
  }
  const saveNow = () => draft.save({ step, proof: [...proofTicks] });
  const takeSaid = (said) => {
    if (!said) return;
    const cur = $("d-what").value.trim();
    if (!cur.includes(said)) $("d-what").value = cur ? `${cur}\n${said}` : said;
    saveNow(); renderHints(); document.querySelector("p.kept")?.remove(); saidNote(said, !!cur && !cur.includes(said));
    if (!$("live-hints").hidden) { $("live-box").open = true; $("live-box").scrollIntoView({ block: "nearest" }); }
  };
  takeSaid(said);
  $("form").addEventListener("input", saveNow);
  $("form").addEventListener("change", saveNow);
  addEventListener("hashchange", () => {
    const w = readSaid(); if (w) { takeSaid(w); return; } // search used while already on Report
    const id = new URLSearchParams(location.hash.slice(1)).get("example");
    if (id && EXAMPLES.some((e) => e.id === id)) { $("example").value = id; loadExample(id); }
    else if (new URLSearchParams(location.hash.slice(1)).get("app") !== $("platform").value) appLink(location.hash);
  });
}

// ---------- Reading the form ----------
const checked = (name) => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map((i) => i.value);
const place = () => checked("place")[0] || null;
const platformId = () => (place() === "app" ? $("platform").value : "");
// "Another app": a typed name found in the directory, or one answer about payment.
const otherApp = () => directoryPlatform(dir, $("app-name").value, checked("paid")[0] || null);
const platform = () => {
  if (platformId() !== "other") return platforms[platformId()] || null;
  const r = otherApp();
  return r ? (r.pack ? platforms[r.pack] || null : r.platform) : null;
};
const service = () => checked("service")[0] || null;
const answers = () => Object.fromEntries([...document.querySelectorAll('input[name="q"]')].map((c) => [c.value, c.checked && !c.closest("[data-only-if][hidden]")]));
const victims = () => victimsFrom(checked("who")[0], checked("who")[0] === "group" ? checked("grp") : [], checked("vextra").includes("lgbtq"));
const input = () => ({ place: place(), types: checked("type"), victims: victims(), answers: answers(), platform: platform() });

function refresh() {
  const p = place(), plat = platform();
  $("platform-wrap").hidden = p !== "app";
  $("location-wrap").hidden = !(p === "in_person" || (plat && plat.in_person));
  $("other-wrap").hidden = !checked("type").includes("other");
  $("group-wrap").hidden = checked("who")[0] !== "group";
  $("age-wrap").hidden = !victims().includes("child");
  $("app-name-wrap").hidden = platformId() !== "other";
  renderAppMatch();
  document.querySelectorAll("[data-only-if]").forEach((el) => { el.hidden = !document.querySelector(`input[name="q"][value="${el.dataset.onlyIf}"]`).checked; });
  updateUrgent();
  $("lawyer-wrap").hidden = checked("reviewer")[0] !== "lawyer";
  renderPlatformCard(plat);
  renderLive();
  // Show the sample for the chosen kind of abuse in the "what happened" box.
  const first = pack.types.find((t) => checked("type").includes(t.id));
  $("d-what").placeholder = `Example: ${first ? first.sample : pack.types[0].sample}`;
  $("other-text").placeholder = `Example: ${pack.types.find((t) => t.id === "other").sample}`;
}

// What Haq found for the app name the person typed.
const ADD_APP = "https://abhisek-goswami.com/haq/roadmap/#request";
function renderAppMatch() {
  const name = $("app-name").value.trim();
  const show = platformId() === "other" && Boolean(name) && Boolean(dir);
  const entry = show ? findApp(dir, name) : null;
  $("paid-wrap").hidden = !show || Boolean(entry);
  $("paid-unsure").hidden = true; // the message above now says the same thing
  // The step-by-step guide helps with any app that has no full Haq pack.
  $("any-app-guide").hidden = platformId() !== "other" || Boolean(entry && entry.pack);
  const add = `<a href="${esc(ADD_APP)}" target="_blank" rel="noopener noreferrer">${t(entry ? "Ask for full steps for this app" : "Ask for this app to be added")}</a>`;
  let html = "";
  if (entry && entry.pack) html = `${icon("check")}<span>${t("Haq has full steps for this app.")}</span>`;
  else if (entry) html = `${icon("check")}<span>${t("Found in Haq's list of apps.")}</span> ${add}`;
  else if (show) {
    const paid = checked("paid")[0];
    const said = paid === "yes" ? "Got it: a paid service. Haq will show the app's grievance officer first, then the National Consumer Helpline."
      : paid === "no" ? "Got it: a free app. Haq will show the app's grievance officer, then the Grievance Appellate Committee and cyber crime."
      : paid === "unsure" ? "Not sure is fine. Haq will show the general route, and you can change your answer at any time."
      : "Haq doesn't know this app yet. Answer one question so it can show the right route.";
    html = `<span>${t(said)}</span> ${add}`;
  }
  $("app-match").innerHTML = html;
  $("app-match").hidden = !html;
}

// Choosing a platform shows its rules, grievance officer and deadlines at once.
const OTHER_APP = "Haq will show the general route. Look for the app's report option and its grievance officer for India.";
const OTHER_APP_T = {
  hi: { [OTHER_APP]: "Haq सामान्य रास्ता दिखाएगा। ऐप में रिपोर्ट करने का विकल्प और भारत के लिए उसके शिकायत अधिकारी को खोजें।" },
  bn: { [OTHER_APP]: "Haq সাধারণ পথটি দেখাবে। অ্যাপে রিপোর্ট করার বিকল্প আর ভারতের জন্য তার অভিযোগ অফিসারকে খুঁজুন।" },
  es: { [OTHER_APP]: "Haq mostrará la ruta general. Busca en la app la opción para denunciar y su responsable de quejas para la India." },
  fr: { [OTHER_APP]: "Haq montrera le parcours général. Cherchez dans l'appli l'option de signalement et son responsable des réclamations pour l'Inde." },
  de: { [OTHER_APP]: "Haq zeigt den allgemeinen Weg. Such in der App nach der Meldefunktion und nach ihrem Beschwerdebeauftragten für Indien." },
  mr: { [OTHER_APP]: "Haq सर्वसाधारण मार्ग दाखवेल. ॲपचा तक्रार पर्याय आणि भारतासाठीचा त्याचा तक्रार अधिकारी शोधा." },
  ur: { [OTHER_APP]: "Haq عام راستہ دکھائے گا۔ ایپ کا رپورٹ آپشن اور بھارت کے لیے اس کا شکایتی افسر ڈھونڈیں۔" },
  te: { [OTHER_APP]: "Haq సాధారణ మార్గాన్ని చూపిస్తుంది. యాప్‌లో రిపోర్ట్ ఆప్షన్ కోసం, భారతదేశం కోసం దాని ఫిర్యాదుల అధికారి కోసం చూడండి." },
  ta: { [OTHER_APP]: "Haq பொதுவான வழியைக் காட்டும். ஆப்பின் புகார் வசதியையும் இந்தியாவுக்கான அதன் குறைதீர்ப்பு அதிகாரியையும் தேடுங்கள்." },
  ml: { [OTHER_APP]: "Haq പൊതുവായ വഴി കാണിക്കും. ആപ്പിന്റെ റിപ്പോർട്ട് ഓപ്ഷനും ഇന്ത്യയ്ക്കായുള്ള അതിന്റെ പരാതി പരിഹാര ഓഫീസറെയും നോക്കുക." },
  kn: { [OTHER_APP]: "Haq ಸಾಮಾನ್ಯ ದಾರಿಯನ್ನು ತೋರಿಸುತ್ತದೆ. ಆ್ಯಪ್‌ನ ವರದಿ ಆಯ್ಕೆ ಮತ್ತು ಭಾರತಕ್ಕಾಗಿ ಅದರ ಕುಂದುಕೊರತೆ ಅಧಿಕಾರಿಯನ್ನು ಹುಡುಕಿ." },
};
function renderPlatformCard(plat) {
  const id = platformId();
  if (!plat) {
    $("platform-card").innerHTML = id === "other" ? `<p class="muted">${esc(t(OTHER_APP, OTHER_APP_T))}</p>` : "";
    $("services-wrap").hidden = true;
    return;
  }
  const svcBefore = service();
  const services = plat.services;
  $("services-wrap").hidden = !services;
  if (services && $("services").dataset.for !== plat.id) {
    $("services").dataset.for = plat.id;
    $("services").innerHTML = Object.entries(services).map(([sid, s], i) => `
      <label class="chip"><input type="radio" name="service" value="${esc(sid)}"${i === 0 ? " checked" : ""}> ${esc(s.label)}</label>`).join("");
  } else if (!services) { $("services").innerHTML = ""; delete $("services").dataset.for; }
  if (svcBefore && services?.[svcBefore]) document.querySelector(`input[name="service"][value="${svcBefore}"]`).checked = true;

  const svc = services ? services[service()] : null;
  const g = (svc && svc.grievance) || plat.grievance;
  const worker = Boolean(svc && svc.worker);
  $("services-q").textContent = plat.services_question || "Which service?";
  const law = worker ? "" : plat.intermediary ? "By law (IT Rules 2021), the app's grievance officer must resolve your complaint within 7 days" : plat.ecommerce ? "By law (E-Commerce Rules 2020), the app's grievance officer must resolve your complaint within one month" : "";
  $("platform-card").innerHTML = `
    <div class="pc-head"><strong>${esc(plat.name)}</strong> <span class="pill">${esc(plat.category)}</span>${law ? ` <span class="pill soft">${esc(law)}</span>` : ""}</div>
    ${svc && svc.available === false ? `<p class="notice svc">${esc(svc.note)}</p>` : `
    ${plat.rules.length ? `<ul class="pc-rules">${plat.rules.map((r) => `<li>${esc(r.title)}</li>`).join("")}</ul>` : ""}
    <p class="muted small">Grievance officer: ${g.email ? esc(g.email) : g.url ? "official complaint form" : t("find it in the app's Help or Legal pages")} · ${esc(reviewLabel(plat))}</p>
    <p class="muted small gloss">${esc(t("A grievance officer is the person an app must name in India to handle complaints, within a deadline set by law."))}</p>`}`;
}

function renderLive() {
  if (!pack) return;
  // An answer added from the person's own words counts too, even before a kind of abuse is ticked.
  const laws = checked("type").length || Object.values(answers()).some(Boolean) ? lawsFor(pack, input()) : [];
  $("live-count").textContent = laws.length;
  $("live-laws").innerHTML = laws.length
    ? laws.map((l) => `<li class="pop"><strong>${esc(l.ref)}</strong>${l.old ? ` <span class="muted">(${esc(l.old)})</span>` : ""}<br>${esc(l.title)}</li>`).join("")
    : `<li class="muted">Choose what happened to see the laws.</li>`;
  renderHints();
}

// Words the person typed can point to answers they haven't given yet. Haq shows
// the laws those answers would bring in; nothing changes until they tap Add.
function factLabel(f) {
  const [kind, id] = f.split(":");
  if (kind === "type") return pack.types.find((x) => x.id === id)?.label || id;
  return pack.questions.find((x) => x.id === id)?.text || id;
}
let lastHints = null;
function renderHints() {
  const text = [$("d-what").value, checked("type").includes("other") ? $("other-text").value : "", proofText].join(" ");
  const list = textSuggestions(pack, input(), text);
  const html = list.length ? `<p class="small"><strong>${t(proofText ? "From what you wrote and your proof" : "From what you wrote")}</strong> <span class="muted">${t("Add an answer only if it is true.")}</span></p>
    <ul>${list.map((h) => `<li><p><span class="notranslate said">“${h.words.slice(0, 2).map(esc).join("”, “")}”</span> ${icon("next")} <span>${esc(factLabel(h.facts[h.facts.length - 1]))}</span></p>
      <p class="small">${h.laws.map((l) => `<strong>${esc(l.ref)}</strong> <span>${esc(l.title)}</span>`).join("<br>")}</p>
      <button type="button" class="btn ghost small" data-facts="${esc(h.facts.join(" "))}">${t("Yes, add this answer")}</button></li>`).join("")}</ul>` : "";
  // No law is certain yet, but the person's words point to some: say "2 possible", not "0".
  const possible = new Set(list.flatMap((h) => h.laws.map((l) => l.ref))).size;
  if (possible && $("live-count").textContent === "0") $("live-count").textContent = t("{n} possible").replace("{n}", possible);
  // Redraw only when something changed, so a tap on Add is not lost when the
  // text box loses focus and the form refreshes.
  if (html === lastHints) return;
  lastHints = html;
  for (const id of ["text-hints", "live-hints"]) { $(id).innerHTML = html; $(id).hidden = !html; }
}
function addFacts(facts) {
  for (const f of facts) {
    const [kind, id] = f.split(":");
    const box = document.querySelector(`input[name="${kind === "type" ? "type" : "q"}"][value="${CSS.escape(id)}"]`);
    if (box && !box.checked) {
      box.checked = true;
      if (kind === "q" && URGENT[id]) showAlert(id);
    }
  }
  $("form").dispatchEvent(new Event("change")); // same as a tap on the box: refreshes, and keeps the answer in this visit's draft
  // The tapped button is gone now: keep keyboard and screen-reader focus in the box, on the next answer or its title.
  ($("live-box").open && $("live-hints").querySelector("button[data-facts]") || $("text-hints").querySelector("button[data-facts]") || $("live-box").querySelector("summary")).focus();
}

// ---------- Steps ----------
function goTo(n, scroll = true) {
  step = Math.min(Math.max(n, 1), STEPS.length);
  document.querySelectorAll(".step").forEach((s) => { s.hidden = Number(s.dataset.step) !== step; });
  document.querySelectorAll("#step-nav li").forEach((li, i) => {
    li.className = i + 1 === step ? "current" : i + 1 < step ? "done" : "";
    const b = li.querySelector("button");
    if (i + 1 === step) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
  });
  $("progress-bar").style.width = `${((step - 1) / (STEPS.length - 1)) * 100}%`;
  $("back").disabled = step === 1;
  $("next").hidden = step === STEPS.length;
  $("go").hidden = step !== STEPS.length;
  // Shortcut once the essentials are in: where it happened and what happened.
  $("quick").hidden = step < 2 || step === STEPS.length;
  if (step === 5) renderProof();
  draft?.save({ step, proof: [...proofTicks] });
  if (step === STEPS.length) renderSummary();
  $("error").hidden = true;
  homeError();
  if (scroll) $("form").scrollIntoView({ behavior: "smooth", block: "start" });
}

// Only where it happened, the app, what happened and the review are required;
// everything else stays optional and can be changed from the Review step.
// A missing answer is pointed out next to it: the page scrolls to it,
// outlines it and moves focus there.
function validate(n) {
  const fail = (m, el) => {
    showError(m);
    if (el) {
      el.classList.add("ask-here");
      // The message sits right above the question, so it is on screen with the outline.
      el.before($("error"));
      $("error").scrollIntoView({ behavior: "smooth", block: "center" });
      el.querySelector("input,select,textarea")?.focus({ preventScroll: true });
      const clear = () => { el.classList.remove("ask-here"); $("error").hidden = true; homeError(); };
      el.addEventListener("change", clear, { once: true });
      el.addEventListener("input", clear, { once: true });
    }
    return false;
  };
  if (n === 1 && !place()) return fail("Choose where it happened.", $("places"));
  if (n === 1 && place() === "app" && !$("platform").value) return fail("Choose the app or website.", $("platform").closest("label") || $("platform"));
  if (n === 1 && platformId() === "other" && !$("app-name").value.trim()) return fail("Type the name of the app or website.", $("app-name").closest("label") || $("app-name"));
  if (n === 2 && !checked("type").length) return fail("Choose at least one thing that happened.", $("types"));
  if (n === 2 && checked("type").includes("other") && !$("other-text").value.trim()) return fail("Describe what happened in a few words.", $("other-text").closest("label") || $("other-text"));
  // Review: both answers the complaints need are pointed out at once, not one after the other.
  if (n === 6) {
    const missing = [];
    if (!checked("reviewer").length) missing.push(["Choose who reviewed it.", document.querySelector('input[name="reviewer"]')?.closest(".chips,fieldset,div")]);
    if (!$("confirm").checked) missing.push(["Confirm that the details are true to the best of your knowledge.", $("confirm").closest("label")]);
    if (missing.length) {
      for (const [, el] of missing.slice(1)) {
        el?.classList.add("ask-here");
        const clear = () => el.classList.remove("ask-here");
        el?.addEventListener("change", clear, { once: true });
      }
      fail(missing[0][0], missing[0][1]);
      if (missing.length > 1) {
        // One line per missing answer, each its own text so it is translated.
        $("error").replaceChildren(...missing.map(([m]) => Object.assign(document.createElement("span"), { textContent: m, className: "err-line" })));
      }
      return false;
    }
  }
  return true;
}

function renderSummary() {
  const plat = platform();
  const typeLabels = pack.types.filter((t) => checked("type").includes(t.id)).map((t) => t.label);
  const yes = pack.questions.filter((q) => answers()[q.id]).map((q) => q.text);
  const row = (k, v, n) => (v ? `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd><button type="button" class="edit" data-edit="${n}" aria-label="${esc(t("Edit"))}: ${esc(k)}">${esc(t("Edit"))}</button></div>` : "");
  $("summary").innerHTML = `<dl>
    ${row("Where", place() === "app" ? (plat ? plat.short_name : $("app-name").value || "Another app or website") + (plat?.services ? ` · ${t(plat.services[service()]?.label || "")}` : "") : "In person", 1)}
    ${row("Location", [[$("d-place").value, $("d-city").value].filter(Boolean).join(", "), coords && locationText(coords)].filter(Boolean).join(" · "), 1)}
    ${row("What happened", typeLabels.join(", "), 2)}
    ${row("The person is", affectedText(t), 3)}
    ${row("Confirmed", yes.join(" · "), 3)}
    ${row("Files", files.length ? `${files.length} added` : "", 5)}
  </dl><button type="button" class="btn ghost small" data-go-step="1">${t("Edit answers")}</button>
  ${strongerHtml()}`;
  $("summary").querySelector("[data-go-step]").addEventListener("click", () => goTo(1));
  $("summary").querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => goTo(Number(b.dataset.edit))));
  $("summary").querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => {
    const [n, id] = b.dataset.add.split(":");
    goTo(Number(n));
    setTimeout(() => { const f = $(id); f?.scrollIntoView({ behavior: "smooth", block: "center" }); (f?.matches("input,select,textarea") ? f : f?.querySelector("input,select,textarea"))?.focus({ preventScroll: true }); }, 350);
  }));
}

// Optional details that make a complaint stronger. Never required: people often
// don't know them, and the police can't refuse a complaint without them.
function strongerHtml() {
  const v = (id) => ($(id)?.value || "").trim();
  const real = (x) => x && !PLACEHOLDER.test(x);
  const miss = [
    !checked("who").length && ["Who it happened to", "3:victims"],
    !v("d-date") && ["When it happened", "4:d-date"],
    !(v("d-place") || v("d-city") || coords) && place() !== "app" && ["Where exactly", "1:d-city"],
    !v("d-other") && ["Who did it, as far as you know", "4:d-other"],
    !real(v("d-name")) && ["Your name", "4:d-name"],
    !real(v("d-contact")) && ["How to reach you", "4:d-contact"],
  ].filter(Boolean);
  if (!miss.length) return "";
  return `<div class="stronger"><p><strong>${esc(t("Your complaint will be stronger with:"))}</strong> <span class="muted">${esc(t("All optional. Add what you know, or skip."))}</span></p>
    <div class="chips">${miss.map(([label, go]) => `<button type="button" class="chip add" data-add="${go}">+ ${esc(t(label))}</button>`).join("")}</div></div>`;
}

// "A group of people: women, children (a mother and two daughters)" for the summary and the complaints.
function affectedText(tr) {
  return whoText(pack, victims(), $("affected").value.trim(), tr);
}

// ---------- Location ----------
// Everything here runs on the device: the browser's own GPS, and a built-in
// list of places. Nothing is looked up online.
let watchId = null, watchTimer = null, best = null;

function setCoords(c, source) {
  coords = c;
  $("coords").innerHTML = c && c.method !== "gps"
    ? `${icon("pin")} ${c.lat.toFixed(6)}, ${c.lng.toFixed(6)} <span class="muted">(${esc(source)})</span> · ${link(mapsLink(c), "Open in Google Maps")}`
    : "";
  if (!c || c.method !== "gps") $("loc-record").hidden = true;
}

const km = (a, b) => {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
function nearestPlace(c) {
  let bestP = null, d = Infinity;
  for (const [n, st, lat, lng] of PLACES) { const x = km(c, { lat, lng }); if (x < d) { d = x; bestP = { name: n, state: st, km: x }; } }
  return bestP;
}

function cityPicked() {
  const v = $("d-city").value.trim().toLowerCase();
  const hit = PLACES.find(([n, st]) => `${n}, ${st}`.toLowerCase() === v || n.toLowerCase() === v);
  if (!hit || (coords && (coords.method === "gps" || coords.method === "link"))) return;
  setCoords({ lat: hit[2], lng: hit[3], method: "city" }, `approximate centre of ${hit[0]}; use your live location or a Maps link for the exact spot`);
}

async function renderRecord(c) {
  const near = nearestPlace(c);
  if (near && near.km < 40 && !$("d-city").value) $("d-city").value = `${near.name}, ${near.state}`;
  const when = new Date(c.capturedAt);
  const canonical = JSON.stringify({ lat: c.lat, lng: c.lng, accuracy_m: Math.round(c.accuracy), captured_at: c.capturedAt, method: "device GPS" });
  c.fingerprint = await sha256(new TextEncoder().encode(canonical));
  if (coords !== c) return;
  $("loc-record").innerHTML = `
    <p class="lr-head">${icon("pin")} <strong>Location record</strong> <span class="pill soft">device GPS</span></p>
    <dl>
      <dt>Position</dt><dd>${c.lat.toFixed(6)}, ${c.lng.toFixed(6)} · ${link(mapsLink(c), "Open in Google Maps")}</dd>
      <dt>Accuracy</dt><dd>about ${Math.round(c.accuracy)} m${c.altitude != null ? ` · altitude ${Math.round(c.altitude)} m` : ""}</dd>
      <dt>Recorded</dt><dd>${esc(when.toLocaleString())} <span class="muted">(${esc(c.capturedAt)})</span></dd>
      ${near ? `<dt>Near</dt><dd>${esc(near.name)}, ${esc(near.state)} <span class="muted">(${near.km < 1 ? "under 1" : Math.round(near.km)} km from the town centre)</span></dd>` : ""}
      <dt>Fingerprint</dt><dd><code>${esc(c.fingerprint)}</code></dd>
    </dl>
    <p class="muted small">The fingerprint lets you show later that this record was not changed. It goes into your complaints and evidence pack only if you send them.</p>`;
  $("loc-record").hidden = false;
}

function fromPosition(pos) {
  const c = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy, altitude: pos.coords.altitude, capturedAt: new Date(pos.timestamp || Date.now()).toISOString(), method: "gps" };
  setCoords(c);
  renderRecord(c);
}

function stopLocate() {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  clearTimeout(watchTimer);
  watchId = null;
  $("loc-meter").classList.remove("live");
  $("locate-label").textContent = best ? "Update live location" : "Use my live location";
  if (best) $("locate-msg").textContent = `Location recorded, accurate to about ${Math.round(best.coords.accuracy)} m.`;
}

function locate() {
  if (watchId !== null) return stopLocate();
  if (!navigator.geolocation) {
    $("loc-meter").hidden = false;
    $("locate-msg").textContent = "This browser can't share location. Type the town and landmark, or paste a Google Maps link.";
    return;
  }
  best = null;
  $("loc-meter").hidden = false;
  $("loc-meter").classList.add("live");
  $("locate-label").textContent = "Stop";
  $("locate-msg").textContent = "Finding you… allow location if your phone asks.";
  watchId = navigator.geolocation.watchPosition(
    (pos) => {
      if (!best || pos.coords.accuracy < best.coords.accuracy) { best = pos; fromPosition(pos); }
      $("locate-msg").textContent = `Live: accurate to about ${Math.round(best.coords.accuracy)} m${best.coords.accuracy > 15 ? ", improving…" : ""}`;
      if (best.coords.accuracy <= 15) stopLocate();
    },
    () => { stopLocate(); if (!best) $("locate-msg").textContent = "Location was not shared. Type the town and landmark, or paste a Google Maps link."; },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
  );
  watchTimer = setTimeout(stopLocate, 25000);
}

// ---------- SOS: "it's happening right now" ----------
// Every action waits for the person's tap: location only after "Yes, use my
// location", and calls and messages open the phone's own dialler or app with
// everything ready, so the person decides whether to call or send.
const SOS_KEY = "haq.sos.contact";
let sosWatch = null, sosBest = null;

function sosStore(get, value) {
  try {
    if (get) return JSON.parse(localStorage.getItem(SOS_KEY) || "null");
    if (value) localStorage.setItem(SOS_KEY, JSON.stringify(value)); else localStorage.removeItem(SOS_KEY);
  } catch { return null; }
}

function sosLinks() {
  const name = $("sos-name").value.trim();
  const raw = $("sos-phone").value.trim();
  const digits = raw.replace(/[^\d+]/g, "");
  const intl = digits.replace(/^\+/, "").replace(/^0/, "");
  const wa = intl.length === 10 ? `91${intl}` : intl;
  const c = sosBest ? fromPos(sosBest) : coords && coords.method === "gps" ? coords : null;
  const msg = sosMessage(c, name, currentLang());
  $("sos-msg").textContent = msg;
  const ok = digits.replace(/\D/g, "").length >= 6;
  const set = (id, href) => { const a = $(id); if (ok) { a.href = href; a.removeAttribute("aria-disabled"); } else { a.removeAttribute("href"); a.setAttribute("aria-disabled", "true"); } };
  set("sos-call-c", `tel:${digits}`);
  set("sos-sms", `sms:${digits}?&body=${encodeURIComponent(msg)}`);
  set("sos-wa", `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`);
  $("sos-call-c").lastChild.textContent = ` ${t("Call")}${name ? ` ${name}` : ""}`;
  if ($("sos-remember").checked && ok) sosStore(false, { name, phone: raw });
}

const fromPos = (pos) => ({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy, altitude: pos.coords.altitude, capturedAt: new Date(pos.timestamp || Date.now()).toISOString(), method: "gps" });

function sosLocate() {
  const out = $("sos-loc-out");
  out.hidden = false;
  if (!navigator.geolocation) { out.innerHTML = "<p>This phone can't share location here. Tell the operator the nearest landmark.</p>"; return; }
  out.innerHTML = '<p class="sos-live"><span class="loc-pulse" aria-hidden="true"></span> Finding you… allow location if your phone asks.</p>';
  $("sos-loc-go").hidden = true;
  sosWatch = navigator.geolocation.watchPosition((pos) => {
    if (!sosBest || pos.coords.accuracy <= sosBest.coords.accuracy || Date.now() - sosBest.timestamp > 15000) sosBest = pos;
    const c = fromPos(sosBest);
    const near = nearestPlace(c);
    out.innerHTML = `<p class="sos-live"><span class="loc-pulse" aria-hidden="true"></span> Live, accurate to about ${Math.round(c.accuracy)} m</p>
      <p class="sos-coords">${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}</p>
      <p class="muted small">${near && near.km < 40 ? `Near ${esc(near.name)}, ${esc(near.state)} · ` : ""}${link(mapsLink(c), "Open in Google Maps")} · Read these numbers to the 112 operator if they ask.</p>`;
    setCoords(c);
    renderRecord(c);
    sosLinks();
  }, () => { out.innerHTML = "<p>Location was not shared. Tell the operator the nearest landmark, shop or road.</p>"; $("sos-loc-go").hidden = false; },
  { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
}

function sosStop() {
  if (sosWatch !== null) navigator.geolocation.clearWatch(sosWatch);
  sosWatch = null;
}

function openSos() {
  const saved = sosStore(true);
  if (saved && !$("sos-phone").value) { $("sos-name").value = saved.name || ""; $("sos-phone").value = saved.phone || ""; $("sos-remember").checked = true; }
  sosLinks();
  const d = $("sos");
  if (!d.open) d.showModal();
}

function initSos() {
  $("sos-fir")?.addEventListener("click", () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    $("pack-print").innerHTML = firInformation({
      informant: { name: $("sos-me-name").value.trim(), phone: $("sos-me-phone").value.trim() },
      occurrence: { date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`, time: `${pad(now.getHours())}:${pad(now.getMinutes())} (when this was prepared)`, coords: sosBest ? fromPos(sosBest) : null },
      what: $("sos-what").value.trim(),
      womanSexual: $("sos-ws").checked,
    }, now, currentLang());
    window.print();
  });
  $("sos-open").addEventListener("click", () => (here() === "IN" ? openSos() : location.assign("sos/sos.html"))); // the sheet has India's numbers; Intelligent SOS knows every country's
  // One listener for every "Open SOS" link, also the red strip's, which is redrawn after load.
  document.addEventListener("click", (e) => { if (e.target.closest('a[href="#sos"]')) { e.preventDefault(); openSos(); } });
  $("sos-close").addEventListener("click", () => $("sos").close());
  $("sos").addEventListener("close", sosStop);
  $("sos-loc-go").addEventListener("click", sosLocate);
  ["sos-name", "sos-phone"].forEach((id) => $(id).addEventListener("input", sosLinks));
  $("sos-remember").addEventListener("change", () => { if (!$("sos-remember").checked) sosStore(false, null); sosLinks(); });
  document.querySelectorAll("#sos .sos-actions a").forEach((a) => a.addEventListener("click", (e) => { if (a.getAttribute("aria-disabled") === "true") { e.preventDefault(); $("sos-phone").focus(); } }));
  $("sos-share").addEventListener("click", async () => {
    sosLinks();
    const text = $("sos-msg").textContent;
    if (navigator.share) { try { await navigator.share({ text }); } catch {} }
    else { try { await navigator.clipboard.writeText(text); $("sos-share").lastChild.textContent = " Copied"; } catch {} }
  });
  $("sos-done").addEventListener("click", () => {
    $("sos").close();
    const inPerson = document.querySelector('input[name="place"][value="in_person"]');
    if (inPerson && !place()) { inPerson.checked = true; refresh(); }
    goTo(1);
    $("form").scrollIntoView({ behavior: "smooth" });
  });
  if (location.hash === "#sos") openSos();
  addEventListener("hashchange", () => { if (location.hash === "#sos" && !$("sos").open) openSos(); });
}

// ---------- Urgent help: shown the moment someone turns on danger or injury ----------
const URGENT = {
  in_danger: {
    title: "Get safe first",
    text: "If anyone is in danger right now, call <b>112</b>. It reaches police, ambulance and fire, free, at any time.",
    calls: [["112", "Emergency"], ["181", "Women helpline"], ["1098", "Child helpline"]],
    tip: "When you call, say exactly where you are. Your live location in Haq can help you read it out.",
    banner: "Someone may be in danger. Call 112 now.",
  },
  injury: {
    title: "Get medical help now",
    text: "If someone is hurt, call <b>108</b> for a free ambulance, or <b>112</b>.",
    calls: [["108", "Ambulance"], ["112", "Emergency"]],
    tip: "Ask the doctor for a medical report. It records the injuries and is strong evidence later.",
    banner: "Someone is injured. Call 108 for an ambulance.",
  },
};
URGENT.serious_injury = URGENT.injury;

function showAlert(kind) {
  // Once per case in a visit: restoring saved answers must not open it again on every page.
  try { if (sessionStorage.getItem(`haq.alert.${kind}`)) return; sessionStorage.setItem(`haq.alert.${kind}`, "1"); } catch { /* storage blocked: show it */ }
  const u = URGENT[kind];
  $("alert-body").innerHTML = `<p class="alert-icon" aria-hidden="true">${icon(kind === "in_danger" ? "siren" : "ambulance")}</p>
    <h2 id="alert-title">${u.title}</h2><p>${u.text}</p>
    <div class="alert-calls">${u.calls.map(([n, l], i) => `<a class="btn ${i === 0 ? "primary big" : "ghost"}" href="tel:${n}">${icon("call")}${l}: ${n}</a>`).join("")}</div>
    <p class="muted small">${u.tip}</p>`;
  const d = $("alert-dialog");
  if (!d.open) d.showModal();
}

function updateUrgent() {
  const on = checked("q").filter((q) => URGENT[q]);
  const kinds = [...new Set(on.map((q) => (q === "serious_injury" ? "injury" : q)))];
  $("urgent").hidden = !kinds.length;
  $("urgent").innerHTML = kinds.map((k) => `<p><strong>${icon(k === "in_danger" ? "siren" : "ambulance")} ${URGENT[k].banner}</strong> ${URGENT[k].calls.slice(0, 2).map(([n]) => `<a href="tel:${n}">Call ${n}</a>`).join(" · ")}</p>`).join("");
}

function readMapsLink() {
  const v = $("maps-link").value.trim();
  if (!v) return;
  const c = parseCoords(v);
  if (c) setCoords({ ...c, method: "link" }, "from the link");
  else $("coords").textContent = /goo\.gl|maps\.app/.test(v)
    ? "Short links can't be read offline. Open the link, then copy the full address from the browser, or use your current location."
    : "No coordinates found in that link.";
}

// ---------- Proof: what this situation needs, and how strong the case is ----------
// The checklist follows what happened (online, on an app, an injury, a child...).
// Items tick themselves when the person adds the matching file or detail, or
// they can tick "I have this". Nothing is required: it shows, it doesn't block.
const proofTicks = new Set();
const filled = (id, url) => {
  const v = ($(id)?.value || "").trim();
  if (!v || PLACEHOLDER.test(v)) return false;
  return url ? /(https?:\/\/|www\.|\.(com|in|me|net|org)\/)/i.test(v) : true;
};
function proofItems() {
  const tokens = tokensFor(input());
  return (pack.proof || []).filter((p) => !p.when || matches(p.when, tokens)).map((p) => {
    let auto = false;
    if (p.auto === "files") auto = files.length > 0;
    else if (p.auto?.startsWith("field:")) { const [, id, url] = p.auto.split(":"); auto = filled(id, url === "url"); }
    return { ...p, auto, done: auto || proofTicks.has(p.id) };
  });
}
// A shield, Haq's own shape, filling from the bottom as proof is added.
// 0 = needs more proof, 1 = getting stronger, 2 = strong. Missing key proof
// (screenshots for online harm) keeps it below strong, whatever the count.
function level(done, total, keyMissing) {
  const f = total ? done / total : 0;
  const l = f >= 0.67 ? 2 : f >= 0.34 ? 1 : 0;
  return keyMissing ? Math.min(l, 1) : l;
}
function shield(done, total, keyMissing) {
  const f = total ? done / total : 0;
  const tone = ["low", "mid", "good"][level(done, total, keyMissing)];
  const y = (60 - 52 * f).toFixed(1);
  return `<svg class="shield-meter ${tone}" viewBox="0 0 48 60" width="44" height="55" aria-hidden="true">
    <defs><clipPath id="shield-clip"><path d="M24 2 44 9v18c0 14-9 25-20 31C13 52 4 41 4 27V9z"/></clipPath></defs>
    <path d="M24 2 44 9v18c0 14-9 25-20 31C13 52 4 41 4 27V9z" class="s-bg"/>
    <rect x="0" y="${y}" width="48" height="60" class="s-fill" clip-path="url(#shield-clip)"/>
    <path d="M24 2 44 9v18c0 14-9 25-20 31C13 52 4 41 4 27V9z" class="s-edge"/></svg>`;
}
function strengthWord(done, total, keyMissing) {
  return [t("Needs more proof"), t("Getting stronger"), t("Strong")][level(done, total, keyMissing)];
}
// The checklist (step 5) and the summary with coloured callouts (results).
function caseHtml(results) {
  const items = proofItems();
  const done = items.filter((i) => i.done).length;
  const noScreens = items.some((i) => i.id === "screens" && !i.done) && (place() === "app" || checked("type").includes("online"));
  const head = `<div class="case-head">${shield(done, items.length, noScreens)}<div><b>${esc(t("Your case:"))} ${esc(strengthWord(done, items.length, noScreens))}</b>
    <span class="muted">${done} / ${items.length} ${esc(t("pieces of proof"))}</span></div></div>`;
  if (results) {
    const d = last?.details || {};
    const red = [];
    if (!String(d.date || "").trim()) red.push(t("No date yet. Some routes have time limits, so the date matters."));
    if (noScreens) red.push(t("No screenshots yet. Online abuse is hard to prove without them."));
    const green = items.filter((i) => !i.done).slice(0, 3).map((i) => t(i.text));
    return `<div class="case">${head}
      ${red.map((m) => `<p class="callout red"><b>${esc(t("Without this, your case may be weaker:"))}</b> ${esc(m)}</p>`).join("")}
      ${green.length ? `<div class="callout green"><b>${esc(t("Add this to make it stronger:"))}</b><ul>${green.map((g) => `<li>${esc(g)}</li>`).join("")}</ul><button type="button" class="btn ghost small" data-goto-proof>${esc(t("Add proof"))}</button></div>` : ""}
      <p class="callout amber">${esc(t("Keep the original files and the phone. Don't edit or crop them."))}</p></div>`;
  }
  const plat = platform();
  const howSteps = plat?.report?.steps || [...document.querySelectorAll("#any-app-guide li")].map((li) => li.textContent);
  return `<div class="case">${head}<ul class="proof">${items.map((i) => `<li class="${i.done ? "done" : ""}">
      <label><input type="checkbox" data-proof="${esc(i.id)}"${i.done ? " checked" : ""}${i.auto ? " disabled" : ""}> <span>${esc(t(i.text))}</span>${i.auto ? ` <small class="muted">${esc(t("added"))}</small>` : ""}</label>
      ${i.howto && !i.done ? `<div class="ask"><span>${esc(t("Did you already report it in the app?"))}</span>
        <button type="button" class="chip" data-ask-yes="${esc(i.id)}">${esc(t("Yes"))}</button>
        <details><summary class="chip">${esc(t("No, show me how"))}</summary><ol>${howSteps.map((x) => `<li>${esc(t(x))}</li>`).join("")}</ol>
        <p class="small muted">${esc(t("Then add the ticket number in step 4. It shows you gave the app a chance to act."))}</p></details></div>` : ""}</li>`).join("")}</ul></div>`;
}
function renderProof() {
  const box = $("proof-list");
  if (!box) return;
  box.innerHTML = caseHtml(false);
}

// ---------- Evidence files: fingerprint locally ----------
async function addFiles(list) {
  for (const f of list) {
    const hash = await sha256(await f.arrayBuffer());
    files.push({ file: f, name: f.name, type: f.type || "unknown", size: f.size, modified: new Date(f.lastModified), added: new Date(), sha256: hash, url: f.type.startsWith("image/") ? URL.createObjectURL(f) : null });
  }
  renderFiles();
  renderProof();
}
$("files").addEventListener("change", async (e) => { await addFiles(e.target.files); e.target.value = "";
});

// Proof words: one tap reads the pictures and PDFs already added, on this device (the same reader as the Scam page).
// The words only feed "From what you wrote"; they are not saved, printed or sent, and the person still confirms each answer.
let proofText = "";
const readable = (f) => /^image\//.test(f.type) || f.type === "application/pdf" || /\.pdf$/i.test(f.name);
async function readProof() {
  const note = $("ocr-note"); note.textContent = t("Reading on this device…"); let text = "";
  try {
    for (const f of files.filter(readable)) {
      if (/^image\//.test(f.type)) { const { ocrImage, ocrClose } = await import("./phone/lib/ocr.js"); try { text += " " + (await ocrImage(f.file, { lang: $("ocr_lang").value })).text; } finally { await ocrClose(); } }
      else { const { pdfText } = await import("./phone/lib/pdftext.js"); text += " " + String((await pdfText(await f.file.arrayBuffer())) || ""); }
    }
  } catch { text = ""; }
  proofText = text.replace(/\s+/g, " ").trim().slice(0, 8000);
  note.textContent = t(proofText ? "Read on this device. OCR can misread letters, so check it yourself." : "No words could be read. Paste the text instead.");
  renderHints();
  if (!$("live-hints").hidden) $("live-box").open = true;
}
$("ocr_go").addEventListener("click", readProof);
// A Zero FIR from SOS, checked later: the saved PDF becomes proof (fingerprinted like any file) and its words are read on this
// device, so the laws can be matched. The FIR form then prints as a Zero FIR. The file itself is not changed, saved or sent.
$("zero-file").addEventListener("change", async (e) => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  await addFiles([f]); await readProof();
  const said = /What was happening \(tapped on the phone\): [^.]{2,200}\./.exec(proofText);
  if (said && !$("d-what").value.trim()) { $("d-what").value = said[0]; $("d-what").dispatchEvent(new Event("input", { bubbles: true })); } // the form saves the draft on input
  const zero = document.querySelector('input[name="firkind"][value="zero"]'); if (zero) zero.checked = true;
  $("zero-note").textContent = t(proofText ? "Your SOS file was read on this device. Confirm what is true below to see the laws, then print the FIR form." : "No words could be read in this file. Add the PDF you saved from SOS.");
  if (proofText) $("live-box").scrollIntoView({ block: "nearest" });
});

function renderFiles() {
  const can = files.some(readable); $("ocr-row").hidden = $("ocr-hint").hidden = !can;
  if (proofText) { proofText = ""; $("ocr-note").textContent = ""; renderHints(); } // the files changed: read again for fresh words
  $("file-count").textContent = files.length ? `${files.length} file${files.length > 1 ? "s" : ""} added` : "";
  $("file-list").innerHTML = files.map((f, i) => `
    <li>${f.url ? `<img src="${f.url}" alt="">` : `<span class="ficon">${icon("file")}</span>`}
      <div><strong>${esc(f.name)}</strong> <span class="muted">${(f.size / 1024).toFixed(0)} KB · modified ${f.modified.toLocaleString()}</span>
      <br><code title="SHA-256 fingerprint">${f.sha256}</code></div>
      <button type="button" class="btn ghost small" data-remove="${i}" aria-label="${esc(t("Remove"))} ${esc(f.name)}">${esc(t("Remove"))}</button></li>`).join("");
  $("file-list").querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", () => {
    const f = files.splice(Number(b.dataset.remove), 1)[0];
    if (f.url) URL.revokeObjectURL(f.url);
    renderFiles();
    renderProof();
  }));
}

// ---------- Examples ----------
function loadExample(id) {
  const x = EXAMPLES.find((e) => e.id === id);
  document.querySelectorAll("#form input[type=checkbox], #form input[type=radio]").forEach((i) => (i.checked = false));
  $("services").innerHTML = "";
  document.querySelector(`input[name="place"][value="${x.place}"]`).checked = true;
  $("platform").value = x.platform || "";
  refresh();
  if (x.service) document.querySelector(`input[name="service"][value="${x.service}"]`).checked = true;
  x.types.forEach((t) => (document.querySelector(`input[name="type"][value="${t}"]`).checked = true));
  const who = x.victims.find((v) => ["man", "woman", "child", "transgender", "group", "unsaid"].includes(v));
  if (who) document.querySelector(`input[name="who"][value="${who}"]`).checked = true;
  if (who === "group") x.victims.forEach((v) => { const el = document.querySelector(`input[name="grp"][value="${v}"]`); if (el) el.checked = true; });
  document.querySelector('input[name="vextra"][value="lgbtq"]').checked = x.victims.includes("lgbtq");
  Object.entries(x.answers).forEach(([q, v]) => { const el = document.querySelector(`input[name="q"][value="${q}"]`); if (el) el.checked = v; });
  const d = x.details;
  $("affected").value = x.affected || "";
  $("app-name").value = x.appName || "";
  const set = { "d-date": d.date, "d-time": d.time, "d-place": d.place, "d-reference": d.reference, "d-other": d.otherPerson, "d-what": d.whatHappened, "d-witnesses": d.witnesses, "d-ticket": d.ticket, "d-name": d.yourName, "d-contact": d.contact };
  Object.entries(set).forEach(([k, v]) => ($(k).value = localPlaceholders(v || "")));
  $("d-city").value = "";
  setCoords(null);
  document.querySelector('input[name="reviewer"][value="self"]').checked = true;
  $("confirm").checked = true;
  refresh();
  goTo(6);
  // Keyboard and screen-reader users land on the step they were taken to, not at the top of the page.
  const h = document.querySelector('.step[data-step="6"] h2, .step[data-step="6"] legend'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}

// ---------- Build the route ----------
function details() {
  const v = (id) => $(id).value.trim();
  const other = checked("type").includes("other") ? v("other-text") : "";
  const what = [v("d-what"), other].filter(Boolean).join("\n\n");
  const age = victims().includes("child") ? v("child-age") : "";
  return {
    date: v("d-date"), time: v("d-time"), place: [v("d-place"), v("d-city")].filter(Boolean).join(", "), coords, reference: v("d-reference"), otherPerson: v("d-other"),
    whatHappened: age ? `${what}${what ? "\n\n" : ""}The child is ${age} years old.` : what,
    witnesses: v("d-witnesses"), ticket: v("d-ticket"), yourName: v("d-name"), contact: v("d-contact"),
    appName: platformId() === "other" ? v("app-name") : "", affected: affectedText(),
    reviewer: checked("reviewer")[0], lawyerName: v("d-lawyer"), lawyerEnrolment: v("d-enrol"),
  };
}

// "Just tell me where to go": only where and what are needed; the route comes
// at once and a note says the complaints still have gaps.
$("go").addEventListener("click", () => showRoute(false));
$("quick").addEventListener("click", () => showRoute(true));
function showRoute(quick) {
  for (const n of quick ? [1, 2] : [1, 2, 6]) if (!validate(n)) { if (n !== 6) { goTo(n); validate(n); } return; }
  $("quick-note").hidden = !quick;
  const report = buildReport({ pack, platform: platform(), place: place(), types: checked("type"), victims: victims(), answers: answers(), service: service() });
  const d = details();
  last = { report, details: d, chosen: new Set(), custom: [], quick };
  regen();
  $("form").hidden = true;
  $("result").hidden = false;
  $("r-title").scrollIntoView({ behavior: "smooth", block: "start" });
  $("r-title").focus({ preventScroll: true }); // screen readers hear "Your route"; Tab continues from here
}

// Which draft goes with which route, and how it is sent.
const DRAFT_FOR = { platform_report: "platform", platform_grievance: "grievance", gac: "grievance", cybercrime: "authority", ncw: "authority", shebox: "authority", consumer: "authority", police: "police" };

function actionsFor(r, dr) {
  const key = DRAFT_FOR[r.id];
  const draft = key ? dr[key] : null;
  const copyBtn = draft ? `<button type="button" class="btn ghost small" data-copy="${key}">${icon("copy")}Copy complaint</button>` : "";
  const btns = [];
  if (r.phone) btns.push(tel(r.phone));
  if (r.action === "email" && r.email && draft) btns.push(`<a class="btn primary small" href="${esc(mailtoLink(r.email, draft))}">${icon("mail")}Open email, complaint filled in</a>`, copyBtn);
  else if (r.action === "pdf") btns.push(`<button type="button" class="btn primary small" data-print-complaint>${icon("download")}${t("Print FIR details")}</button>`, r.url ? `<a class="btn ghost small" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${icon("globe")}<span>File online, if your state allows it</span><span class="vh">(opens in a new tab)</span></a>` : "", copyBtn);
  else if ((r.action === "portal" || r.action === "email") && r.url) btns.push(draft ? `<button type="button" class="btn primary small" data-copy-open="${key}" data-url="${esc(r.url)}">${icon("copy")}Copy complaint and open the portal</button>` : `<a class="btn primary small" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Open the official page</a>`);
  else if (r.action === "info" && draft) btns.push(copyBtn);
  else if (r.action === "steps") { if (r.url) btns.push(`<a class="btn ghost small" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Open the platform</a>`); btns.push(copyBtn); }
  return btns.filter(Boolean).join(" ");
}

// The laws the person keeps ticked (plus any they typed) go into every complaint.
function chosenLaws() {
  return [...pack.laws.filter((l) => last.chosen.has(l.ref)), ...last.custom.map((t) => ({ ref: t, title: t, custom: true }))];
}
function regen() {
  last.details.laws = chosenLaws();
  last.drafts = drafts(last.report, last.details);
  const y = window.scrollY;
  render(last);
  window.scrollTo(0, y);
}

function lawSourceName(u) {
  const s = (pack.sources || []).find((x) => x.url === u);
  return s ? s.title : "official text";
}
function lawRow(l, on) {
  return `<li><label class="lawpick"><input type="checkbox" data-law="${esc(l.ref)}"${on ? " checked" : ""}>
    <span><strong>${esc(l.ref)}</strong>${l.old ? ` <span class="muted">(${esc(t("earlier"))} ${esc(l.old)})</span>` : ""}: ${esc(l.title)}${l.note ? `<br><span class="muted">${esc(l.note)}</span>` : ""}</span></label>
    ${l.needs ? `<p class="needs"><b>${t("The police will want:")}</b> ${esc(t(l.needs))}</p>` : ""}
    ${l.source ? `<p class="src">${t("Source:")} ${link(l.source, lawSourceName(l.source))}</p>` : ""}</li>`;
}

function render({ report, drafts: dr }) {
  const matched = new Set(report.laws.map((l) => l.ref));
  const lawItems = report.laws.map((l) => lawRow(l, last.chosen.has(l.ref))).join("");
  const more = pack.laws.filter((l) => !matched.has(l.ref));
  const picked = report.laws.filter((l) => last.chosen.has(l.ref)).length;
  const lawPicker = `
    <div class="lawbar"><p class="small"><strong>${t("Read each law, then tick the ones that fit what happened.")}</strong> ${picked} / ${report.laws.length} ${t("ticked")}</p>
      ${report.laws.length ? `<span class="lawbar-btns"><button type="button" class="btn ghost small" id="laws-all">${t("Select all")}</button><button type="button" class="btn ghost small" id="laws-none">${t("Select none")}</button></span>` : ""}</div>
    ${lawItems ? `<ul class="lawlist">${lawItems}</ul>` : "<p>No specific section matched your answers. You can add one below.</p>"}
    ${last.custom.length ? `<ul class="lawlist">${last.custom.map((t, i) => `<li><label class="lawpick"><input type="checkbox" checked data-custom="${i}"><span>${esc(t)} <span class="muted">(added by you)</span></span></label></li>`).join("")}</ul>` : ""}
    <details class="morelaws"><summary>Add other laws (optional)</summary>
      <ul class="lawlist">${more.map((l) => lawRow(l, last.chosen.has(l.ref))).join("")}</ul>
      <div class="row"><input id="custom-law" class="grow" placeholder="Or type a law or section, e.g. BNS 85 (cruelty by husband or relatives)"><button type="button" class="btn ghost small" id="add-law">Add</button></div>
    </details>
    <p class="muted small">Only the ticked laws go into your complaints.</p>`;
  const routeItems = report.routes.map((r, i) => `
    <li class="route${r.id === "emergency" ? " urgent" : ""}">
      <h4><span class="rnum">${i + 1}</span> ${esc(r.title)}</h4>
      <p>${esc(r.text)}</p>
      ${r.steps.length ? `<ol class="steps">${r.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}
      ${r.email ? `<p class="email">Email: <strong>${esc(r.email)}</strong>${r.emailNote ? `<br><span class="muted">${esc(r.emailNote)}</span>` : ""}</p>` : r.emailNote ? `<p class="muted">${esc(r.emailNote)}</p>` : ""}
      ${r.deadline ? `<p class="deadline"><strong>Deadline:</strong> ${esc(r.deadline)}</p>` : ""}
      <div class="actions">${actionsFor(r, dr)}${r.extraUrl ? ` ${link(r.extraUrl.url, r.extraUrl.label)}` : ""}</div>
    </li>`).join("");
  const rules = report.platformRules.length ? `
    <article class="pack"><h3>${esc(report.platformName)}'s own rules</h3>
      <ul>${report.platformRules.map((r) => `<li><strong>${esc(r.title)}:</strong> ${esc(r.text)} ${link(r.source, "Source")}</li>`).join("")}</ul></article>` : "";
  const aid = report.legalAid;
  const reviewed = last.details.reviewer === "lawyer" ? `Reviewed by ${esc(last.details.lawyerName || "a lawyer")}` : "Reviewed by you";

  $("out").innerHTML = `
    ${report.service && !report.service.available ? `<p class="notice svc"><strong>${esc(report.service.label)}:</strong> ${esc(report.service.note)}</p>` : ""}
    ${report.emergency ? '<p class="emergency inline"><strong>Someone is in danger: call 112 first.</strong> Everything below can wait.</p>' : ""}
    ${last.quick ? "" : `<p class="pill soft">${reviewed}</p>`}
    ${caseHtml(true)}
    ${PLACEHOLDER.test(JSON.stringify(last.details || {})) ? `<p class="check-note placeholder-note">${esc(t("Replace <your name> and <your phone number> with your own details before you send anything."))}</p>` : ""}
    <article class="pack"><h3>What the law may say</h3>
      ${lawPicker}
      ${report.notes.map((n) => `<p class="check-note">${esc(n)}</p>`).join("")}
      <p class="muted">These sections <em>may</em> apply. Only the police and courts decide what an offence is. Old IPC numbers are shown because many people still use them.</p></article>
    ${rules}
    <article class="pack"><h3>Your route, step by step</h3>
      <p class="muted">Email routes open your mail app with the complaint filled in. Government portals can't be filled in from outside, so Haq copies the complaint for you to paste. Where there is no online route, download the complaint as a PDF.</p>
      <ol class="routes">${routeItems}</ol></article>
    <article class="pack"><h3>Your complaints</h3>
      ${Object.entries({ grievance: "To a grievance officer", authority: "For an online portal (cyber crime, NCW, consumer)", police: "To the police", platform: "To the platform" }).map(([k, label]) => `
        <details class="draft"><summary>${label}</summary><pre id="draft-${k}">${esc(dr[k].subject)}\n\n${esc(dr[k].body)}</pre>
        <button type="button" class="btn ghost small" data-copy="${k}">${icon("copy")}Copy</button></details>`).join("")}
    </article>
    <article class="pack aid"><h3>Free legal help</h3>
      <p>${esc(aid.name)}: call <a href="tel:${esc(aid.phone)}">${esc(aid.phone)}</a> or ${link(aid.apply_url, "apply online")}. You may be eligible if you are one of:</p>
      <ul>${aid.eligible.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></article>
    <article class="pack"><h3>Keep your evidence safe</h3>
      <p>${esc(report.evidence.law)}</p><ul>${report.evidence.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></article>`;

  $("out").querySelectorAll("[data-law]").forEach((c) => c.addEventListener("change", () => {
    c.checked ? last.chosen.add(c.dataset.law) : last.chosen.delete(c.dataset.law);
    const open = c.closest(".morelaws")?.open;
    regen();
    if (open) $("out").querySelector(".morelaws").open = true;
  }));
  $("out").querySelectorAll("[data-custom]").forEach((c) => c.addEventListener("change", () => { last.custom.splice(Number(c.dataset.custom), 1); regen(); }));
  $("laws-all")?.addEventListener("click", () => { report.laws.forEach((l) => last.chosen.add(l.ref)); regen(); });
  $("laws-none")?.addEventListener("click", () => { last.chosen.clear(); regen(); });
  $("add-law").addEventListener("click", () => {
    const t = $("custom-law").value.trim();
    if (!t) return;
    last.custom.push(t);
    regen();
  });
  const textOf = (k) => `${dr[k].subject}\n\n${dr[k].body}`;
  const flash = (b, msg) => { const h = b.innerHTML; b.innerHTML = `${icon("check")}<span>${esc(msg)}</span>`; setTimeout(() => (b.innerHTML = h), 1600); };
  $("out").querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => { await copy(textOf(b.dataset.copy)); flash(b, "Copied"); }));
  $("out").querySelectorAll("[data-copy-open]").forEach((b) => b.addEventListener("click", async () => {
    await copy(textOf(b.dataset.copyOpen));
    flash(b, "Copied: paste it in the portal");
    window.open(b.dataset.url, "_blank", "noopener,noreferrer");
  }));
  $("out").querySelectorAll("[data-print-complaint]").forEach((b) => b.addEventListener("click", printComplaint));
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); } catch {
    const t = Object.assign(document.createElement("textarea"), { value: text });
    document.body.append(t); t.select(); document.execCommand("copy"); t.remove();
  }
}

// ---------- Printing: complaint letter, or evidence pack ----------
// The FIR form is where details matter most. Before printing, Haq asks only for
// the FIR details that are missing (or still a sample placeholder), in one short
// sheet. Nothing is forced: "Print with blanks" prints lines to fill in by hand.
const FIR_FIELDS = [["yourName", "fs-name", "d-name"], ["contact", "fs-contact", "d-contact"], ["date", "fs-date", "d-date"], ["time", "fs-time", "d-time"], ["place", "fs-place", "d-place"], ["whatHappened", "fs-what", "d-what"]];
const blankish = (v) => !String(v || "").trim() || PLACEHOLDER.test(v);
function printComplaint() {
  if (!last) return;
  const d = last.details;
  const missing = FIR_FIELDS.filter(([k]) => blankish(d[k]) && !(k === "place" && d.coords));
  const sheet = $("fir-sheet");
  sheet.querySelectorAll("[data-f]").forEach((l) => { l.hidden = !missing.some(([k]) => k === l.dataset.f); });
  missing.forEach(([k, fid]) => { $(fid).value = blankish(d[k]) ? "" : d[k]; });
  sheet.showModal();
  sheet.querySelector("[data-f]:not([hidden]) input, [data-f]:not([hidden]) textarea")?.focus();
}
function firSheetDone(fill) {
  const sheet = $("fir-sheet");
  if (fill) {
    for (const [k, fid, did] of FIR_FIELDS) {
      const v = $(fid).value.trim();
      if (!sheet.querySelector(`[data-f="${k}"]`).hidden && v) { last.details[k] = v; if ($(did)) $(did).value = v; }
    }
    regen();
  }
  sheet.close();
  printFir();
}
function printFir() {
  if (!last) return;
  const r = last.report;
  // Sample placeholders never reach the FIR form: they print as blank lines.
  const d = Object.fromEntries(Object.entries(last.details).map(([k, v]) => [k, typeof v === "string" && blankish(v) ? "" : v]));
  const laws = chosenLaws().map((l) => (l.custom ? l.title : `${l.ref}${l.old ? ` (earlier ${l.old})` : ""}: ${l.title}`));
  $("pack-print").innerHTML = firInformation({
    informant: { name: d.yourName, phone: d.contact },
    occurrence: { date: d.date, time: d.time, place: d.place, coords: d.coords },
    accused: d.otherPerson, witnesses: d.witnesses, what: d.whatHappened, laws,
    outsidePs: document.querySelector('input[name="firkind"]:checked')?.value === "zero" ? "May be outside this police station's limits: please register it as a Zero FIR and transfer it." : "",
    womanSexual: r.types.includes("sexual") && r.victims.includes("woman"),
  }, new Date(), currentLang()) + (files.length ? `<h2>Enclosures</h2><ol>${files.map((f) => `<li>${esc(f.name)} <span class="small">(SHA-256 ${f.sha256})</span></li>`).join("")}</ol>` : "");
  window.print();
}
$("print-complaint").addEventListener("click", printComplaint);
$("fs-print").addEventListener("click", () => firSheetDone(true));
$("fs-blank").addEventListener("click", () => firSheetDone(false));

function packHtml(data, imgSrc) {
  const { report, details: d } = data;
  const yes = pack.questions.filter((q) => report && answers()[q.id]).map((q) => `<li>${esc(q.text)} <strong>Yes</strong></li>`).join("");
  const row = (k, v) => (v ? `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>` : "");
  const who = whoText(pack, report.victims);
  return `
  <h1>Evidence pack</h1>
  <p class="small">Made with Haq on ${esc(new Date().toLocaleString())}. Haq shows legal information as per law; it is not legal advice.</p>
  <h2>Incident</h2>
  <table>${row("What happened", report.title)}${row("Where", report.place === "app" ? report.platformName || "An app or website" : "In person")}${row("Service", report.service?.label)}${row("The person is", d.affected || who)}${row("App or website", d.appName)}${row("Date and time", [d.date, d.time].filter(Boolean).join(" "))}${row("Place", d.place)}${row("Location record", d.coords && `${locationText(d.coords)} (${mapsLink(d.coords)})${d.coords.fingerprint ? `, record fingerprint SHA-256 ${d.coords.fingerprint}` : ""}`)}${row("Reference", d.reference)}${row("Person involved", d.otherPerson)}${row("Witnesses", d.witnesses)}${row("Platform ticket", d.ticket)}${row("Reported by", d.yourName)}${row("Reviewed by", d.reviewer === "lawyer" ? `${d.lawyerName || "Lawyer"}${d.lawyerEnrolment ? `, enrolment ${d.lawyerEnrolment}` : ""}` : last?.quick ? "Not reviewed yet" : "Self")}</table>
  ${d.whatHappened ? `<h2>What happened</h2><p class="pre">${esc(d.whatHappened)}</p>` : ""}
  ${yes ? `<h2>Facts confirmed</h2><ul>${yes}</ul>` : ""}
  <h2>Laws that may apply</h2>
  <ul>${chosenLaws().map((l) => `<li>${l.custom ? esc(l.title) : `${esc(l.ref)}${l.old ? ` (earlier ${esc(l.old)})` : ""}: ${esc(l.title)}`}</li>`).join("") || "<li>None chosen.</li>"}</ul>
  <h2>Files and fingerprints</h2>
  <p class="small">A SHA-256 fingerprint changes if even one byte of a file changes. Recompute it on the original file to show it is unchanged. In court, electronic records need a certificate under Section 63 of the Bharatiya Sakshya Adhiniyam.</p>
  <table><tr><th>File</th><th>Added</th><th>SHA-256</th></tr>${data.files.map((f) => `<tr><td>${esc(f.name)}<br><span class="small">${esc(f.type)}, ${f.size} bytes, modified ${esc(f.modified.toLocaleString())}</span></td><td>${esc(f.added.toLocaleString())}</td><td class="hash">${f.sha256}</td></tr>`).join("") || '<tr><td colspan="3">No files added.</td></tr>'}</table>
  ${data.files.filter((f) => imgSrc(f)).map((f) => `<figure><img src="${imgSrc(f)}" alt="${esc(f.name)}"><figcaption>${esc(f.name)}</figcaption></figure>`).join("")}`;
}

$("print").addEventListener("click", () => {
  if (!last) return;
  $("pack-print").innerHTML = packHtml({ ...last, files }, (f) => f.url);
  window.print();
});

function showError(msg) { $("error").textContent = msg; $("error").hidden = false; }
// After a step changes, the message goes back under Back and Next.
function homeError() { document.querySelector(".wizard-nav").after($("error")); }

init();

// Language changed: draw the route again so its labels follow.
document.addEventListener("haq:lang", () => { renderLive(); if (last) regen(); if ($("sos-msg").textContent) sosLinks(); });
