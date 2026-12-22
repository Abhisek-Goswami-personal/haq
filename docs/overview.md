---
title: Haq
description: Free legal and compliance information as per law. Report abuse with an evidence pack and a clear legal route, find government schemes, and for businesses, check a privacy notice, map the laws that apply and report a cyber breach on time.
order: 1
---

**Haq: your right, your data.** Haq ("haq" means "right") bridges people to the rights, help and authorities that already exist. It is free, transparent and private: everything runs on your device, and nothing you type or add is sent anywhere.

## What Haq does

| Module | For | What you get |
| --- | --- | --- |
| **Report** | Anyone facing abuse or harassment, such as a cab driver's abuse or harassing messages on LinkedIn | The laws that may apply (new BNS sections, with the old IPC numbers), an evidence pack with SHA-256 file fingerprints, drafts to copy, and a step-by-step route to the platform, its grievance officer, the authorities and free legal aid |
| **Benefits** | Anyone in India | The central government schemes you may be able to join (pensions, insurance, free hospital care, farmer support, maternity benefit, scholarships), with documents to keep ready and official links |
| **Compliance** | Builders, writers of privacy notices and businesses | A rule-by-rule privacy notice check against GDPR Article 13 and India's DPDP Act 2023, with evidence and fix tips; a compliance map of the laws and standards for your industry and regions; and, after a breach, who to tell and by when |

## Principles

- **Facts, not opinions.** Every answer comes from a rule pack that cites its law, section or policy, with a link to the official text.
- **Information, not advice.** Haq shows what the law says and where to go. Only the police and courts decide what an offence is. You check every result and act at your own discretion.
- **Private by design.** No accounts, no tracking, no server that sees your text or files.
- **In your language.** Built-in: English, Hindi, Bengali, Marathi, Tamil, Telugu, Kannada, Malayalam, Urdu, Spanish, French and German, an in-page offer of the browser's language, and optional machine translation through a LibreTranslate server you choose. See [Languages and translation](translation.md).
- **Honest about review.** Every rule pack shows who reviewed it and when. Packs show as *Checked against official sources* (written from official sources and checked against them every week) until a lawyer or legal-aid service reviews them; then they show as *verified*. The status in the pack file stays `community-draft` until then.
- **Free.** Haq never charges for anything.

## Finding your way around

