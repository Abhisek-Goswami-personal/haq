---
title: Languages and translation
description: Haq's built-in Hindi and Bengali labels, and optional machine translation through a LibreTranslate server you choose.
order: 5
---

Haq works in two layers.

**Built in, offline.** Every page comes in English, Hindi (हिन्दी) and Bengali (বাংলা), including Home's "Did you know?" facts, the demo, the privacy check's rules and fix tips, the Community page and screen-reader labels: the labels and buttons, and also the text the rule packs draw, such as the Report routes, platform rules, law titles and notes, scheme details, documents, how to apply and grievance routes. Names, phone numbers and web addresses stay as they are, and what you type is never changed. Pick a language with the **EN · हि · বা** switch at the top of any page. Nothing is sent anywhere, and the choice is remembered on that device.

**Machine translation, optional.** For another language, or to check a page with a second translation (see *Reading Haq in any other language* below for the easier option, your browser's own Translate), press **Translate the whole page** (it appears once you pick Hindi or Bengali; the server is set under the ⚙ settings button). Haq sends the page's text to a [LibreTranslate](https://libretranslate.com/) server and shows the result.

## What is and isn't sent

- **Sent:** the text Haq shows on the page, such as rule titles, routes and scheme descriptions.
- **Never sent:** anything you typed, your drafts, your file names and files, and quotes from your own privacy notice.

English stays the reference text. Machine translation can get legal terms wrong, so check names of laws, deadlines and amounts against the English before you act.

## Choosing a server

LibreTranslate is free and open source. You can:

- **Run your own** (recommended for privacy) on an `https://` address, and add that address to the Content-Security-Policy as described below.
- **Use libretranslate.com**, which needs an API key.

The hosted Haq only allows `https://libretranslate.com`, so that every connection is encrypted. To use another server, such as a LibreTranslate on your own computer (`http://localhost:5000`) or your own `https://` server, add it to `connect-src` in `app/_headers` and in the `<meta>` tag of each page, then run or deploy your own copy of Haq.

## Reading Haq in any other language

Every page has a small **i** button next to the ⚙ settings button. It explains, in plain words and in English, Hindi and Bengali, the three ways to read Haq in your language:

1. **Hindi and Bengali are built in.** Tap हि or বা at the top. They work without internet, and nothing is sent anywhere.
2. **For any other language, use your phone's or browser's own Translate.** It is the easiest way and needs no setup:
   - Chrome on a phone: tap ⋮ at the top right, then **Translate**, and pick your language.
   - Chrome or Edge on a computer: right-click the page and choose **Translate**.
   - Safari on iPhone: tap **aA** in the address bar, then **Translate** (where the iPhone offers it).

   The browser's Translate may send the page's text to the company behind the browser, so the i button suggests using it to read and turning it off before typing personal details.
3. **Haq's own page translation keeps typed details private.** Open ⚙ **Translation settings**, add a LibreTranslate server and its API key, and press **Translate the whole page**. Anything the person typed, or a file name they picked, is left out of what is sent. A key can be bought from [libretranslate.com](https://libretranslate.com/), or someone technical can run a free LibreTranslate server (it is open source).

Whichever way is used, the English text is the reference: if something matters, check the English.

## How the built-in translation works

- Fixed page text uses `data-i18n` keys with Hindi and Bengali in `app/i18n.js`.
- Text that scripts draw is looked up by its English wording in `app/i18n-text.js` (and in each scheme pack's `i18n` block). A small observer swaps any text that matches, including text that appears later, and puts the English back when English is chosen. Typed text, `textarea`, `pre` and the printable FIR are never touched.
- The FIR information PDF is bilingual: every item label is in English with the chosen language beside it, the request to the officer is in English with a translation, and the rights and digital FIR steps are in the chosen language.

## Coming next

- More Indian languages for the built-in labels. Each language is one block in `app/i18n.js`; translations from native speakers are welcome.
- [Bhashini](https://bhashini.gov.in/), the Government of India's language platform, as a second translation option. It needs a registered API key, so it will be opt-in like LibreTranslate.
