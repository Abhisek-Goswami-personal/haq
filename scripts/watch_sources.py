"""Check the official pages that rule packs depend on, and report changes.

Reads the "watch" URLs from every pack, fetches each page, and compares a
fingerprint of its visible text with the last run (.github/watch-state.json,
kept between runs in the GitHub Actions cache).
Writes watch-report.md and sets the GitHub Actions output changed=true|false.

Some sites block automated requests; those are listed as "could not check"
so a person can look at them by hand.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STATE = ROOT / ".github/watch-state.json"
TAGS = re.compile(r"<!--.*?-->|<(script|style|noscript|template)\b.*?</\1>|<[^>]+>", re.S | re.I)
# Text that changes on every visit and says nothing about the law: clock times,
# visitor counters and other long runs of digits (amounts in Indian notation have commas).
NOISE = re.compile(r"\b\d{1,2}:\d{2}(:\d{2})?\s*([ap]\.?m\.?)?|\b\d{5,}\b|visitors?\s*(count|no\.?)?\s*:?\s*[\d,]+", re.I)
VERSION = 2  # bump when the fingerprint changes, so old fingerprints aren't compared
SPACE = re.compile(r"\s+")


def fingerprint(html: str) -> str:
    text = NOISE.sub(" ", SPACE.sub(" ", TAGS.sub(" ", html)).lower())
    text = SPACE.sub(" ", text).strip()
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "haq-watch/1.0 (+https://github.com/Abhisek-Goswami-personal/haq)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace")


def main() -> int:
    watched: dict[str, list[str]] = {}
    for path in sorted((ROOT / "packs").rglob("*.json")):
        pack = json.loads(path.read_text(encoding="utf-8"))
        # Pages listed under "watch", plus the official source of every law and
        # rule, so a change to the IT Act or BNS text on India Code is caught too.
        urls = list(pack.get("watch", []))
        urls += [x.get("source") for x in pack.get("laws", []) + pack.get("rules", [])]
        # Compliance map: every law and standard, the pages watched for their
        # status (for example the EU AI Act and Cybersecurity Act policy pages),
        # and the vulnerability lists the security checklist points to.
        for x in pack.get("items", []):
            urls += [x.get("source")] + x.get("watch", [])
        urls += pack.get("checklist_sources", [])
        for url in dict.fromkeys(u for u in urls if u and u.startswith("https://")):
            rel = str(path.relative_to(ROOT))
            if rel not in watched.setdefault(url, []):
                watched[url].append(rel)

    old = json.loads(STATE.read_text()) if STATE.exists() else {}
    if old.get("_version") != VERSION:
        old = {}  # fingerprints from an older method can't be compared; start again
    new, changed, failed, noisy = dict(old), [], [], []
    new["_version"] = VERSION
    for url, packs in watched.items():
        try:
            fp = fingerprint(fetch(url))
        except Exception as e:  # noqa: BLE001 - report every failure, keep going
            failed.append((url, packs, str(e)[:120]))
            print(f"could not check: {url} -> {str(e)[:120]}")
            continue
        if url in old and old[url] != fp:
            # Fetch once more. A real change looks the same twice; a page that changes on
            # every visit (live counters, rotating banners) doesn't, so it isn't an alarm.
            try:
                again = fingerprint(fetch(url))
            except Exception:  # noqa: BLE001
                again = None
            if again == fp:
                changed.append((url, packs))
            else:
                noisy.append((url, packs))
                print(f"changes on every visit: {url}")
        new[url] = fp

    STATE.parent.mkdir(exist_ok=True)
    STATE.write_text(json.dumps(new, indent=2, sort_keys=True) + "\n")

    lines = ["The weekly check found changes on official pages used by Haq's rule packs.",
             "A person must read each page, decide whether the law or policy changed, and update the pack in a pull request.", ""]
    if changed:
        lines += ["## Changed", ""] + [f"- [ ] {url} (used by {', '.join(p)})" for url, p in changed] + [""]
    if noisy:
        lines += ["## Changes on every visit (check by hand)", ""] + [f"- {url} (used by {', '.join(p)})" for url, p in noisy] + [""]
    if failed:
        lines += ["## Could not check (check by hand)", ""] + [f"- {url} (used by {', '.join(p)}): {err}" for url, p, err in failed] + [""]
    (ROOT / "watch-report.md").write_text("\n".join(lines))

    summary = f"{len(watched)} sources: {len(changed)} changed, {len(noisy)} change on every visit, {len(failed)} could not be checked."
    if not old:
        summary += " First run: fingerprints saved as the starting point for next week."
    print(summary)
    # Every run leaves a readable report on the run's page, even when nothing changed.
    step_summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if step_summary:
        with open(step_summary, "a", encoding="utf-8") as f:
            f.write(f"### Official sources\n\n{summary}\n\n" + "\n".join(lines[3:]) + "\n")
    out = os.environ.get("GITHUB_OUTPUT")
    if out:
        with open(out, "a") as f:
            f.write(f"changed={'true' if changed else 'false'}\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
