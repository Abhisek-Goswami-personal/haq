# Contributing to Haq

Thank you for helping. Haq is all rights reserved: every change is reviewed by the maintainer before it merges, and by contributing you agree to the contribution terms in [LICENSE](LICENSE) (section 4). The most useful contributions are **better rules**: a phrase that was missed, a rule that is out of date, or a new law. None of these need code.

## Fix or add a phrase

1. Open the pack in `packs/compliance/`, for example `gdpr.json`.
2. Find the rule and the check, and add your phrase to its `any` list, in lowercase.
3. Add a test case to `tests/cases.json` with a sentence that should now match.
4. Run the tests and open a pull request that explains the change.

A phrase matches at the start of a word, so `rectif` matches *rectification*. Keep phrases specific: `contact` is fine, but a word such as `data` would match almost every notice.

## Rule format

```json
{
  "id": "GDPR-10",
  "title": "Complaining to a supervisory authority",
  "reference": "Art. 13(2)(d)",
  "conditional": false,
  "explain": "People must be told they can complain to a data protection authority.",
  "fix": "Add that people can lodge a complaint with their data protection authority, and name yours.",
  "checks": [
    {"name": "Right to complain", "any": ["supervisory authority", "lodge a complaint"]}
  ]
}
```

| Field | Required | Meaning |
| --- | --- | --- |
| `id` | Yes | Unique ID: pack prefix and number |
| `title` | Yes | What the notice should say, in plain words |
| `reference` | Yes | Article or section of the law |
| `conditional` | No | `true` if the rule only applies in some cases; a miss then shows as *Not found* and never fails a build |
| `explain` | Yes | One or two sentences anyone can understand |
| `fix` | Yes | What to add to the notice |
| `checks` | Yes | One or more checks; each passes if any phrase in `any` is found |

Each pack also has `law`, `source` (a link to the official text), `watch` (official pages to monitor), `version`, `status` and a `review` object. See [docs/rule-packs.md](docs/rule-packs.md) for the review field and for Report and platform packs.

## Reviewing rules

Legal professionals, law students and legal-aid volunteers can review a pack. A review checks each rule's reference and explanation against the official text. When a pack is reviewed, update `review.reviewed_by`, `review.reviewer_type` (`self`, `community`, `lawyer` or `legal-aid`), `review.credential` and `review.date`. Only a `lawyer` or `legal-aid` review can set `status` to `verified`; the validator enforces this.

## Ground rules

- Haq gives **legal information as per law, not advice**. Write "the law requires" or "the notice should", never "you should".
- Every rule must cite its source.
- Be kind and patient in reviews and discussions.

## Run the tests

```bash
python3 -m haq.validate
python3 -m unittest discover -s tests -v
node tests/test_engine.mjs
node tests/test_report.mjs
```
