---
title: Install and use
description: Use Haq in your browser with nothing to install, run it offline, or use the command-line checker.
order: 2
---

## In your browser (recommended)

Open **[haq.abhisek-goswami.com](https://haq.abhisek-goswami.com)**. There is nothing to install and no account to create.

After your first visit, Haq also works **offline**: your browser keeps a copy of the app and the rule packs, and updates them the next time you are online.

**Add it to your phone's home screen:**

- **Android (Chrome):** open the site, tap the ⋮ menu, then **Add to Home screen**.
- **iPhone (Safari):** open the site, tap the Share button, then **Add to Home Screen**.

## Run it on your own computer

You need [Python 3.9 or newer](https://www.python.org/downloads/). No other installs.

```bash
git clone https://github.com/Abhisek-Goswami-personal/haq.git
cd haq
python3 -m http.server 8000
```

Then open <http://localhost:8000/app/>.

## Command-line privacy notice checker

```bash
python3 -m haq check path/to/privacy-notice.md
python3 -m haq check docs/legal/ --packs gdpr --format md > report.md
```

| Option | Values | Default |
| --- | --- | --- |
| `--packs` | `gdpr`, `dpdp`, or a path to a pack `.json` | `gdpr,dpdp` |
| `--format` | `text`, `md`, `json` | `text` |

The command exits with code 1 if any rule is **Missing**, so you can use it in a CI pipeline to stop a release with an incomplete notice.

## Is my data safe?

Yes. Haq has no server that receives your text or files. The only network requests are for Haq's own app files and rule packs, plus optional machine translation if you turn it on. Translation sends only the page's text, never what you typed or your files; see [Languages and translation](translation.md). Each rule pack is checked against its SHA-256 fingerprint before use, so a damaged or altered pack is refused.
