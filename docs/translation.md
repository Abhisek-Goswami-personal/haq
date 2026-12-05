---
title: Languages and translation
description: Haq's built-in Hindi and Bengali labels, and optional machine translation through a LibreTranslate server you choose.
order: 5
---

Haq works in two layers.

**Built in, offline.** The app's own labels, headings and buttons come in English, Hindi (हिन्दी) and Bengali (বাংলা). Pick a language with the **EN · हि · বা** switch at the top of any page. Nothing is sent anywhere, and the choice is remembered on that device.

**Machine translation, optional.** Rule packs, routes and scheme details are written in English. To read a whole page in another language, press **Translate the whole page** (it appears once you pick Hindi or Bengali; the server is set under the ⚙ settings button). Haq sends the page's text to a [LibreTranslate](https://libretranslate.com/) server and shows the result.

## What is and isn't sent

- **Sent:** the text Haq shows on the page, such as rule titles, routes and scheme descriptions.
- **Never sent:** anything you typed, your drafts, your file names and files, and quotes from your own privacy notice.

English stays the reference text. Machine translation can get legal terms wrong, so check names of laws, deadlines and amounts against the English before you act.

## Choosing a server

LibreTranslate is free and open source. You can:

- **Run your own** (recommended for privacy) on an `https://` address, and add that address to the Content-Security-Policy as described below.
- **Use libretranslate.com**, which needs an API key.

The hosted Haq only allows `https://libretranslate.com`, so that every connection is encrypted. To use another server, such as a LibreTranslate on your own computer (`http://localhost:5000`) or your own `https://` server, add it to `connect-src` in `app/_headers` and in the `<meta>` tag of each page, then run or deploy your own copy of Haq.

## Coming next

- More Indian languages for the built-in labels. Each language is one block in `app/i18n.js`; translations from native speakers are welcome.
- [Bhashini](https://bhashini.gov.in/), the Government of India's language platform, as a second translation option. It needs a registered API key, so it will be opt-in like LibreTranslate.
