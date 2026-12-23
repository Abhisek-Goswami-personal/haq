---
title: Integration guide
description: Ways to build Haq into your own work, from a link to a CI compliance check, the JavaScript engines in your app, your own rule packs and a self-hosted copy.
order: 6
---

Haq is a set of plain files: HTML, JavaScript, Python and JSON rule packs. You need no API key, and only live location uses a server, so you can integrate it in several ways. Pick the lightest one that fits.

> **Permission first.** Linking to Haq (option 1) is free for everyone. Options 2 to 5 use Haq's code or rule packs, which are all rights reserved: [open an issue](https://github.com/Abhisek-Goswami-personal/haq/issues) to ask for written permission before you start.

| You want to | Use |
| --- | --- |
| Point people to Haq from your site, app or helpdesk | [A link](#1-link-to-a-module) |
| Fail a build when your privacy notice misses a rule | [The CLI in CI](#2-check-a-privacy-notice-in-ci) |
| Add one Haq module to your own app | [A module](#3-add-one-module-to-your-app) |
| Publish your company's rules, or add laws for your country | [Your own rule pack](#4-write-a-rule-pack) |
| Embed Haq, change it, or run it on your own domain | [A self-hosted copy](#5-self-host) |

## 1. Link to a module

Each module has its own page. Link straight to the one people need:

| Module | Link |
| --- | --- |
| Home | `https://haq.abhisek-goswami.com/` |
| Report abuse or harassment | `https://haq.abhisek-goswami.com/report.html` |
| Government schemes | `https://haq.abhisek-goswami.com/benefits.html` |
| Privacy notice checker | `https://haq.abhisek-goswami.com/compliance.html` |
| Report a scam | `https://haq.abhisek-goswami.com/scam.html` |
| SOS | `https://haq.abhisek-goswami.com/sos/sos.html` |
| Know your data | `https://haq.abhisek-goswami.com/phone/phone.html` |
| Community | `https://haq.abhisek-goswami.com/community.html` |

### Links that open Haq ready to go

Add these to the end of a link (after `#`, joined with `&`). Anything Haq doesn't recognise is ignored.

| You want to | Add | Example |
| --- | --- | --- |
| Open Haq in a language | `lang=` `en`, `hi`, `bn`, `mr`, `ta`, `te`, `kn`, `ml`, `ur`, `es`, `fr` or `de` | `report.html#lang=hi` |
| Start a report about your app | `app=` an app Haq knows: `uber`, `ola`, `rapido`, `swiggy`, `zomato`, `zepto`, `blinkit`, `urbancompany`, `instagram`, `facebook`, `linkedin` | `report.html#app=uber` |
| Start a report about an app Haq doesn't know | `app=other&name=` your app's name | `report.html#app=other&name=RideCo` |
| Fill in the Schemes questions | `age=`, `sex=`, `work=`, `income=`, `taxpayer=`, `formal_cover=`, `bank=`, `mother=` (values below) | `benefits.html#age=45&work=farmer&bank=yes` |
| Fill in Schemes from a sentence | `describe=` a short sentence (people can check every answer) | `benefits.html#describe=I%27m%20a%2045-year-old%20farmer` |
| Start a scam report for a country | `country=` a two-letter code (`IN`, `GB`, `US`…) or `other`, and `type=` (values below) | `scam.html#country=gb&type=phishing` |
| Open a ready compliance map | `map&industry=…&home=…&clients=…` | `compliance.html#map&industry=finance&home=in&clients=eu` |
| Open the breach report | `clock` | `compliance.html#clock` |
| Open the privacy notice check | `step1` | `compliance.html#step1` |
| Open a sample case | `example=` a sample's id | `report.html#example=uber-driver` |

Schemes values: `sex` is `woman`, `man`, `transgender` or `other`; `work` is `salaried`, `govt`, `unorganised`, `self_employed`, `farmer`, `none`, `student`, `home` or `retired`; `taxpayer` is `never`, `past` or `recent`; `bank`, `formal_cover` and `mother` are `yes` or `no`; `age` and `income` are numbers. Map values: `industry` is one or more of `automotive`, `healthcare`, `finance`, `insurance`, `tech`, `ai`, `ecommerce`, `telecom`, `energy`, `sustainability`, `manufacturing`, `education` and `government`; `home` and `clients` from `in`, `eu`, `uk` and `us` (or `clients=all`).

Scam values: `country` is one of the 28 country codes in `packs/scam/world.json` (`IN`, `US`, `GB`, `CA`, `AU`, `NZ`, `IE`, `DE`, `FR`, `ES`, `IT`, `NL`, `BE`, `SE`, `SG`, `MY`, `PH`, `ID`, `TH`, `HK`, `TW`, `JP`, `KR`, `AE`, `NG`, `BR`, `MX`, `ZA`) or `other`; `type` is one of `phishing`, `impersonation-gov`, `impersonation-company`, `family`, `payment`, `investment`, `romance`, `job`, `shopping`, `tech-support`, `loan`, `prize`, `extortion`, `account`, `rental`, `charity`, `invoice`, `other`.

Nothing in a link is sent anywhere: Haq reads it on the person's phone and fills in the form, and the person still checks and taps every step. A language chosen by link is remembered like one chosen in the menu. On a first visit without a link, Haq offers the phone's own language if it is one of the twelve.

### Scam page: links to each app's own report page

On the Scam page, people can say which app or site the scam happened on. Haq keeps the general steps and adds a link to that app's own help page on how to report it there.

The apps are WhatsApp, Telegram, Apple Messages (iMessage), Google Messages, Facebook / Messenger, Instagram, X (Twitter), Snapchat, YouTube, Reddit, Discord, Gmail, Outlook, OLX, Flipkart, Google Pay and Paytm.

Each link goes only to the app's own official help page, never to another site. We opened and read every page on 11 December 2026. Haq never reports anything for you: you report it yourself in the app.

Want another app on the list? Ask in [GitHub Discussions](https://github.com/Abhisek-Goswami-personal/haq/discussions) or [open an issue](https://github.com/Abhisek-Goswami-personal/haq/issues), with a link to that app's own help page on reporting.

The hosted copy cannot be shown inside an `<iframe>` on another site. Its security headers block framing, so nobody can wrap it in a look-alike page. To embed Haq, [self-host](#5-self-host) it.

### SOS: link straight to help

Link to `/sos/sos.html` from any "get help now" button. The page opens offline once it has been opened before, so it is worth loading it once when your own app starts. It takes no parameters and reads nothing from the link: the person's contacts and choices stay on their phone.

The helper's page is `/sos/live.html#<id>.<key>`. SOS builds that link itself; do not build it for the person, because the key must be made on their phone. The [Intelligent SOS guide](https://abhisek-goswami.com/haq/guide/sos/) shows what the person sees and does.

## 2. Check a privacy notice in CI

The command-line checker exits with `1` when a rule is **Missing**, so a pipeline can stop a release until the notice is fixed. It needs Python 3.9 or later and nothing else.

```bash
python -m haq check PRIVACY.md --packs gdpr,dpdp --format md
```

| Option | Values |
| --- | --- |
| `--packs` | `gdpr`, `dpdp`, both comma-separated, or a path to your own pack `.json` |
| `--format` | `text` (default), `md` for a report, `json` for other tools |

A GitHub Actions job:

```yaml
name: Privacy notice check
on: [pull_request]
jobs:
  haq:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/checkout@v4
        with:
          repository: Abhisek-Goswami-personal/haq
          path: haq
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - name: Check the privacy notice
        working-directory: haq
        run: python -m haq check ../docs/privacy.md --packs gdpr,dpdp --format md >> "$GITHUB_STEP_SUMMARY"
```

The report appears on the job's summary page. Pin the second checkout to a release tag if you don't want rule changes to arrive without review: add `ref:` with the newest tag on the repository's [Releases](https://github.com/Abhisek-Goswami-personal/haq/releases) page (for example `ref: 1.2.1`, written exactly as the tag is named there). A tag that isn't listed there makes the checkout fail.

## 3. Add one module to your app

Haq is built as modules. Each module is one JavaScript file plus its rule packs. A module imports no other file, touches no page, stores nothing and sends nothing. So you can add one module to an existing app without the others, and without changing how your app works.

| Module | Copy this file | And these packs | It gives you |
| --- | --- | --- | --- |
| Report abuse or harassment | `app/report-engine.js` | `packs/report/india.json`, and `packs/platforms/<app>.json` for an app | Laws that may apply, where to report, ready drafts, and answers suggested from the person's own words |
| Report a scam | `app/scam-engine.js` | `packs/scam/world.json` | Where to report in 28 countries, what to do first, and the report as text |
| Government schemes | `app/benefits-engine.js` | `packs/benefits/india.json` | Schemes sorted into likely, check and no |
| Privacy notice check | `app/engine.js` | `packs/compliance/*.json` | Each rule as covered, partly or missing |
| Compliance map and breach clock | `app/map-engine.js` | `packs/map/world.json` | Laws and standards for a business, reporting deadlines and a calendar file |
| Describe in a sentence | `app/describe.js` | none | Answers read from one sentence, for Schemes and the map |

Add a module in four steps:

1. Copy the module's file and its packs into your app, next to `manifest.json` from the same build.
2. Check each pack's fingerprint against `manifest.json` before you use it ([below](#checking-packs-you-load)).
3. Import the functions and pass in the pack and the answers. You get plain objects back.
4. Draw the results in your own design, and keep the notice from DISCLAIMER.md beside them.

**What a module needs from your app: nothing.** It runs in a browser, a web worker or Node. It works under a strict Content Security Policy (`script-src 'self'`) and asks for no permission. Haq's own pages are a thin interface over the same modules. They cannot be shown in a frame on another site, so link to them ([option 1](#1-link-to-a-module)) or add the module.

**This is tested, not promised.** `examples/module-in-your-app/` is a small sample app (a ride app's help page) that adds the Report and Scam modules. `tests/test_integration.mjs` copies only the files in the table above, runs the code on this page, and opens the sample app in a browser under a strict policy. If a module ever needs a file that is not in the table, the test fails. To run the sample app yourself, copy the files from the table into `examples/module-in-your-app/haq/` together with `manifest.json`, and serve the folder.

The modules take a rule pack and some answers and return plain objects:

```js
import { checkText } from "./engine.js";
import { buildReport, lawsFor, drafts } from "./report-engine.js";
import { matchSchemes } from "./benefits-engine.js";

const load = (p) => fetch(p).then((r) => r.json());

// Compliance: result.summary counts, and result.rules has one entry per rule
// (covered, partly, missing or not-found)
const gdpr = await load("packs/compliance/gdpr.json");
const result = checkText(noticeText, gdpr);

// Report: laws, routes and drafts for one incident
const india = await load("packs/report/india.json");
const uber = await load("packs/platforms/uber.json");
const answers = { place: "app", types: ["verbal"], victims: ["woman"], answers: { threat: true } };
const live = lawsFor(india, { ...answers, platform: uber }); // the live law panel
const report = buildReport({ pack: india, platform: uber, service: "rides", ...answers });
const text = drafts(report, { yourName: "…", date: "…", place: "…", whatHappened: "…" });
// report.laws and report.routes are plain objects to draw in your own design.
// text.platform, text.grievance, text.authority and text.police are { subject, body } drafts.

// Benefits: schemes sorted into likely, check and no
const schemes = await load("packs/benefits/india.json");
const { likely, check, no } = matchSchemes(schemes, { age: 32, sex: "woman", work: "unorganised", bank: true });
```

The answer values come from the pack: `places`, `types`, `victims` and `questions` in `packs/report/india.json`, and `profile` in `packs/benefits/india.json`. For who it happened to, use one of `man`, `woman`, `child`, `transgender` or `unsaid`, or `group` followed by who the group includes (for example `["group", "woman", "child"]`), and add `lgbtq` when someone was targeted for being LGBTQ+. `victimsFrom(who, group, lgbtq)` in `app/report-engine.js` builds this list.

The Python engine (`haq/engine.py`) gives the same compliance results as `engine.js`. Both are tested against the same cases in `tests/cases.json`.

More engines, used the same way:

```js
import { mapFor, regionsFor, clockItems, clockFor, clockIcs } from "./map-engine.js";
import { readPerson, readBusiness } from "./describe.js";

// Compliance map: the laws and standards for an industry, where you are registered and where your clients are
const world = await load("packs/map/world.json");
const regions = regionsFor("in", ["eu"]);              // ["in", "eu"]
const { laws, standards } = mapFor(world, ["finance"], regions);

// Breach report: who to tell and by when, from the time you found out
const { timed, later, future } = clockFor(clockItems(world, ["finance"], regions), new Date(foundOutAt));
// timed: { law, to, do, due (Date), span, now, notYet, source } soonest first; later: deadlines with no clock.
// future is true (and nothing is counted) if the time is in the future.
const ics = clockIcs(timed);                            // a calendar file, one event per deadline

// Scam: where to report in a country, what to do first, and the report as fields to copy
import { routesFor, firstSteps, reportFields, reportText, lawsFor as scamLaws, isFuture } from "./scam-engine.js";
const scam = await load("packs/scam/world.json");
const scamAnswers = { country: "IN", type: "phishing", lost: "yes", amount: "24,500", currency: "INR", shared: ["otp"] };
routesFor(scam, "IN", scamAnswers);      // [{ kind: "call", label, tel: "1930", noteText, urgent }, { kind: "online", url, … }, …]
firstSteps(scam, scamAnswers);           // [{ id: "bank", text }, { id: "secure", text }, …] most urgent first
reportFields(scam, scamAnswers);         // [{ label: "Country", value: "India" }, …] one per answer, to copy into a form
reportText(scam, scamAnswers);           // the same as one block of text
scamLaws(scam, scamAnswers);              // { suggested: [{ id, kind, ref, source, kindText }], others: […], inferred, note }
isFuture("2099-12-10T19:40", "Asia/Kolkata");   // true: that time hasn't come yet in that zone

// Describe in a sentence
readPerson("I'm a 45-year-old farmer with a bank account");   // { age: 45, work: "farmer", bank: true }
readPerson("my mother is 70 and a widow");                   // { age: 70, sex: "woman" }: anyone can look for anyone, so a sentence about a relative fills that person's details
readPerson("I am a farmer, my mother is 70");                // { work: "farmer" }: once you speak about yourself, only your own details are used
readBusiness("Fintech app in India with users in the EU");    // { industry: ["finance", "tech"], home: ["in"], clients: ["eu"] }
```

Keep the notice from DISCLAIMER.md wherever you show results: they are legal information as per law, not legal advice.

### Checking packs you load

Every build writes `manifest.json`, which lists each pack's module, version, review status and SHA-256 fingerprint. Packs are included directly: put the packs you need in your own app, together with `manifest.json`, and compare each pack's fingerprint before you use it:

```js
const manifest = await load("manifest.json");
async function loadChecked(path) {
  const bytes = await fetch(path).then((r) => r.arrayBuffer());
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hash !== manifest.packs.find((p) => p.path === path)?.sha256) throw new Error(`${path} does not match manifest.json`);
  return JSON.parse(new TextDecoder().decode(bytes));
}
const checked = await loadChecked("packs/scam/world.json");   // throws if the pack was changed
```

In Node, read the file with `fs.readFile` instead of `fetch`; the global `crypto` needs Node 19 or later.

Add packs of your own next to them (see [Write a rule pack](#4-write-a-rule-pack)). Packs are not loaded from the hosted site, so your copy never changes under you and nothing conflicts with your own rules. Builds are signed with Ed25519. The public key is published at `https://haq.abhisek-goswami.com/public-key.txt`, and the signature covers `manifest.json` without its own `signature` field. To check it before trusting the fingerprints:

```js
if (manifest.signature) {   // builds you make yourself without the signing key have none
  const pem = await fetch("https://haq.abhisek-goswami.com/public-key.txt").then((r) => r.text());
  const key = await crypto.subtle.importKey("spki", Uint8Array.from(atob(pem.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0)), { name: "Ed25519" }, false, ["verify"]);
  const { signature, ...rest } = manifest;
  const ok = await crypto.subtle.verify({ name: "Ed25519" }, key, Uint8Array.from(atob(signature), (c) => c.charCodeAt(0)), new TextEncoder().encode(JSON.stringify(rest)));
  if (!ok) throw new Error("manifest.json is not signed by Haq");
}
```

## 4. Write a rule pack

Rule packs are JSON files under `packs/`. A company can publish its own platform pack, so that people using Haq see its real report steps and grievance contacts:

```json
{
  "id": "platform-example",
  "name": "Example (India)",
  "short_name": "Example",
  "module": "platform",
  "version": "0.1.0",
  "status": "community-draft",
  "review": { "reviewed_by": "Your name", "reviewer_type": "self", "credential": "", "date": "2026-12-04" },
  "kind": "social",
  "category": "Social media",
  "intermediary": true,
  "ecommerce": false,
  "in_person": false,
  "rules": [{ "id": "EX-01", "title": "No harassment", "text": "…", "source": "https://…" }],
  "report": { "steps": ["Open the message", "Tap Report"], "url": "https://…" },
  "grievance": { "text": "…", "email": "grievance@example.com", "url": "https://…" },
  "sources": [{ "title": "…", "url": "https://…" }],
  "watch": ["https://…"]
}
```

Then:

1. Run `python -m haq.validate`. It checks the shape, links, rule references and review fields.
2. Open a pull request. Changes under `packs/` need the code owner's approval.
3. Pages listed in `watch` are checked every week. When one changes, an issue opens so the pack can be reviewed.

A pack can only be marked `"verified"` when its reviewer is a lawyer or a legal aid service. See [Rule packs](rule-packs.md) for every field, including compliance and benefits packs.

## 5. Self-host

Want Haq on your own domain, embedded in your product, or with packs of your own? Self-hosting is set up with you: ask in [GitHub Discussions](https://github.com/Abhisek-Goswami-personal/haq/discussions), say what you want to build, and we will share what you need.

