---
title: Report module
description: Report abuse anywhere, in person or on an app. Laws that may apply update as you answer, and the route gives ready complaints by email, portal or PDF.
order: 3
---

The Report module helps someone who faced abuse turn it into proof and a clear route to action. It works for abuse **in person** (on the street, at home, at work) and **on an app or website** (social media, or a ride or delivery booked on an app). Haq never sends anything: the person decides what to send, and sends it themselves.

## The six steps

| Step | What the person does |
| --- | --- |
| 1. Where | In person, or on an app. For an app, they pick it from the list: Instagram, Facebook, LinkedIn, Uber, Ola, Rapido, Zomato, Swiggy, Blinkit, Zepto, Urban Company, or another app. The platform's rules, grievance officer and deadline appear at once. For ride, delivery and home-service apps, Haq also asks **who they are on the app**: the customer, or someone who works on it (a delivery partner, driver, captain or service professional). Each gets its own steps: customers use the app's Help section and the consumer routes; workers use the partner app's help or SOS, the company's grievance officer, and their state labour department or a gig workers' union. The laws, police and legal-aid routes are the same for everyone. For in-person abuse and for rides and deliveries, they can record the location with **Use my live location** (GPS, with accuracy, time and a fingerprint), pick the town from on-device suggestions, or paste a Google Maps link. |
| 2. What | Sexual harassment or abuse, physical fight or assault, verbal abuse or threats, online bullying, or something else (with a description). More than one can be chosen. |
| 3. Who | Anyone, a woman, a child under 18, a transgender person, someone targeted for being LGBTQ+, or someone else (described in a box). Then quick yes/no questions: danger, threats, injury, weapon, being blocked, repeated contact, private images, account or phone misuse, pretending to be someone else, false claims, public place. |
| 4. Details | Date, time, references, the person involved, what happened, witnesses. Every box shows an example. While the person writes what happened, Haq suggests answers and laws from their words (see below). |
| 5. Proof | Files get a SHA-256 fingerprint on the device. |
| 6. Review | "I reviewed it myself" or "A lawyer reviewed it" (with the lawyer's name and, optionally, Bar enrolment number), and a confirmation that the details are true. A short line above the confirmation explains why it is asked: complaints go out in the person's name, and they can still change anything. |

Once steps 1 and 2 are answered, **Just tell me where to go** appears between **Back** and **Next** and shows the route at once (on phones, the three share one row and **Back** shows only its arrow, so the bar covers less of the screen): the remaining steps are skipped, a note says the complaints have gaps, and **Edit answers** goes back to fill them. The evidence pack then says *Not reviewed yet*.

A panel beside the steps (at the top on phones) shows **the laws that may apply**, updating with every answer. On the route page, every law that may apply is listed with a short explanation and a **Source** link to its official text (India Code for the BNS, IT Act and JJ Act, the Ministry of Women and Child Development for POCSO). Nothing is ticked at first: the person reads each law and ticks the ones that fit what happened, or presses **Select all** (and **Clear** to start again). They can also add others from the full list or type a section themselves. Only the ticked laws go into the complaints. **Try a sample case** fills in a sample case, which is useful for testing and for seeing what a finished report looks like. A link can open a sample case directly: `report.html#example=uber-driver` (the IDs are listed in `EXAMPLES` in `app/report-engine.js`). The home page's **See how Haq works** demo uses these links.

## How the route is sent

| Route | How Haq helps |
| --- | --- |
| Grievance officer with an email address | **Open email, complaint filled in**: opens the mail app with the recipient, subject and complaint ready. |
| Online portal (cyber crime, NCW, GAC, consumer helpline, Meta's grievance form) | **Copy complaint and open the portal**: these portals can't be filled in from another site, so Haq copies the complaint for pasting. |
| Police | **Download complaint (PDF)**: a signed-ready letter with the facts, the laws that may apply and the list of evidence files. |
| Helplines | One-tap call buttons: 112, 181 (women), 1098 (children), 14490 (NCW), 1930 (cyber fraud), 1915 (consumer), 15100 (legal aid). |

## Apps without a full Haq pack

Haq can't have full steps for every app, so "Another app or website" still leads somewhere useful.

**1. Search as you type.** The name box suggests apps from a built-in list of about 50 apps used in India (`packs/directory/india.json`). The search runs on the phone, so the name never leaves it. Spaces, capitals and common short names don't matter: "snap chat", "twitter", "insta" or "instamart" all match.

- **Apps with a full pack** (for example "instamart" > Swiggy) use the full steps, rules and roles.
- **Apps in the list** get their type, the right legal deadline and the official grievance contact where one is published. Contacts for social media apps come from the Government of India's list of grievance officers on gac.gov.in (WhatsApp, YouTube, X, Snapchat, ShareChat, Quora, JioChat, Josh, Telegram). Flipkart's comes from its own grievance page. For other apps, Haq links to the app's own website and says where to look.

**2. One question when Haq doesn't know the app:** "Did you pay for something on this app, such as an order, a ride, a booking or a service?"

| Answer | Route |
| --- | --- |
| Yes, I paid | Report in the app, then its grievance officer (reply within 48 hours, resolved within **one month**, Consumer Protection (E-Commerce) Rules 2020), then the **National Consumer Helpline** (1915, consumerhelpline.gov.in) |
| No, it's social media, chat or a game | Report in the app, then its grievance officer (reply within 24 hours, resolved within **7 days**, IT Rules 2021), then the **Grievance Appellate Committee** (gac.gov.in, within 30 days), and the **National Cyber Crime Reporting Portal** |
| Not sure | The general route, which can be changed at any time |

Police, the FIR information PDF, helplines, NCW and free legal aid are offered for every app, as always. Haq never guesses an app's own rules, so none are shown for apps without a full pack.

**3. Step-by-step guide in the app.** Under the name box, **How to report on any app, step by step** explains, in all twelve languages:

1. Save the proof first: screenshots of the profile, messages or posts, and the order or booking, with date and time; copy the profile link.
2. Report it inside the app: Report, Help or the ⋯ menu; otherwise Settings > Help or Support. Save the ticket number.
3. Find the grievance officer: every app used in India must name one. Look in Settings, Help, Legal, Terms or Privacy, or at the bottom of the website. Big social media apps are on gac.gov.in.
4. Write to the grievance officer with what happened, when, the account or order, the ticket number and the evidence pack (Haq prepares the complaint).
5. Know the deadlines: 7 days for social media and messaging; one month for shopping, ride, delivery and booking apps.
6. If the app doesn't help: the Grievance Appellate Committee for social media (within 30 days), or the National Consumer Helpline for something paid for.
7. If it is a crime, don't wait for the app: cybercrime.gov.in (1930 for money fraud) or any police station.

**4. Ask for the app to be added.** A link opens a new idea on Haq's GitHub Discussions titled "Add app:" followed by the name. Nothing is sent unless the person opens it and posts. The weekly check watches the government list and the grievance pages in the directory.

## Suggestions from what the person writes

While someone types what happened, Haq reads the words on the device and suggests answers they haven't given yet, with the laws each answer would bring in. For example, "slapped", "थप्पड़" or "চড়" points to physical assault (BNS 115(2), BNS 131); "knife" to a weapon (BNS 118); "hacked my account" to IT Act 66 and 66C. The suggestions appear under the text box and in the laws panel. Nothing changes until the person taps **Yes, add this answer**, which ticks the matching answer, so the routes update as well (for example the 108 ambulance prompt for an injury).

The words live in the rule pack (`text_hints` in `packs/report/india.json`), in English, Hinglish, Hindi, Bengali, Marathi, Tamil, Telugu, Kannada, Malayalam, Urdu, Spanish, French and German. Latin-script words match the start of a word, with or without accents ("agresion" finds "agresión"). A word ending in `=` must stand alone, so "bus" doesn't match "business". Words like बस and বাস are left out because they usually mean something else ("enough", "live"). Suggestions are hints, not findings: the person decides what is true. A word ending in `~` is a loose word ("online", "whatsapp"): it counts only next to a firm word about what happened, or when two loose words of the same answer appear, so "online order" suggests nothing. A word right after "not", "never" or "nobody" is skipped ("he did not hit me"). `tests/test_report_words.mjs` holds 221 typed lines with the answers a careful reader expects; the build fails if fewer than 95% of suggested answers are right. Search opens Report with the typed words after the `#` (`report.html#said=…`), which fills "What happened, in your own words" on the phone.

## Laws covered

| Situation | Laws that may apply |
| --- | --- |
| Verbal abuse, insults | BNS 352 (IPC 504); BNS 296 (IPC 294) in a public place |
| Threats | BNS 351 (IPC 503, 506) |
| Physical assault | BNS 131 (IPC 352), BNS 115(2) (IPC 323); BNS 117(2) (IPC 325) for serious injury; BNS 118 for weapons; BNS 126(2) (IPC 341) for being blocked |
| False claims | BNS 356 (IPC 499, 500) |
| Private images | IT Act 66E; IT Act 67 for obscene material online; IT Act 67A for sexually explicit material |
| Account or phone misuse | IT Act 66 (with section 43), IT Act 66C (identity theft) |
| Pretending to be someone else | IT Act 66D (cheating by personation online), BNS 319(2) (IPC 419) |
| Women | BNS 74 (IPC 354), 75 (354A), 77 (354C), 78 (354D), 79 (509) |
| Children under 18 | POCSO Sections 7–8 and 11–12, IT Act 67B, Juvenile Justice Act Section 75. POCSO protects children of every gender, and anyone who knows of a sexual offence against a child must report it (Section 19). |
| Transgender persons | Transgender Persons (Protection of Rights) Act, Section 18(d). Since 25 May 2026 the Act covers a narrower group of people; the amendment is being challenged in the Supreme Court. |
| LGBTQ+ | No separate offence exists for abuse aimed at sexual orientation, so Haq shows the general laws and says so plainly. |

For anything online, Haq notes that IT Act section 66A was struck down by the Supreme Court in 2015 (Shreya Singhal v. Union of India), so no one can be charged under it.

Haq also notes that the BNS sections on sexual harassment protect women, so for an adult man it points to the general laws on hurt, threats, obscene material and privacy.

## Platform deadlines

- **Social media (Instagram, Facebook, LinkedIn):** the grievance officer must acknowledge within 24 hours and resolve within **7 days** (IT Rules 2021, Rule 3(2), as amended from 20 February 2026). Complaints about intimate or morphed images must be acted on within 2 hours. Appeals go to the Grievance Appellate Committee within 30 days.
- **Rides, deliveries and home services (Uber, Ola, Rapido, Zomato, Swiggy, Blinkit, Zepto, Urban Company):** as e-commerce platforms, the grievance officer must acknowledge within 48 hours and resolve within **one month** (Consumer Protection (E-Commerce) Rules 2020, Rule 4(5)). This deadline is for consumers, so Haq leaves it out when the person works on the app.
- **Uber Eats** has not operated in India since January 2020, when Zomato bought it, so Haq says so and points to the consumer helpline.

Grievance contacts come from the Government of India's list on gac.gov.in where possible. Swiggy's grievance officer comes from its own terms of use. Where a contact comes only from consumer complaint sites (Uber, Ola, Zomato, Rapido, Blinkit, Zepto, Urban Company), Haq says so next to it and says to ask in-app support if the address bounces.

## Evidence in court

Screenshots and chats are accepted in court with a certificate under Section 63 of the Bharatiya Sakshya Adhiniyam (BSA), which replaced Section 65B of the Evidence Act. The evidence pack lists every file with its SHA-256 fingerprint, so anyone can check later that a file was not changed.

## Location, for in-person incidents

Location is optional and never leaves the device unless the person sends a complaint that includes it.

- **Use my live location** follows the device's GPS for up to 25 seconds, stopping early once it is accurate to 15 m. It records the position, accuracy, altitude if the phone gives it, the exact time (local and UTC), the nearest town, and a SHA-256 fingerprint of the record, so the person can show later that it was not changed. This is most useful if they are still where it happened.
- **Town or city** suggests from a built-in list of Indian cities and towns (`app/places-in.js`) as you type. Nothing is looked up online. If there is no GPS or Maps location yet, choosing a town adds its approximate centre, clearly marked as approximate.
- **Paste a Google Maps link or coordinates** still works, for a place the person is not at now.

## SOS: when it is happening right now

A red **Is it happening right now?** card sits at the top of the Report page and opens Report's full-screen SOS screen (`report.html#sos`). The emergency bar at the top of Haq has three buttons instead: **SOS** opens Intelligent SOS, **Cyber fraud** opens Scam (in India it calls the national cyber fraud line 1930 straight away), and **Data breach** opens the reporting clock. Every step waits for the person's tap:

1. **Call 112 now** opens the phone's dialler with 112 ready. The screen also mentions that on many smartphones, pressing the power button 3 times quickly starts a 112 panic call.
2. **Share where you are.** Only after the person taps **Yes, use my location** does Haq read the GPS. It shows the position in large numbers to read out to the 112 operator, updates while the screen is open, and keeps a location record for the report.
3. **Tell someone you trust.** The person types a name and phone number. **Call**, **Text my location** (SMS), **WhatsApp** and **Share** open the phone's own apps with the message ready, including a Google Maps link to the live location if shared. The person presses send. The contact is remembered on the phone only if they tick **Remember this contact on this phone**.
4. **Report it at any police station.** The person can add their name, phone and what happened, and **Print FIR details**. See *FIR information (PDF)* below.
5. **More help:** women 181, children 1098, ambulance 108, and a short safety tip.
6. **Good to know:** a note to install the Government of India's free **112 India** app, which can send automatic alerts with location to the control room and saved contacts (for example after pressing the power button 3 times). Haq is not connected to it.

**I'm safe now: record what happened** closes the screen and starts the report, with the location already recorded. Haq never calls or messages anyone by itself: websites can't, and Haq wouldn't without the person's tap.

## FIR information (PDF)

**Print FIR details** (on the route page and in SOS step 4) prints the informant's draft on the layout of the police **First Information Report** form (NCRB Integrated Investigation Form-I, "Under Section 173 B.N.S.S."), items 1 to 15. Haq fills what the informant knows: date, day and time, place with GPS and a Maps link, the informant's name and phone, the suggested laws (marked as suggestions; the police decide the sections) and the information itself (item 12). Items only the police fill, such as the FIR number, General Diary reference and action taken, are marked **For police**. It becomes an FIR only when the police register it.

Every label is in English, with Hindi or Bengali beside it when that language is chosen. A last page, in the chosen language, holds:

- a request to register it under Section 173(1) BNSS, as a **Zero FIR** if the place is outside the station's limits, with a free copy under Section 173(2), and a woman officer for a sexual offence against a woman (proviso to 173(1));
- the person's rights, including writing to the **Superintendent of Police** by post if the police refuse (Section 173(4)), then the Magistrate;
- **Report it online (digital FIR)**: cybercrime.gov.in (and 1930 for money fraud) for online offences; otherwise digitalpolice.gov.in > the state police citizen portal; note the complaint number; **sign within three days** (Section 173(1)(ii)); ask for the free copy.

Sources: [BNSS 2023, Section 173](https://www.indiacode.nic.in/handle/123456789/20099), [Digital Police Portal](https://digitalpolice.gov.in/), [National Cyber Crime Reporting Portal](https://cybercrime.gov.in/).

## Filing online: digital FIR and e-Zero FIR

The route page shows the online options next to the in-person ones, so nobody thinks online is the only way:

- **File a police complaint** keeps **Print FIR details** for any police station (Zero FIR), and adds **File online, if your state allows it**. It opens the Ministry of Home Affairs' [Digital Police Portal](https://digitalpolice.gov.in/), which lists each state police citizen portal. Some states take complaints online there. Information given electronically must still be signed within three days (Section 173(1)(ii), BNSS).
- **Report on the National Cyber Crime Reporting Portal** now explains the **e-Zero FIR**. In 18 States and Union Territories, a financial fraud complaint on 1930 or cybercrime.gov.in, above a loss amount set by that State or UT, automatically becomes an e-Zero FIR at the State or UT e-Crime Police Station and is sent to the cyber crime police station. The person visits it within three days to make it a regular FIR. Haq doesn't state an amount, because each State or UT sets its own.

The 18 are Delhi, Chandigarh, Madhya Pradesh, Rajasthan, Goa, Uttarakhand, West Bengal, Assam, Odisha, Haryana, Gujarat, Tripura, Maharashtra, Jammu and Kashmir, Tamil Nadu, Telangana, Bihar, and the Andaman and Nicobar Islands (Lok Sabha, 28 July 2026).

Sources: [Lok Sabha Starred Question No. 135, 28 July 2026 (Ministry of Home Affairs)](https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AS135_VkkPML.pdf), [PIB, 19 May 2025: e-Zero FIR](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2129715), [Digital Police Portal](https://digitalpolice.gov.in/).

## Urgent help

Two quick questions trigger an immediate prompt, before anything else:

- **Is anyone in danger right now?** opens a full-screen prompt to call **112**, with the women (181) and child (1098) helplines.
- **Was anyone injured?** opens a prompt to call **108** for a free ambulance, or 112, and reminds the person to ask the doctor for a medical report.

While either is on, a red banner with call links stays at the top of the page. Haq never calls or messages anyone itself: the buttons open the phone's dialler.

## Sample cases

The sample cases (the **Try a sample case** menu, and links such as `report.html#example=uber-driver`) never use real-looking names or phone numbers. They fill in placeholders: `<your name>`, `<your phone number>`, `<your address>` and, for someone named in an app, `<name in the app>`. The placeholders are shown in the person's language (for example `<आपका नाम>` in Hindi), and Haq recognises them in all 12 languages, so switching language after choosing a sample still counts them as not filled in. Translations of the placeholders live in `PLACEHOLDERS` in `app/report.js`. On phones the menu is one compact row (its label stays for screen readers), and the feature list and *How were these sample cases chosen?* note are left out so the first question comes sooner. Once a sample is chosen, a note under the menu says so, and while any placeholder is left, the result shows a reminder to replace it before sending. Places, dates and order IDs in the samples are made up.

## Required answers, Review and the FIR form

Only a few answers are required: where it happened (and which app, for apps), what happened, and, on the Review step, who checked it and the confirmation that the details are true (the complaints and the FIR form state both). A missing one is outlined next to the question; the page scrolls there and focus moves to it. On Review, if both are missing, both are outlined and listed at once, so nobody has to find them one at a time. The step bar can go back freely but can't skip forward past a required answer. On phones the step bar shows only the numbers, but screen readers still hear each step's name ("1 Where"), the current step is announced as current, and each number has a 44px-tall tap area on touch screens.

Everything else is optional. The Review step lists every answer with an **Edit** button, and a row of **+** chips for details that would make the complaint stronger (who it happened to, the date, who did it, your name, how to reach you). Tapping one opens that field.

The FIR information form is where details matter most. When the person downloads it, Haq opens a short sheet with only the FIR details still missing or still a sample placeholder: name, phone and address, date, time, place and what happened. **Add and print** fills them in (and into the complaints too); **Print with blanks to fill by hand** prints blank lines. SOS keeps its own one-tap FIR, unchanged.

## Proof checklist and case strength

Step 5 (Evidence) shows a **proof checklist** that follows the answers: screenshots and the link for online harm, the order or ride ID for an app, a medical report for an injury, the child's age when a child is involved, CCTV and witnesses for something in person, and so on (the `proof` list in the pack, see [Rule packs](rule-packs.md#proof-and-what-each-law-needs-report)). Items tick themselves when a file or detail is added; the person can tick **I have this** for anything kept elsewhere.

For the in-app report, Haq asks **Did you already report it in the app?** **Yes** jumps to the ticket field. **No, show me how** opens that app's own report steps, or general steps when Haq has no pack for the app.

A **shield** fills from the bottom as proof is added: **Needs more proof**, **Getting stronger**, **Strong**. The result repeats it with three kinds of note:

- **Red**, *Without this, your case may be weaker*: proof the laws chosen rely on that is still missing.
- **Green**, *Add this to make it stronger*: the next items to add, with an **Add proof** button back to step 5.
- **Amber**: keep original files and the phone; don't crop or edit.

Every law also shows **The police will want:** (its `needs` line). Nothing here blocks sending.

## Answers kept for the visit

Report and Schemes keep their answers in the browser's session storage (`haq.draft.report`, `haq.draft.schemes`) as the person types, so a reload, a closed tab restored, or an update doesn't lose them. Files are never saved and need adding again; a note says so when answers come back. **Start over** or closing the browser clears them. When a new version of Haq is published, the app does not reload by itself: a bar says *Haq was updated. Your answers are kept.* with **Update now** and **Later**.
