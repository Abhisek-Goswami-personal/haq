"""Check the official pages that rule packs depend on, and report changes.

Reads the "watch" URLs from every pack, fetches each page, and compares a
fingerprint of its visible text with the last run (.github/watch-state.json,
kept between runs in the GitHub Actions cache).
Writes watch-report.md and sets the GitHub Actions output changed=true|false.

Some sites block automated requests; those are listed as "could not check"
so a person can look at them by hand.

Two-step mode (self-hosted runner in India, then GitHub's US servers):
  --only FILE      check only the URLs in FILE (one per line); if FILE is missing,
                   check everything (the first step didn't run)
  --combine FILE   merge this run with the first step's watch-result.json, so one
                   report covers both
Every run writes watch-result.json and watch-failed.txt for the next step.
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

try:
    # Uses the operating system's certificate store. On macOS that store also fetches
    # missing intermediate certificates, which many Indian government sites leave out
    # of their chain. Verification stays on: nothing here accepts an untrusted site.
    import truststore

    truststore.inject_into_ssl()
except ImportError:
    pass

ROOT = Path(__file__).resolve().parent.parent
STATE = ROOT / ".github/watch-state.json"
TAGS = re.compile(r"<!--.*?-->|<(script|style|noscript|template)\b.*?</\1>|<[^>]+>", re.S | re.I)
# Text that changes on every visit and says nothing about the law: clock times,
# visitor counters and other long runs of digits (amounts in Indian notation have commas).
NOISE = re.compile(r"\b\d{1,2}:\d{2}(:\d{2})?\s*([ap]\.?m\.?)?|\b\d{5,}\b|visitors?\s*(count|no\.?)?\s*:?\s*[\d,]+", re.I)
VERSION = 2  # bump when the fingerprint changes, so old fingerprints aren't compared

# Sites that turn away automated checks from both India and GitHub's servers. Listing
# them every week buried real problems, so they get one "check by hand" list in the
# first week of each month and a one-line count in other weeks.
BLOCKED_HOSTS = ("indiacode.nic.in", "ftc.gov", "sec.gov", "hhs.gov", "pib.gov.in", "iso.org",
                 "unece.org", "bills.parliament.uk", "dodcio.defense.gov", "blinkit.com",
                 "swiggy.com", "olacabs.com", "india.gov.in")
# Pages whose text rotates (news, listings) even when nothing about the standard changes.
# They are compared once a month, in the first week, instead of every week.
MONTHLY = ("https://cloudsecurityalliance.org/star",)
# A page checked again within this many hours (for example a test run) can't raise an alarm.
MIN_HOURS = 20
SPACE = re.compile(r"\s+")


def fingerprint(html: str) -> str:
    text = NOISE.sub(" ", SPACE.sub(" ", TAGS.sub(" ", html)).lower())
    text = SPACE.sub(" ", text).strip()
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


# The watcher says plainly who it is. If a site turns automated requests away, that's
# the site's choice: the page goes on the "check by hand" list instead of being
# fetched in disguise. The Accept headers are ordinary ones (without them some
# servers answer 406).
HEADERS = {
    "User-Agent": "haq-watch/1.1 (+https://github.com/Abhisek-Goswami-personal/haq)",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,application/pdf,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
}


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=45) as r:
        return r.read().decode("utf-8", errors="replace")


def reason(e: Exception) -> str:
    """A readable reason, also for errors whose message is empty (dropped connections)."""
    text = str(e).strip()
    return (f"{type(e).__name__}: {text}" if text else type(e).__name__)[:120]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", type=Path)
    ap.add_argument("--combine", type=Path)
    args = ap.parse_args()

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

    total = len(watched)
    first = None
    if args.combine and args.combine.exists():
        first = json.loads(args.combine.read_text(encoding="utf-8"))
    if args.only:
        if args.only.exists():
            keep = {u.strip() for u in args.only.read_text(encoding="utf-8").splitlines() if u.strip()}
            watched = {u: p for u, p in watched.items() if u in keep}
        else:
            print(f"{args.only} not found: the first step didn't run, so checking every source here.")
            first = None

    old = json.loads(STATE.read_text()) if STATE.exists() else {}
    if old.get("_version") != VERSION:
        old = {}  # fingerprints from an older method can't be compared; start again
    new, changed, failed, noisy = dict(old), [], [], []
    new["_version"] = VERSION
    now = dt.datetime.now(dt.timezone.utc)
    first_week = now.astimezone(dt.timezone(dt.timedelta(hours=5, minutes=30))).day <= 7
    seen = dict(old.get("_seen", {}))
    for url, packs in watched.items():
        if url in MONTHLY and url in old and not first_week:
            continue  # compared in the first week of each month
        try:
            fp = fingerprint(fetch(url))
        except Exception as e:  # noqa: BLE001 - report every failure, keep going
            failed.append((url, packs, reason(e)))
            print(f"could not check: {url} -> {reason(e)}")
            continue
        last = seen.get(url)
        recent = bool(last) and (now - dt.datetime.fromisoformat(last)).total_seconds() < MIN_HOURS * 3600
        if url in old and old[url] != fp and recent:
            print(f"changed since a check less than {MIN_HOURS} hours ago, not an alarm: {url}")
        elif url in old and old[url] != fp:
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
        seen[url] = now.isoformat(timespec="seconds")
    new["_seen"] = seen

    STATE.parent.mkdir(exist_ok=True)
    STATE.write_text(json.dumps(new, indent=2, sort_keys=True) + "\n")

    # Hand-over for a second step: what failed here, and what this step found.
    (ROOT / "watch-failed.txt").write_text("".join(f"{u}\n" for u, _, _ in failed), encoding="utf-8")
    result = {"total": total, "checked": len(watched), "first_run": not old,
              "where": os.environ.get("WATCH_WHERE", ""),
              "changed": changed, "noisy": noisy, "failed": failed}
    (ROOT / "watch-result.json").write_text(json.dumps(result, indent=1), encoding="utf-8")

    note = ""
    if first:
        rechecked = len(watched)
        reached = rechecked - len(failed)
        changed = [tuple(x) for x in first["changed"]] + changed
        noisy = [tuple(x) for x in first["noisy"]] + noisy
        note = (f"Checked from {first.get('where') or 'the self-hosted runner'}. "
                f"{rechecked} sources it couldn't reach were re-checked from GitHub's US servers: "
                f"{reached} reached, {len(failed)} still not.")

    lines = ["The weekly check found changes on official pages used by Haq's rule packs.",
             "A person must read each page, decide whether the law or policy changed, and update the pack in a pull request.", ""]
    if note:
        lines += [note, ""]
    if changed:
        lines += ["## Changed", ""] + [f"- [ ] {url} (used by {', '.join(p)})" for url, p in changed] + [""]
    if noisy:
        lines += ["## Changes on every visit (check by hand)", ""] + [f"- {url} (used by {', '.join(p)})" for url, p in noisy] + [""]
    blocked = [x for x in failed if any(h in x[0] for h in BLOCKED_HOSTS)]
    other = [x for x in failed if x not in blocked]
    if other:
        lines += ["## Could not check (check by hand)", ""] + [f"- {url} (used by {', '.join(p)}): {err}" for url, p, err in other] + [""]
    if blocked and first_week:
        lines += ["## Monthly check by hand (these sites block automated checks)", ""] + [f"- {url} (used by {', '.join(p)})" for url, p, _ in blocked] + [""]
    elif blocked:
        lines += [f"{len(blocked)} sources on sites that block automated checks are listed for a hand check in the first week of each month.", ""]
    (ROOT / "watch-report.md").write_text("\n".join(lines))

    summary = f"{total} sources: {len(changed)} changed, {len(noisy)} change on every visit, {len(failed)} could not be checked."
    if first and first.get("first_run") or not first and not old:
        summary += " First run: fingerprints saved as the starting point for next week."
    elif not old:
        summary += " First re-check from the US: fingerprints for those sources saved for next week."
    if note:
        summary += "\n\n" + note
    print(summary)
    # Every run leaves a readable report on the run's page, even when nothing changed.
    step_summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if step_summary:
        with open(step_summary, "a", encoding="utf-8") as f:
            f.write(f"### Official sources\n\n{summary}\n\n" + "\n".join(lines[5 if note else 3:]) + "\n")
    out = os.environ.get("GITHUB_OUTPUT")
    if out:
        with open(out, "a") as f:
            f.write(f"changed={'true' if changed else 'false'}\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
