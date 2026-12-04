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

You can download the official package and run it unchanged on your own device for personal, non-commercial use (see the [licence](https://github.com/Abhisek-Goswami-personal/haq/blob/main/LICENSE)). You need [Python 3.9 or newer](https://www.python.org/downloads/). No other installs.

1. Download the package: [haq-main.zip](https://github.com/Abhisek-Goswami-personal/haq/archive/refs/heads/main.zip), or a fixed version from [Releases](https://github.com/Abhisek-Goswami-personal/haq/releases).
2. Unzip it, open a terminal in the unzipped folder, and run:

   ```bash
   python3 -m http.server 8000
   ```

3. Open <http://localhost:8000/app/>.

On Windows, use `py -m http.server 8000` if `python3` is not found. If you use Git, `git clone https://github.com/Abhisek-Goswami-personal/haq.git` gives you the same files.

When you run the package straight from the folder, the footer does not show the fingerprint check, because the fingerprint list is made by the build. To get it too, run `node scripts/build.mjs` (needs [Node.js 20 or newer](https://nodejs.org/)) and serve the `dist` folder instead.

## Security warnings are normal

Your browser, antivirus, phone or company IT policy may call Haq a **third-party app**, an **unknown download** or an **unverified publisher**. That is normal for any app that is not from an app store or a big company, and there is nothing to worry about:

- **Haq collects no data.** It has no accounts, no tracking and no server that receives what you type or add. See the [privacy notice](https://haq.abhisek-goswami.com/privacy.html).
- **Haq only suggests.** It shows laws, routes and schemes for you to check. It never files, sends or signs anything for you.
- **You can check it.** The full source is public, every rule pack is checked against its SHA-256 fingerprint, and the live site scored A+ (150/100) on [Mozilla's HTTP Observatory](https://developer.mozilla.org/en-US/observatory) in December 2026.

If your organisation blocks it, use the online version in your browser, which needs nothing installed.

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
