# Scam module

Report a scam anywhere. The person picks their country and the type of scam, answers what they can, and Haq shows:

1. **Do this first**: the steps that protect money and accounts, most urgent first (call the bank, block the card, remove a remote-access app, do not pay a "recovery" fee). When the person picks **Someone pretending to be police, a court or the government** (this includes "digital arrest" calls), the first steps start with one plain line: real police and courts do not arrest anyone over a video call or ask for money, so hang up and call the police yourself on the official number.
2. **Where to report** in their country: the official portals, helplines and forwarding numbers, with urgent calls first when money was lost. "Another country" shows the general route: the bank, local police, the app or website, and econsumer.gov for scams across borders. If the person picked the app or site where it happened, its own report page is linked too.
3. **Laws that may apply** in their country: each law with what it covers in plain words and a link to the official text. Laws that fit the answers come first; the rest are under *More laws in this country*. The person ticks the ones that fit, and the ticked laws go into the report. For **Something else**, Haq reads what the person wrote under *What happened* (in any of the 12 languages) and suggests laws from that.
4. **Your report, ready to copy**: every answer as its own field with a Copy button, the whole report as one block, a text download, print or save as PDF, and a **proof bundle (PDF)** for the person's country: the official places to report, the report and a tick-list of proof to attach. It is made on the device with the browser's print window, so nothing is uploaded. After **Make my report**, this result opens as its own view, with *Edit answers* to go back.

Choosing **Other**, as the type of scam or as how they contacted you, opens a box to describe it in your own words. Haq matches what's typed against the scam categories, in any of the 12 languages, shows what it sounds like as you type, and suggests the matching laws; the text also goes into the report as "In my own words". The country picked here is kept on the device, so the red strip at the top of Home, Report and Community shows that country's emergency number (India keeps 112, 181, 1098 and SOS). A country Haq does not know shows no numbers in the strip, never India's.

Dates can't be in the future, checked in the time zone the person picks (the country's zones, the device's zone first). The scammer's number gets the country's calling code unless it already has one. Samples follow the chosen country. There are 12 made-up cases to try, with fictional numbers and names, such as a UPI collect request, a stock-tips group, a fake electricity-cut text, loan app threats, a QR scam on a marketplace and a fake tech-support pop-up. They are test inputs, not claims about real cases.

Official sites do not let other sites fill in their forms, so Haq does not pre-fill them. **Copy my report and open** copies the report and opens the official site; the person pastes it in.

## Countries

28 countries: India, United States, United Kingdom, Canada, Australia, New Zealand, Ireland, Germany, France, Spain, Italy, Netherlands, Belgium, Sweden, Singapore, Malaysia, Philippines, Indonesia, Thailand, Hong Kong, Taiwan, Japan, South Korea, United Arab Emirates, Nigeria, Brazil, Mexico and South Africa.

Every route comes from the government or police body that runs it, and every law links to the government's own law site; every country lists its sources. Where Haq could not confirm a section on an official site, it is left out and a note tells the person to ask the police which other laws apply. The pack is `packs/scam/world.json` (module `scam`), checked by `python -m haq.validate`.

## Privacy

Answers stay on the device, kept for the visit only so a reload does not lose them, and cleared with **Start over**. Haq never asks for screenshots or PDFs. If the person chooses **Read a screenshot or PDF** next to *Their message*, Haq reads the file on the device with the Tesseract reader bundled in `app/phone/ocr/` (English by default; **Language in the picture** adds the other 11 Haq languages, and each language file loads only when picked), puts the words in the message box, and suggests the scam type and laws from them. Nothing is uploaded and no copy is kept; the person checks the text, because OCR can misread letters. The Scam page allows WebAssembly (`'wasm-unsafe-eval'`) in its Content Security Policy for this, as the Know your data page does; eval and inline scripts stay blocked; the proof checklist says what to keep and how, and the person uploads files on the official site.

## Adding a country

Add an entry to `countries` with `code`, `name`, `calls` (each number and whom it reaches, e.g. `["110", ["police"]]`, from an official source), `dial` (`+91`), `zones` (IANA names), `routes`, `laws` and `sources`. Each law has an `id`, a `kind` from `law_kinds`, the official `ref` (name and section, not translated) and an https `source` on the government's own law site; `law_rules` says which answers suggest each kind. Each route has a `kind` (`online`, `call`, `sms`, `email`, `app`, `in-person`), a `label`, a `url`, `tel` or `email` as needed, and a `note` key from `notes`. Mark a route `urgent` when it can stop money. Add any new note text to `app/scam-i18n.js` in every language; `node tests/test_scam.mjs` fails until it is there.
