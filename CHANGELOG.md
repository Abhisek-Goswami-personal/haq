# Changelog

## Unreleased

- **Glass look, matched to the website.** The bottom bar on phones, the Report step bar, the Back/Next bar and the menu on larger screens are now frosted glass that lets the page show softly through, with smoother, springier taps. Content cards stay solid so text keeps full contrast, and SOS is unchanged. Phones that turn on *Reduce transparency* or *Increase contrast*, or can't blur, get solid bars; *Reduce motion* turns off the spring. Light and dark.
- **Screen readers hear the result.** After **Show my route**, **Just tell me where to go**, **Show my schemes**, the privacy notice check and the compliance map, the page moved to the result but focus stayed behind, so a screen reader said nothing and the next Tab started at the top of the page. Focus now moves to the result's heading (*Your route*, *Schemes for you*, *Your report*, *What may apply*), and Tab continues from there.
- **Cleaner answers for search engines and AI assistants.** The question-and-answer data on Report, Schemes and Compliance had picked up other boxes on the page, so one "question" was the whole Report form. It now holds only the questions under *Questions about this page*, and a test checks each is one short question with an answer.
- **"Did you know?" stays focused: one in, one out.** Each facts pack now has a fixed size (35 India, 14 business); a new fact replaces an old one instead of growing the list.
- **Small-fraud facts, no promised amount.** The 2027 bank-fraud facts no longer read like "₹25,000 back": the title of the small-fraud fact says part of the loss may come back, and the five-day fact says a separate rule may give partial compensation on strict conditions. The conditions themselves (85% of the loss or ₹25,000, whichever is less, once in your life, losses up to ₹50,000, reported to the bank and to cybercrime.gov.in or 1930 within five days) were re-checked against the RBI's Third Amendment Directions, 2026. In all six languages.
- **Sample notice works offline.** In Compliance, **Try a sample notice** filled the box with the Home page's code when the phone was offline; the sample is now saved with the app, and a file that isn't saved shows a clear message instead of a page's code.
- **Compliance messages in every language.** *Loaded the sample notice…*, *Loaded* with a file's name, *Paste a privacy notice or open a file first* and *Choose at least one law* in Compliance, and *(added by you)* next to a law you add yourself in Report, showed in English whatever language was chosen; they are now in all six languages, and a test checks them.
- **"Did you know?" facts stay checked.** Every fact now records the day it was last checked against its official source and the day it must be checked again (about six months later, or the day a dated fact starts or ends). The build fails if a fact has no official source or no dates, or if its source is news or a law firm's note rather than the law, a regulator or a government site. `python3 -m haq.validate --due` lists the facts to re-check.
- **Two social-media facts link to the official rules.** "Your private photos shared? Apps must act within 2 hours" and "Social media apps have 7 days to fix your complaint" linked to a law firm's summary; they now link to the IT Rules 2021 as updated on 10 February 2026, published by the Ministry of Electronics and IT. The wording was re-checked against that text and stays the same.
- **Compliance: every job one tap away on phones.** The three buttons at the top of Compliance used to sit in one sideways-scrolling row, so on a small phone *I've had a cyber breach* was hidden off the right edge. They are now three tiles side by side, each with an icon, and the breach one comes first. Old links (`#clock`, `#step1`, `#map`) work as before. In all six languages, light and dark.
- **Report: every law easy to read.** In *What the law may say*, laws you haven't ticked were faded to 60%, so their notes were hard to read (about 2.4:1 contrast), even though Haq asks you to read each one. They now stay at full strength, and ticked laws get a soft pink background instead. The old IPC number next to each law ("earlier IPC 504") was in English on every language; *earlier* is now translated in Hindi, Bengali, Spanish, French and German. Complaints sent to authorities keep English, as before.
- **Bank-fraud facts, accurate.** "Did you know?" no longer promises that everyone gets everything back: the titles say when the full refund applies (fraud that wasn't your fault, reported in time), and the 2027 fact says what happens if you were tricked into sharing an OTP or PIN.
- **Breach report, faster in a crisis.** If you haven't said where your business is registered, the breach report asks right there: one tap on India, European Union, United Kingdom or United States shows your deadlines, with no scrolling. Each deadline now has **Draft the notice**: a notice in English with the facts authorities usually ask for (who you are, when you found out, what happened, who is affected, likely consequences, what you are doing), the law and its official source, and a **Copy** button. It is a starting point to adapt; where an authority has its own form or portal, Haq says to use that.
- **For freelancers and sole traders:** under "Where is your business registered?", a line says what to pick if you are not registered: the country where you live and work.
- **Plain words:** in Report, the app card explains what a grievance officer is.
- **Free legal aid link fixed:** NALSA moved its online legal aid form; Haq now links to the new address (from NALSA's own homepage) on Home and in Report.
- **Shorter notice box on phones**, so the next steps stay in reach.
- **Buttons speak as you.** Home and Compliance choices now read in the first person: *I need help*, *I run a business*, *Start my report*, *Show my schemes*, *Check my privacy notice*, *Map my compliance*, *I've had a cyber breach*. Questions still speak to you. Page titles for Report and Schemes stay as they were. In all six languages.
- **Easier for search engines and AI assistants to answer from.** Report, Schemes, Compliance and Community carry their questions and answers as structured data, built from the questions on the page (`scripts/faq_ld.py`, checked by a test). The Compliance description and `llms.txt` mention the registered-country step.
- **Compliance asks where your business is registered, first.** A new question at the top of Compliance: choose India, any of the 27 EU member states, the UK or the US from a list, and add more than one if your business is registered in several. Nothing is chosen for you (Haq no longer guesses from the phone's time zone), and the countries stay on your device. A line then reads *Registered in: Germany, India · Change*. The breach report counts deadlines for every registered region, the notice check ticks the GDPR and the DPDP Act to match (UK: the GDPR check as a close guide; UK and US notice checks are planned for Haq 2.0, and the page says so), and the compliance map lists the laws of every registered region, each labelled with its region, with the clients question as before. "Other countries" is no longer offered as a place of registration; a link asks for your country on the roadmap. Sample businesses and shared links (`home=in,eu`) show as a sample and leave your own answer as it was. In all six languages.
- **Report on phones gets to the first question sooner:** the sample-case picker is one row, and the feature list and the note on how samples were chosen stay on larger screens.
- **Kinder Review step:** one line explains why Haq asks you to confirm the details (complaints go out in your name) and that you can still change anything. In all six languages.
- **Plainer footer:** "each pack checked against its SHA-256 fingerprint" now reads "each pack checked so nobody can change it in secret", in all six languages.
- **Privacy notice:** the help line now offers help "in your language" (was "in Hindi or Bengali").
- **Search data:** the home page no longer links a GitHub profile; Haq links to GitHub only for Discussions and Issues.
- **Brand colours everywhere:** the phone status bar and installed-app colour use Haq pink `#e3165b` (was an older pink), the install splash screen uses the light background, and pink text in dark mode matches the brand guide (`#ff6b9c`).
- **LinkedIn grievance route** now opens LinkedIn's India Grievance Officer Form. LinkedIn no longer lists an email for its grievance officer.
- **Ola terms link** points to Ola's terms and policies page; the old terms address no longer works.
- **Screen readers in every language:** the jump buttons at the top of Compliance were announced as "On this page" in English whatever language was chosen; the label is now translated in all six languages, and a test checks every fixed screen-reader label.
- **Search and AI summaries:** the home page's search-engine data said Haq was in English, Hindi and Bengali only and gave an old version number, and `llms.txt` named 1.1.2. Both now match the app (six languages, 1.1.3), and a test keeps them matched.
- **Official-source watcher:** checks from India first and re-checks the rest from GitHub's servers, with one combined report. Fewer false alarms: pages checked again within a day can't raise an alarm, rotating pages are compared monthly, and sites that block automated checks go on a monthly hand-check list.
- **Easier to read and tap.** On phones, the tab bar's labels are darker so they are readable in bright light. In dark mode, the chosen sample case in *How Haq works* is readable again (it was white on near-white), primary buttons and number badges use a deeper pink behind white text, pink links such as *How were these sample cases chosen?* and the red *Cyber breach report* button are lighter, and the note on the privacy page is easier to read. Filed deadlines in the breach report now turn grey as intended. On touch screens, the 112, 181 and 1098 call links in the red banner have a larger tap area.
- **A deeper SOS red.** The *Open SOS* button, the SOS circle and **Call 112 now** use the deeper SOS red `#d70015`, so their white text is easy to read (more than 5:1). The brand guide lists it.
- **A calmer Review step.** If both *Who checked this?* and the confirmation are missing, both are outlined and listed at once instead of one after the other. The confirmation is now a full-width row that is easy to tap. The note about placeholders shows once a sample case is chosen.
- **Plainer download buttons** in the privacy notice check: **Download report (text)** and **Download data (JSON, for developers)**.
- **Languages listed correctly** in the search-engine summary of Home and in the translation guide: all six built-in languages.
- **A slightly deeper Haq pink.** Buttons and badges use `#e3165b` instead of `#e8175d`, so white text on them passes 4.5:1 (it was 4.46:1). The brand guide lists it.
- **More room on phones in Report.** **Back**, **Just tell me where to go** and **Next** share one row, and **Back** shows only its arrow (screen readers still say *Back*). The bar at the bottom is about half as tall, so more of each question shows.
- **Plainer words about the rules.** The line under Report and Schemes now starts *Rules: … version …* instead of *Rule pack: … v…, source-checked*. The grievance officer line on app cards drops the pack version. In Compliance, the badge reads *Checked against official sources* (was *Source-checked*). All six languages are updated.

## 1.1.3 (2026-12-07)

- **Breach report: tick as you go.** Every deadline in the cyber breach report has an **I've filed this** box. Filed reports turn grey and drop out of the calendar file, and a line at the top sums up the **next 24 hours**: how many are overdue, how many are due, and how many of the total are filed. Ticks are kept for this visit only, and only for the same *found out* time.
- **Just tell me where to go.** In Report, once you've said where and what happened, a **Just tell me where to go** button shows your route straight away. A note says the complaints still have gaps, and **Edit answers** takes you back to add the date, place and proof. The evidence pack says *Not reviewed yet* until you finish the review step.
- **A calmer Compliance header.** The three jump buttons now stand under *What you can do here*, in one row that scrolls sideways on phones, instead of a second list repeating them.
- **Phones and iPads.** Report opens at the top of the page instead of scrolling past the title; on iPad mini and iPad portrait the *How Haq works* steps sit side by side; the walk-through's module tabs keep their words whole on narrow phones.
- **Compliance map:** NIS2 now notes that targeted amendments, proposed in January 2026, are still being negotiated.
- **Privacy notice:** now covers the optional feedback form (what it stores, for how long, and how to have your answers deleted). The app itself still collects nothing.
- **Tests:** a new check fails the build if any language dictionary is emptied or cut short, and the compliance map tests now run on every change.

## 1.1.2 (2026-12-06)

- **Compliance, in three parts.** The Check tab is now *Compliance for your business*: **Check a privacy notice**, **Compliance mapping** and **Cyber breach report**, each a jump button at the top. The header and *What you can do here* describe all three.
- **Every law in one list.** Under *Choose the laws*, a searchable list shows all 53 laws and standards in Haq by region. The GDPR and the DPDP Act are *Checked here* (they set what a privacy notice must say); the UK GDPR and US state privacy laws say *Notice check planned for Haq 2.0*; every other one opens in the compliance map with what it needs.
- **How Haq works, refreshed.** The walk-through on Home shows what each law needs, the proof checklist and shield, the digital FIR, the documents checklist, and for Compliance the notice check, the compliance map with auditor evidence, and the breach clock, all from live pack data. The third tab is now *Compliance*.
- **Clearer tabs.** *What you can do here* on Report, Schemes and Community lists today's features: proof, digital FIR (Zero FIR, FIR form, e-FIR), document ticks, and requesting a feature on the roadmap.
- **Alignment pass.** Jump buttons share one height and centre their text; the breach clock keeps the date and countdown on one line and *Just now* inside its card; Home no longer scrolls sideways at 360 px; tabs fit long German labels on phones.

## 1.1.1 (2026-12-06)

- **Reporting clock.** Compliance opens with *Had a breach or cyber incident?* Enter when you found out, or tap **Just now**, and Haq lists who to tell and by when, soonest first, with a live countdown: CERT-In, RBI, SEBI and DoT (6 hours), NIS2 and the Cyber Resilience Act (24 and 72 hours), DORA (24 hours), the GDPR, the UK GDPR and UK NIS (72 hours), HIPAA (60 days). Deadlines that share a time are grouped; overdue ones turn red with a note to report anyway. Clocks that start later (a DORA classification, an SEC materiality decision, final reports) are listed apart, and duties not yet in force, like the DPDP Act's breach reporting from 13 May 2027, are shown greyed with their start date. It uses the map's region and industry choices; with no industry picked, sector rules carry an *Only if you are in* tag. **Add to my calendar** saves every deadline with a one-hour reminder as a calendar file made on the device. The deadlines live in the map pack (`deadlines`), each with its official source, and are in the downloaded checklist.
- **Haq for the world.** Report and Schemes carry an *India now · worldwide soon* label, with a link to the new roadmap. Haq 2.0, planned for January 2027 (tentative), brings Report, Schemes and Compliance to people worldwide.
- **Roadmap and What's new** on the website, both editable in the CMS, with a Request a feature card.
- **How Haq works, in 3 steps:** the arrows now sit centred in the gap, level with the step numbers.
- **Faster translation:** page changes are translated in one batched pass.
- **Review:** the app's service reads "Uber · Rides: I was the rider (…)" instead of brackets inside brackets.

## 1.1.0 (2026-12-06)

- **Proof that makes your case stronger.** Report now shows a proof checklist that follows what happened: screenshots with the date and profile, the link, the order or ride ID, your in-app ticket, the exact words of a threat, injury photos, a medical report, the child's age, witnesses, CCTV. Items tick themselves when you add the file or detail, or you tick "I have this". If you haven't reported in the app yet, Haq asks and shows that app's own steps.
- **Your case, as a shield.** A shield, Haq's own shape, fills from the bottom as proof is added: Needs more proof, Getting stronger, Strong. The result opens with red notes ("This may not help your case"), green ones ("Add this to make it stronger") and an amber reminder to keep originals. Nothing blocks you.
- **What each law needs.** Under every law, one plain line says what the police will want to use it, written from the official text and marked Source-checked.
- **Answers are kept for your visit.** A reload, a dropped page or an update no longer loses your Report or Schemes answers (files need adding again). Cleared when you close the browser or tap Start over. A new version never reloads the page under you: a small banner offers the update when you're ready.
- **Schemes: the office will ask for.** Tick the documents you have; the count turns green when all are ready.
- **Compliance: an auditor will ask for.** The most used laws and standards (DPDP, CERT-In, GDPR, the EU AI Act, NIS2, the Cyber Resilience Act, DORA, UK GDPR, HIPAA, US state privacy laws, ISO 27001, SOC 2, PCI DSS) say what an auditor or regulator will ask to see, also in the downloaded checklist.
- **Spanish, French and German.** Every page, result, draft, scheme, daily fact and compliance map entry is now also in Spanish, French and German, built in and offline, next to English, Hindi and Bengali. On phones the language switch becomes a compact menu so six languages fit. FIR forms for Indian police stay in English.
- **Type in any of the six languages.** Report picks up words like slap, knife, threat or "hacked my account" in Spanish, French and German too (accents optional), and suggests answers and laws, as it already did for English, Hinglish, Hindi and Bengali.
- **Haq offers your browser's language,** inside the page, the first time you open it, even when the browser's own translate prompt is turned off. Other languages get a pointer to the i help. Nothing is sent; the choice is remembered on the device.
- **Compliance map: your company and your clients.** Pick where your company is (a first guess comes from the phone's time zone) and where your clients or users are: only your region, any mix of India, the EU, the UK, the US and other countries, or all of them. Each law says whether it is listed because of your company or your clients, and a short box explains how the GDPR, the UK GDPR, US rules and India's DPDP Act can reach a company based elsewhere. For an Indian company with clients abroad, the DPDP card shows the outsourcing carve-out in Section 17(1)(d). Results update as you change a choice. Three sample businesses fill the map in one tap: an Indian fintech with customers in India (same country), an Indian SaaS company with clients in the EU, UK and US (clients abroad), and an EU AI start-up with clients worldwide (global). The same region twice changes nothing. Links: `compliance.html#map&industry=tech&home=in&clients=eu,uk`; older `region=` links still work.
- **Home: For you and For your business.** "What do you need?" now lists everything in two groups: For you (Report, Schemes) and For your business (a new card for the compliance map, and the privacy notice check). The bottom tabs are unchanged. On phones, the language menu shows a globe so it reads as the language switch.
- **Sample cases use placeholders, not names.** Every Report sample now fills in `<your name>`, `<your phone number>` and `<your address>` instead of made-up names and numbers, and names shown in apps read `<name in the app>`. A note under the sample picker says so, and the complaints show a reminder to replace them until you do. The name and contact boxes now hint "Your full name" and "Your phone number and address".
- Dunzo removed from the app directory: its app and website went offline in January 2025. Found by the link check.
- **Report: guide, don't block.** Only where it happened, what happened and the Review confirmation are required. Review now has an Edit button on every line and a "Your complaint will be stronger with" row of + chips (who it happened to, the date, who did it, your name, how to reach you) that jump to the field; all optional. The step bar can't skip past a required answer, and a missing one is outlined in place, never a pop-up. One-line hints sit under the questions people hesitate on: your role on an app, who it happened to, and the details step.
- **FIR form asks only for what's missing.** Downloading the FIR information opens a short sheet with just the FIR details still empty (your name, phone and address, date, time, place, what happened). Add them, or print with blank lines to fill in by hand. Sample placeholders always print as blank lines.
- **Schemes:** every answer stays optional; results show a tip when age or work status is missing, an Edit answers button sits next to the results, and impossible values (an age over 120, negative income) are pointed out.
- **Rule pack label:** "community draft" now reads "Source-checked": written from official sources and checked against them every week, not yet reviewed by a lawyer. A lawyer's review still marks a pack as verified.
- Report error messages are now translated in every language. The "Person involved" hint no longer uses a sample name.
- **Opening screen:** the welcome with Get started now shows each time Haq is opened (once per visit) and opens the app by itself after 15 seconds, with a bar showing the time left, on phones and computers. Tap Get started to go in at once.
- **Did you know? goes worldwide for businesses.** 14 new facts on laws that reach companies across borders: GDPR (72-hour breach reports, access requests, reach outside Europe, fines), the EU AI Act (banned uses, AI training for staff), NIS2, the Cyber Resilience Act, the UK GDPR, HIPAA, the CCPA, the SEC cyber rules, COPPA and India's DPDP outsourcing carve-out. Every third fact on Home is one of them; each has an example and its official source, in all six languages. Pack: `packs/awareness/global.json`. The rest of the app (Report, Schemes, SOS) stays focused on India.
- New questions: "Which countries does it cover?" on Home and "My company is in India but my clients are abroad. Which laws apply?" on Check, in all six languages.

## 1.0.1

- **Watcher runs once a week**, on Mondays at 11:00 IST, so it can run from a workstation in India. A self-hosted runner also keeps the page fingerprints on its own disk, in case GitHub's cache expires between runs.
- POCSO Act links now point to its India Code page; the old Ministry of Women and Child Development PDF no longer loads.
- **Check: compliance map for businesses.** Pick one or more of 13 industries (from automotive and healthcare to artificial intelligence and environment and sustainability) and where you operate (India, EU, UK, US or other countries). Haq lists the laws and the standards that may apply, 53 in all, each with what it covers, when it may apply, its key dates and its official source: for example DPDP and CERT-In, GDPR, the EU AI Act (with the Digital Omnibus dates), the EU Cybersecurity Act, NIS2, the Cyber Resilience Act, DORA, HIPAA, TISAX, ISO 27001, SOC 2, ISO 14001 and ISO 42001. A security checklist for every business covers finding and fixing known vulnerabilities (CVEs) by kind of tool, never by brand, and the reporting clocks to know. Tick it on the device, download it as Markdown, or print it. Links like `compliance.html#map&industry=automotive&region=eu,in` open a ready map. English, Hindi and Bengali; works offline. Pack: `packs/map/world.json`, written by `scripts/make_map_pack.py`.
- **Watcher:** also checks the official source of every law and standard in the compliance map, the EU AI Act and Cybersecurity Act policy pages, and the vulnerability lists the checklist points to.
- **Report: who it happened to** is now one choice: a man, a woman, a child, a transgender person, a group of people, or prefer not to say. A group lists who it includes, in any mix of women, men, children and transgender persons, so a mother and her daughters bring up both the women's protection laws and POCSO. "Targeted for being LGBTQ+" can be added to any choice, and the person can be described for any choice. New sample: Men harassed a mother and her daughters.
- Documentation links in the app now open the knowledge base, and each page's "Read the full documentation" opens that feature's guide.

- Report: for an app Haq doesn't know, the message now confirms your answer to Did you pay? and says which route you will get.
- Privacy notice: a short line in Hindi and Bengali explains why the notice is in English and where to get help.
- Footer help links fixed: Having trouble? opens the knowledge base, Still stuck? opens the help contact, Request a feature and Ask for this app go to the Ideas board on GitHub Discussions, and Join the community opens Discussions directly. Privacy contacts point to the help contact instead of the hiring contact section.
- **Bank fraud facts follow RBI's new rules.** RBI withdrew its 2017 circular on unauthorised electronic transactions; the rules moved into its Responsible Business Conduct Directions, 2025, and change for commercial banks from 1 January 2027 (Third Amendment Directions, 2026). Until 31 December, Haq shows the current 3-day and 10-day rules with the new source. From 1 January it shows the new rules: report within 5 days, an answer within 45 days, and one-time compensation of up to ₹25,000 for small frauds in 2027. Facts can now carry start and end dates, so the switch happens on the phone by itself. Found by the source watcher.
- **Source watcher fixed.** It now keeps its fingerprints in the Actions cache (it never saved them before), runs Monday and Thursday, ignores counters and clock times, double-checks a change before raising an issue, and writes a summary on every run.
- **Haq's own logo**: a white shield with an H whose crossbar becomes a tick, drawn as shapes so it looks the same everywhere. It is now the app icon and the header mark. Brand guide: `docs/brand.md`.
- **Welcome**: the logo appears first, then "Haq", then "Your data, your rights", then the rest. Get started opens the app.
- **Home**: an animated picture that loops through four ideas: your data stays on your phone, report, did you know, schemes.
- "See how Haq works" plays by itself while it is on screen, pauses when you scroll away and stops once you touch it. Off for reduced motion.
- Selected and pressed buttons dim slightly and lift with a soft shadow. The bottom tab bar on phones is a floating glass pill.
- Alignment fixes for the logo, the 1, 2, 3 step numbers and the settings gear. Tapping Get started turns the welcome away like a book cover while the app rises into place. Each time you open Haq, a short logo opening plays first (once per visit, tap to skip), with the app hidden until it ends; the full welcome appears only the first time. The red SOS strip stays visible throughout.
- **Troubleshooting**: a "Having trouble?" section on Home, a full guide in `docs/troubleshooting.md`, and links to the documentation and tips at the end of every page's questions.
- Footer: copyright for the Haq app, name and logo, with links to the imprint and the brand guide. "Who made Haq" now says it is made by Abhisek Goswami, with research from official sources and help from generative AI.
- Phones: a floating, see-through bottom tab bar laid out as a 5-column grid (Home, Report, Schemes, Check, Community) with large touch targets, shadows and a clear active tab; compact header with the translation settings in a pop-up, Back and Next always in reach in the wizards, and shorter text boxes.
- Home: a clearer opening. "What do you need?" says when to use each module, what you get and how long it takes, followed by "How Haq works, in 3 steps".
- "See how Haq works" now covers all three modules (Report, Schemes, Privacy check) in an app-style preview with a progress bar.
- Schemes: links such as `benefits.html#example=farmer` open a sample person. Report and Schemes also react when the link changes, and Start over clears it.
- Look and feel: softer shadows, press and hover effects, smooth step transitions. Turned off for people who ask their device for reduced motion.
- Fix: status pills on the Privacy check page show green, orange and red again instead of all pink.
- Report: **live location record** for in-person incidents. One tap follows the device's GPS until it is accurate (or 25 seconds), then records the position, accuracy, altitude if known, the exact time (local and UTC), the nearest town and a SHA-256 fingerprint of the record. It goes into the complaints and evidence pack only if the person sends them.
- Report: a **Town or city** box that suggests from a built-in list of 127 Indian cities and towns as you type, all on the device. Picking one adds the town's approximate centre if there is no GPS or Maps location yet.
- Report: **urgent help the moment it matters**. Turning on "Is anyone in danger right now?" opens a full-screen prompt to call 112 (with 181 and 1098); turning on "Was anyone injured?" opens one for a 108 ambulance and asks for a medical report. A red banner with call links stays at the top while either is on.
- **Full-screen demo player.** "Watch full screen" plays the demo like a video, moving through every sample by itself. On laptops and phones held sideways it shows the steps beside the app; on phones held upright the app fills the screen. It uses the browser's full-screen mode where allowed and a full-window view elsewhere (for example on iPhone). Esc or ✕ closes it.
- **More premium look.** A refined palette in the same family as abhisek-goswami.com, a deeper pink gradient, a dark showcase panel for the demo, and a hero illustration. Emoji icons are replaced by Haq's own drawn icon set (`app/icons.js`).
- **Language switch:** a segmented EN · हि · বা pill with a sliding highlight, and a gear button for translation settings.
- **Sample bars** on Report and Schemes are now cards with an icon, a short explanation, a styled menu and a Start over button.
- **SOS: "Is it happening right now?"** A red card at the top of Report (and "Open SOS" in the emergency strip on Report and Home) opens a full-screen SOS screen: a big **Call 112** button, live location only after the person taps "Yes, use my location", and one-tap **Call**, **Text my location**, **WhatsApp** or **Share** for someone they trust, with the message ready. Nothing is called or sent without the person's tap; the contact is remembered only if they tick the box. "I'm safe now" carries the location into the report.
- SOS also recommends installing the Government of India's **112 India** app in advance, for automatic alerts.
- Privacy notice: covers the optional remembered SOS contact and messages sent from the SOS screen (still 12/12 GDPR, 7/7 DPDP).
- **You choose the laws.** On the route page every law shows a **Source** link to its official text. Nothing is ticked at first: read each one and tick what fits, or use **Select all** and **Clear**.
- **Schemes:** every card now shows **Documents needed** with green ticks and specific wording (whose document, and exactly what is needed), **How to apply**, and **If something goes wrong** with the scheme's own grievance route and its source, plus CPGRAMS as the next step.
- **Weekly source check** now also watches every scheme's official page and grievance page, so changes to documents or complaint routes are flagged.
- **Plain language everywhere on Schemes:** every scheme's benefit, cost, how to apply and the reasons a scheme doesn't fit are rewritten in everyday words (for example, "Just ₹20 a year (less than ₹2 a month). Your bank takes it from your account once a year."). Facts and amounts are unchanged.
- **Work status made clear:** the Schemes question is now **Your work status**, grouped as Employed, Self-employed, Unemployed and Not working, with a new **government or PSU job** answer that is mapped to the scheme rules (for example, PMMVY does not cover women with a regular government job).
- **Ten sample people** (four new: a shop owner, someone looking for work, a pregnant government teacher and a 52-year-old domestic worker).
- **Sample people explained:** on Schemes, each sample person now says why it was chosen (which scheme rules it shows), with a list of all six.
- **Clearer home page FAQ:** every answer rewritten in plain, precise language (for example, it is the app's grievance officer who must resolve a complaint within 7 days, or one month for ride and delivery apps).
- **What's new banner** on the home page for 1.0.1 (closing it is remembered on your device only).
- **Clearer phone layout, in the spirit of iOS:** the home page's three modules are now a compact list with icons and chevrons, the 1.0.1 banner is one line, the three steps sit side by side, trust chips and sample cases swipe in one row, and taps give a press effect. The home page is about 30% shorter on phones.
- **The demo plays like a video:** each step is scaled to fit its frame, so the whole step is visible at a glance with no scrolling, on phones (upright or sideways) and laptops.
- **Demo player keeps its shape:** a 16:10 frame on laptops and tablets, a frame that fits the screen on phones, and content that scrolls inside instead of stretching it.
- **Search and AI assistants:** clearer titles, canonical links, `robots.txt`, `sitemap.xml`, `llms.txt`, structured data (WebApplication, FAQ, breadcrumbs) and a **Questions people ask** section on the home page.
- **Share preview:** links to Haq now show a picture card (1200×630) with the title and description on WhatsApp, LinkedIn, X and others.
- **FIR information (PDF), as per law:** the download now follows the police First Information Report form (NCRB IIF-I, under Section 173 BNSS), items 1 to 15, with the informant's details filled and police-only items marked. A last page asks for registration (as a **Zero FIR** if needed), a free copy (173(2)) and a woman officer where the law requires, and lists the person's rights, including the Superintendent of Police route (173(4)).
- **Digital FIR steps:** in SOS and in the PDF, how to report online (cybercrime.gov.in and 1930, or the state police portal through digitalpolice.gov.in) and the rule to sign within three days (173(1)(ii)).
- **SOS step 4, "Report it at any police station":** name, phone and what happened, then download the FIR information.
- **Hindi and Bengali everywhere, offline:** the Report routes, platform rules, laws and notes, scheme details, documents, grievance routes, the FAQ, the banner, SOS and the FIR PDF now come in Hindi and Bengali without any server. Only names, numbers and web addresses stay in English.
- **How the sample cases were chosen:** a short note on Report.
- Fix: the radio circle in Schemes answers now sits beside its text, not above it.
- Fix: on phones, the machine-translation button moved into the ⚙ settings so it no longer covers the banner.
- **Laws suggested from what you write:** while you describe what happened, Haq picks out words in English, Hinglish, Hindi or Bengali (for example "slapped", "थप्पड़", "চড়", "knife", "hacked") and suggests the matching answer and the laws it would bring in. Nothing changes until you tap **Yes, add this answer**. All on your device.
- **More of the IT Act, 2000:** getting into an account or phone without permission (Section 66 with 43), identity theft (66C), cheating by pretending to be someone else online (66D, with BNS 319(2)) and sexually explicit material (67A), with two new questions. For anything online, a note that Section 66A was struck down in 2015 and can't be used.
- **New apps:** Swiggy, Blinkit, Zepto, Urban Company and Ola, each with how to report in the app, its grievance officer and the legal deadline.
- **For the people who work on these apps too:** on ride, delivery and home-service apps (including Uber, Rapido and Zomato), Haq asks who you are on the app. Delivery partners, drivers, captains and service professionals get their own steps: the partner app's help or SOS, the grievance officer, and the state labour department or a gig workers' union. The app rules now cover abuse by anyone on an order or ride.
- **Two new sample cases:** a Zepto delivery partner hit by a customer, and an Urban Company beautician harassed at a booking.
- **Security testing before release:** script injection in every field, poisoned links, stored values and rule packs, clickjacking, data leaving the page, and a tampered pack. See `docs/security.md` and `security/run.sh`.
- Fix: the optional whole-page translation no longer sends anything you typed (such as a place or an SOS contact's name shown on the page).
- Fix: in Hindi and Bengali, typed words like "toString" are no longer mistranslated.
- **Welcome to Haq:** a short animated welcome on the first visit ("your data, your rights"), shown once.
- **Did you know?** Home shows one plain-language fact about a law or your privacy, with a real-life example and the official source, changing twice a day. 32 facts to start (police and FIRs, arrest rights, free treatment, online harms, bank fraud, consumer rights, RTI, workplace harassment, domestic violence and the DPDP Act), in English, Hindi and Bengali.
- **One feature per tab:** large titles, "What you can do here" and each tab's own questions. Home adds general questions, including where screenshots and proofs go.
- **Help footer on every page:** report an issue, read the guide, contact, request a feature, join the community. Other GitHub links moved to the Community page.
- **Dark mode switch** (light by default), in soft greys rather than pure black.
- **Hindi and Bengali on every page,** now including the Home demo, the privacy check's rules and fix tips, the Community page and screen-reader labels.
- **No arrows on links** that open another page; a stronger red and white SOS button.
- Proofread every screen.
- **An "i" button for translation** on every page: how to read Haq in your language, in plain words. Hindi and Bengali are built in; for other languages, use your phone's or browser's own Translate (with a privacy tip), or Haq's private page translation with a LibreTranslate key.
- **Any app, not just the listed ones:** "Another app or website" now searches a built-in list of about 50 apps as you type (on your phone; the name isn't sent anywhere). Social media contacts come from the Government of India's grievance officer list. If Haq doesn't know the app, one question ("Did you pay for something on this app?") picks the route: the National Consumer Helpline for paid services, or the Grievance Appellate Committee and cyber crime portal for social media. A step-by-step guide explains how to report on any app, find its grievance officer and know the deadlines, and a link asks for the app to be added.
- **Cleaner, lighter look on phones and laptops:** one light theme in soft grey and white, the device's own system font, calmer colour, an iOS-style language switch and tab bar (frosted glass, with the current tab in pink instead of a solid block), colour-coded icon tiles (Report pink, Schemes blue, Check green), a light "See how Haq works" panel, a calm but clear SOS card, form fields that light up when you type, and smoother motion that stays still for people who ask their device for less. Content and features are unchanged.
- No security settings changed.

## 1.0.0: first stable release (2026-12-04)

- Name: **Haq: your right, your data**.
- Community page with links to GitHub Discussions (questions, ideas, general), issues, reviewing and translating, plus a clear warning not to post personal cases publicly. A Community button on every page.
- Report: "Anyone (any gender or age)" and "Someone else (describe)" options for who it happened to; a name box for "Another app or website".
- Report: choose the laws. Tick or untick each matched law, add others from the full list, or type your own section; only the ticked laws go into the complaints and the evidence pack.
- Report: 14 example cases, including LinkedIn, Facebook impersonation, morphed images, school bullying, a man harassed at work, a gay couple attacked, an elderly man threatened and Uber Eats.
- Laws: unwanted touching of anyone now shows BNS 131 (criminal force).
- Review line: packs no longer name a person as reviewer. Until a lawyer or legal aid service reviews a pack, Haq says "Written from official sources; not yet reviewed by a lawyer", so nobody mistakes it for a legal review.
- Service worker loads fresh files when online, so updates never mix old and new files.
- Privacy notice (PRIVACY.md and a Privacy page): Haq collects no personal data. It passes Haq's own GDPR (12/12) and DPDP (7/7) checks, and CI keeps it that way.
- Security: stricter headers (HSTS includeSubDomains, Cross-Origin-Resource-Policy, manifest-src and worker-src), and the translation server setting accepts only http(s) addresses.
- Report: disclaimer box centred.
- Licence: all rights reserved. The source is public so anyone can check it; anyone may use the hosted app, or run the official package unchanged on their own device for personal, non-commercial use. Anything else needs written permission. Every change to `main` needs the owner's approval (rulesets and CODEOWNERS).
- Home page: interactive **See how Haq works** demo that runs the real rules on four sample cases, with a button to open each case in Report (`report.html#example=…`).
- Privacy notice and imprint: imprint, children, security and breaches, a 90-day maximum for grievances (DPDP Rules 2025) and notice language. `scripts/privacy_page.py` rebuilds the page from PRIVACY.md and re-runs the checks.
- Docs: install steps for the download package, a note on "third-party app" security warnings, the integration guide's code updated to the current engines and tested, and the deploy guide updated for rulesets.
- Includes everything in 0.4.0.

## 0.4.0: Report anywhere, six platforms, LGBTQ+ and children (2026-12-04)

- **Report rebuilt as six steps** (Where, What, Who, Details, Proof, Review) with a live panel of the laws that may apply.
- **Abuse anywhere:** in person or on an app. Location from the device's GPS or a pasted Google Maps link, kept on the device.
- **Abuse types:** sexual harassment or abuse, physical assault, verbal abuse or threats, online bullying, or something else.
- **Who it happened to:** women, children under 18 (POCSO, IT Act 67B, JJ Act 75, child helpline 1098), transgender persons (Transgender Persons Act 18(d), with the 2026 amendment noted) and people targeted for being LGBTQ+.
- **Six platforms:** Instagram, Facebook, LinkedIn, Uber, Rapido, Zomato, with rules, report steps, grievance officers and deadlines.
- **Corrected:** social media grievance officers must now resolve complaints within 7 days, not 15 (IT Rules amendment in force from 20 February 2026).
- **Review step:** reviewed by me or by a lawyer (name and Bar enrolment number go into the complaints).
- **Sending:** email complaints open with everything filled in; portal complaints are copied with one tap; police complaints download as a PDF.
- **Examples:** "Try an example" on Report (6 cases) and Benefits (6 people), and an example in every field.
- **Benefits:** transgender certificate, Ayushman Bharat TG Plus, SMILE scholarship and Garima Greh; a live counter of matching schemes.
- 38 engine tests, plus browser checks of every step on desktop and mobile.

## 0.3.0: Benefits, languages, Uber services (2026-12-04)

- **Benefits module for India:** 10 central schemes (e-Shram, PM-SYM, APY, PMJJBY, PMSBY, Ayushman Vay Vandana, PM-JAY, PM-KISAN, PMMVY, National Scholarship Portal) sorted into "may be eligible", "worth checking" and "not a match", with reasons, documents and official links. Links to myScheme for state schemes.
- **Languages:** built-in Hindi and Bengali labels, offline. Optional machine translation of the whole page through a LibreTranslate server you choose; typed details, drafts and files are never sent.
- **Uber services:** Rides now shows Uber India's grievance redressal email and the 24x7 safety helpline. Uber Eats explains that it has not operated in India since January 2020 and routes you to the consumer helpline.
- Integration guide: links, CI checks, the JavaScript engines, your own rule packs and self-hosting.
- Offline: every rule pack is cached on the first visit, so all modules work offline.
- Validator checks benefits rules, service contacts and emails. 10 new tests.

## 0.2.0: Report module (2026-12-04)

- **Report module for India:** two incident types (abuse by a cab or bike-taxi driver; abusive, sexual or threatening messages online).
- **India criminal-law pack:** BNS sections with old IPC numbers, BNSS e-FIR and Zero FIR, BSA electronic evidence, IT Act.
- **Platform packs:** Uber and LinkedIn: community rules, report steps and grievance contacts.
- **Escalation ladder** with legal deadlines, official links and drafts to copy for the platform, the grievance officer and the police.
- **Evidence pack** with SHA-256 file fingerprints, printable as PDF or saved as one file.
- **Free legal aid** (NALSA, 15100) in every report.
- **Review field** on every rule pack: who reviewed it, as what, and when.
- **Integrity:** a manifest with SHA-256 fingerprints for every pack, optional Ed25519 signing, offline support.
- **Pipeline:** pack validation, weekly source watcher, code-owner approval, Cloudflare deploy, docs refresh hook.

## 0.1.0: Compliance module (2026-12-04)

- Privacy notice checker for GDPR Article 13 (12 rules) and the DPDP Act 2023 (7 rules).
- Browser app and command-line tool, sharing the same tested logic.
