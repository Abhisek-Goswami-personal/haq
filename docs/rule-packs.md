---
title: Rule packs and reviews
description: How Haq's rule packs are written, reviewed, labelled and kept up to date.
order: 7
---

Everything Haq says comes from **rule packs**: plain JSON files in the [`packs/`](https://github.com/Abhisek-Goswami-personal/haq/tree/main/packs) folder that anyone can read.

| Folder | Module | Example |
| --- | --- | --- |
| `packs/compliance/` | Compliance | `gdpr.json`, `dpdp.json` |
| `packs/report/` | Report | `india.json`: incidents, laws, routes, legal aid |
| `packs/platforms/` | Report | `uber.json`, `linkedin.json`: a platform's rules, report steps, grievance contact |
| `packs/map/` | Compliance map | `world.json`: laws and standards by industry and region, each with its official source and dates, plus the security checklist. Written by `scripts/make_map_pack.py`, with Hindi and Bengali in `scripts/map_i18n.py` and Spanish, French and German in `scripts/map_i18n_eu.py` |
| `packs/awareness/` | Did you know? | `india.json`: facts about Indian laws; `global.json`: facts about laws that reach businesses across borders (EU, UK, US, and India's outsourcing carve-out). Each fact has a title, text and example in all six languages, its law and its official source, and may carry `from`/`until` dates. Each pack needs at least 14 facts on any day. |

### Compliance map entries

Each entry in `packs/map/world.json` looks like this:

```json
{
  "id": "eu-cra",
  "name": "Cyber Resilience Act (Regulation (EU) 2024/2847)",
  "kind": "law",
  "regions": ["eu"],
  "industries": ["tech", "ai", "manufacturing", "telecom", "energy"],
  "what": "Security by design, vulnerability handling and security updates for hardware and software products sold in the EU.",
  "applies": "You make, import or sell products with digital elements ... on the EU market.",
  "dates": "Reporting ... since 11 September 2026; most other duties from 11 December 2027.",
  "status": "phased",
  "source": "https://eur-lex.europa.eu/eli/reg/2024/2847/oj"
}
```

`kind` is `law` or `standard`. `status` is `in-force`, `phased` or `proposed`; phased and proposed entries must give their `dates`. `industries` can be `["all"]`. The validator checks every field, every region and industry, and that each source uses https; the tests check that every line has Hindi and Bengali. The watcher checks each `source` and `watch` page every week. To change an entry, edit `scripts/make_map_pack.py` and run it.

Each region also has a `client_note`: why its laws can reach a company based somewhere else, shown when a person picks that region under **Your clients or users are in**. `rules` holds cases that change what applies for a company and its clients, such as India's outsourcing carve-out:

```json
{
  "id": "in-outsourcing",
  "home": "in",
  "clients_outside": "in",
  "item": "in-dpdp",
  "text": "Based in India and working for clients abroad? Most of the DPDP Act does not apply ...",
  "source": "https://www.indiacode.nic.in/handle/123456789/22037"
}
```

A rule shows when the company is in `home` and at least one client region is not `clients_outside`; `item` puts the note on that entry's card. The validator checks that every region has a `client_note` and that each rule names real regions, a real entry and an `https` source. Translations: Hindi and Bengali in `scripts/map_i18n.py`, Spanish, French and German in `scripts/map_i18n_eu.py`.

## The review field

Every pack says who reviewed it and when:

```json
"status": "community-draft",
"review": {
  "reviewed_by": "Haq maintainers",
  "reviewer_type": "self",
  "credential": "",
  "date": "2026-12-04"
}
```

| Field | Values |
| --- | --- |
| `reviewer_type` | `self`, `community`, `lawyer`, `legal-aid` |
| `credential` | Free text, for example a Bar Council enrolment number |
| `status` | `community-draft`, or `verified` (only allowed when `reviewer_type` is `lawyer` or `legal-aid`) |

The app shows this on every page. Until a lawyer or legal aid service reviews a pack, it reads *Written from official sources; not yet reviewed by a lawyer (last checked 2026-12-04)*. After such a review it names the reviewer, for example *Reviewed by Adv. R. Sen (lawyer), 2027-01-15*.

## How packs stay up to date

1. **Every Monday at 11:00 IST**, a GitHub Action checks the official pages each pack lists under `watch`.
2. If a page changed, it **opens an issue** listing the affected packs.
3. A person reads the change and updates the pack in a **pull request**.
4. Tests and pack validation run automatically. The owner must **approve** every pack change.
5. After merging, the site **rebuilds and deploys on its own**, and every app picks up the new packs the next time it is opened.

Nothing about the law changes in Haq without a person approving it.
