# Haq

**Free legal and compliance information as per law. Not legal advice.**

Haq: your right, your data. Haq ("haq" means "right") bridges people to the rights, help and authorities that already exist. It is free, transparent and private: everything runs on your device, and nothing you type or add is sent anywhere.

**[Open Haq](https://haq.abhisek-goswami.com)** · **[Docs](https://abhisek-goswami.com/haq/)** · [Changelog](CHANGELOG.md) · [Disclaimer](DISCLAIMER.md)

| Module | What it does |
| --- | --- |
| **Report** | For abuse or harassment, such as a cab driver's abuse or harassing messages on LinkedIn: the laws that may apply (BNS, with old IPC numbers), an evidence pack with SHA-256 file fingerprints, drafts to copy, and a step-by-step route to the platform, its grievance officer, the authorities and free legal aid |
| **Benefits** | Shows the central government schemes in India you may be able to join, with reasons, documents to keep ready and official links |
| **Compliance** | Checks a privacy notice against GDPR Article 13 and India's DPDP Act 2023, rule by rule, with evidence and fix tips (also on the command line); maps the laws and standards for your industry and regions; and after a breach shows who to tell and by when |

> Haq shows legal information as per law. It is not legal advice. Only the police and courts decide what an offence is. Check every result and act at your own discretion.

## Quick start

**Use it:** open [haq.abhisek-goswami.com](https://haq.abhisek-goswami.com). Nothing to install; it also works offline after the first visit.

**Run it locally** (Python 3.9+, no other installs):

```bash
git clone https://github.com/Abhisek-Goswami-personal/haq.git
cd haq
python3 -m http.server 8000      # then open http://localhost:8000/app/
```

**Check a privacy notice from the command line:**

```bash
python3 -m haq check examples/sample-privacy-notice.md
```

## Documentation

| Guide | Covers |
| --- | --- |
| [Overview](docs/overview.md) | What Haq is, principles, current coverage |
| [Install and use](docs/install.md) | Browser, offline, home screen, command line |
| [Report module](docs/report-module.md) | The incident flow, escalation ladder, laws covered, evidence |
| [Scam module](docs/scam.md) | Report a scam in 28 countries: first steps, official routes, a report to copy |
| [Benefits module](docs/benefits.md) | Government schemes, eligibility rules, adding a scheme |
| [Languages and translation](docs/translation.md) | Hindi, Bengali, Marathi, Tamil, Telugu, Kannada, Malayalam, Urdu, Spanish, French and German built in, optional LibreTranslate |
| [Privacy notice](PRIVACY.md) | Haq collects no personal data; checked 19 of 19 with its own checker |
| [Integration guide](docs/integration.md) | Links, CI checks, the JavaScript engines, your own packs, self-hosting |
| [Rule packs and reviews](docs/rule-packs.md) | Pack format, the review field, how packs stay up to date |
| [Security testing](docs/security.md) | How Haq is attacked before each release, and the results |
| [Troubleshooting](docs/troubleshooting.md) | Quick fixes when something doesn't work |
| [Brand assets](docs/brand.md) | Logo, colours, type, motion, copyright |
| [Build and deploy](docs/deploy.md) | CI, the build, signing, Cloudflare and GitHub setup |
| [Contributing](CONTRIBUTING.md) | How to fix or add a rule |

## Project layout

```
haq/
├── app/                 The web app: hub, Report, Scam, Benefits, Compliance (HTML, CSS, JavaScript)
├── haq/                 Python engine, command line and pack validator
├── packs/
│   ├── compliance/      gdpr.json, dpdp.json
│   ├── report/          india.json: incidents, laws, routes, legal aid
│   └── platforms/       uber.json, linkedin.json
├── scripts/             build.mjs, keygen.mjs, watch_sources.py
├── docs/                Documentation (also published on abhisek-goswami.com/haq)
├── examples/            Sample notice and report
└── tests/               Shared cases, Python and JavaScript tests
```

## Run the tests

```bash
python3 -m haq.validate
python3 -m unittest discover -s tests -v
node tests/test_engine.mjs
node tests/test_report.mjs
node tests/test_benefits.mjs
node tests/test_map.mjs
node tests/test_scam.mjs
node tests/test_i18n.mjs
node scripts/build.mjs
```

GitHub Actions runs all of these on every push and pull request.

## Contributing and forks

Only the maintainer changes this repository. To suggest a change, open an
[issue](https://github.com/Abhisek-Goswami-personal/haq/issues) or a pull
request; nothing is merged without the maintainer's review.

Haq is **all rights reserved**. You may read the code, but forking it for
use, self-hosting, embedding or reusing any part needs written permission
first: open an issue to ask.

**Official Haq:** only this repository and
[haq.abhisek-goswami.com](https://haq.abhisek-goswami.com) are the official Haq.
Any permitted copy must use a different name and say it is not the
official Haq. People rely on Haq's legal information, so they should know
whose rules they are reading.

## License

© 2026 Abhisek Goswami. All rights reserved. The source is public so anyone can check how Haq works; copying, changing, hosting or reusing it needs written permission. See [LICENSE](LICENSE).