- **Welcome.** The first visit opens with a short animated welcome, "Welcome to Haq: your data, your rights", and three lines on what Haq does. It shows once; the emergency bar (SOS, Cyber fraud, Data breach) stays visible above it.
- **Did you know?** Home shows one fact about a law or your privacy at a time: what the law says in plain words, a real-life example, and a link to the official source. It changes twice a day (at midnight and noon, by your phone's clock), and **Show another** moves to the next. Most facts are about India's laws (`packs/awareness/india.json`); every third fact is about a law that reaches businesses across borders, such as the GDPR, the EU AI Act, NIS2, the Cyber Resilience Act, the UK GDPR, HIPAA, the CCPA, the SEC's cyber rules, COPPA and India's DPDP outsourcing carve-out (`packs/awareness/global.json`). The facts are built in, in all 12 languages, so they work offline and nothing is fetched; the weekly check watches every fact's source, and each fact says when it was last checked against its source and is checked again at least every six months. A fact can carry a start or end date, so when a law changes on a known day, the phone's own date switches to the new fact by itself (for example, RBI's new rules on bank fraud from 1 January 2027).
- **Search.** Every page has a search field at the top (a big one on Home; **/** or **Ctrl/⌘ K** on a computer). It finds what to do now, helplines, apps and websites, sample cases, laws that may apply, government schemes, business laws and guides, and opens the right place: choosing an app starts a report about it (`report.html#app=uber`, or `#app=other&name=…` for an app Haq doesn't know yet). It runs on your device from the rule packs, in all 12 languages and offline, and understands everyday words such as *paisa* (money) or *chhed* (harassment). A small model on the device works out what a sentence means, typos and Hinglish included, and opens the feature that fits: Scam opens with the kind of scam picked, and Report keeps your words. If it sounds like an emergency, Intelligent SOS is always in the results. If it sounds like a data breach, so is the reporting clock. Helpline numbers show only in the country they belong to. What you type is never sent or saved.
- **Ask for something to be added.** If search finds nothing, **Ask for it to be added** opens a short sheet: what's missing and why, whether it's about functionality, UX or UI, and a name if you want. Your own email app then opens with it filled in, through a page on the Haq website; the details travel after "#" in the link, so no server sees them, and nothing is sent until you send it.
- **Describe it in your own words.** Schemes and the compliance map each have a box for one sentence ("I'm a 45-year-old farmer with a bank account", "Fintech app in India with EU users"). Haq shows what it understood and fills in the answers only when you tap the button (`app/describe.js`, tested in `tests/test_describe.mjs`).
- **Moving around.** Pages cross-fade into each other, cards and buttons press in when tapped and Report steps slide in. On phones the tabs are at the bottom; on iPads and computers they sit at the top. *Reduce motion* turns the movement off.
- **One feature per tab.** Home, Report, Schemes, Check and Community each open with a large title, a short line, and **What you can do here**. Each tab ends with its own questions, and Home has general questions too, including **Where do my screenshots and proofs go?** (they stay on your phone).
- **Help at the bottom of every page:** **Report an issue** (a GitHub issue), **Having trouble? Read the guide** (these docs), **Still stuck? Contact us** and **Request a feature** (the contact section of abhisek-goswami.com), and **Join the community**.
- **Light or dark.** Light is the default. The sun button at the top switches to a soft dark look and remembers the choice on your device.
- **The i button** explains how to read Haq in any language (see [Languages and translation](translation.md)).

## See it work

The home page opens with **What do you need?**: one card per module, saying when to use it, what you get and how long it takes. Below it, the interactive **See how Haq works** demo covers all three modules (Report, Schemes and Privacy check). Pick a sample and step through it in an app-style preview. It runs Haq's real rules in your browser, and its button opens the same sample in the real module (`report.html#example=…`, `benefits.html#example=…`).

**Watch full screen** plays the demo like a video, moving through every sample by itself. On laptops and phones held sideways the steps sit beside the app; on phones held upright the app fills the screen.

On phones, Haq works like an app: a bottom tab bar for Home, Report, Schemes, Check and Community, a compact header, and the wizard's Back and Next buttons stay in reach at the bottom of the screen.

## Current coverage

India first, worldwide by design. Version 1.3.0 covers:

- **Report:** abuse anywhere, in person or on an app: sexual harassment, physical fights, verbal abuse or threats, online bullying, or something else. 26 laws (BNS, IT Act 2000, POCSO, JJ Act, Transgender Persons Act), 12 routes and platform packs for Instagram, Facebook, LinkedIn, Uber, Ola, Rapido, Zomato, Swiggy, Blinkit, Zepto and Urban Company, for customers and for the people who work on those apps, with 17 sample cases. Any other app can be searched in a built-in list of about 50 apps, with a step-by-step guide and the right route even for apps Haq doesn't know. Suggests laws from the words the person types.
- **Scam:** report a scam in 28 countries, with a general route for every other country: what to do first, the official places to report, the laws that may apply, proof to keep and a report ready to copy. 18 scam types, including job and task scams, and 6 samples.
- **Benefits:** 14 central government schemes, including schemes for transgender persons.
- **Compliance:** a first question, *Where is your business registered?* (India, the 27 EU states, the UK or the US; one or several; kept on the device), which sets the breach report, the notice check and the map; the notice check with GDPR Article 13 (12 rules) and the DPDP Act 2023 (7 rules); a map of 53 laws and standards across 13 industries and 5 regions; and a cyber breach report with reporting deadlines, a tick for each report filed and a next-24-hours summary. Three buttons at the top reach each job in one tap: *I've had a cyber breach* (first), *Check my privacy notice* and *Map my compliance*. On phones they sit side by side as three tiles, so none is hidden off-screen. The breach report asks the country only once, with quick buttons in its own card; the *Where is your business registered?* card shows in the notice check and the map, or when you tap **Change**.
- **Languages:** English, Hindi, Bengali, Marathi, Tamil, Telugu, Kannada, Malayalam, Urdu, Spanish, French and German, plus optional machine translation.

## Licence and use

Haq is free to use at [haq.abhisek-goswami.com](https://haq.abhisek-goswami.com). You may also download the official package and run it unchanged on your own device for personal, non-commercial use. The source is public so anyone can check how Haq works, but it is **all rights reserved**: changing it, hosting it for others, embedding it or reusing its code or rule packs needs written permission. Ask by [opening an issue](https://github.com/Abhisek-Goswami-personal/haq/issues). See the licence.

## Privacy

Haq collects no personal data. Read the [privacy notice and imprint](https://haq.abhisek-goswami.com/privacy.html), written for India's DPDP Act 2023 and Rules 2025 and the GDPR.

See [What's new](https://abhisek-goswami.com/haq/whats-new/) for what changed in each release.
