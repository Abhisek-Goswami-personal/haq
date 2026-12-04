"""Haq rule engine.

Compares a text, rule by rule, against a rule pack and reports what is covered.
The browser app uses a JavaScript copy of this logic (app/engine.js). Both are
tested against the same cases in tests/cases.json, so they always agree.

Standard library only. Text is never sent anywhere.
"""

from __future__ import annotations

import html
import json
import re
from pathlib import Path

COVERED, PARTLY, MISSING, NOT_FOUND = "covered", "partly", "missing", "not-found"

_TAGS = re.compile(r"<(script|style)\b.*?</\1>|<[^>]+>", re.S | re.I)
_SPLIT = re.compile(r"(?<=[.!?])\s+|\n+")
_SPACE = re.compile(r"\s+")


def load_pack(path: str | Path) -> dict:
    """Read a rule pack (JSON) from disk."""
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def clean_text(text: str, is_html: bool = False) -> str:
    """Strip HTML tags if needed and unescape entities."""
    if is_html:
        text = _TAGS.sub("\n", text)
    return html.unescape(text)


_LEAD = re.compile(r"^[#>*\-\s]+")
MIN_WORDS = 6  # shorter lines (headings, labels) are only used as a last resort


def sentences(text: str) -> list[str]:
    """Split text into trimmed sentences, keeping line breaks as boundaries.

    Markdown markers at the start of a line (#, >, *, -) are removed.
    """
    parts = (_LEAD.sub("", _SPACE.sub(" ", p).strip()) for p in _SPLIT.split(text))
    return [p for p in parts if p]


def _pattern(phrase: str) -> re.Pattern:
    # Match at the start of a word, case-insensitive. The end is open, so
    # "rectif" matches "rectify" and "rectification".
    return re.compile(r"(?<![a-z0-9])" + re.escape(phrase.lower()))


def _find(sents: list[str], phrases: list[str]) -> tuple[str, str] | None:
    """Return (phrase, sentence) for the first phrase found, or None."""
    lowered = [s.lower() for s in sents]
    # First pass: full sentences only. Second pass: headings and short lines too.
    for full_only in (True, False):
        for phrase in phrases:
            pat = _pattern(phrase)
            for original, low in zip(sents, lowered):
                if full_only and len(original.split()) < MIN_WORDS:
                    continue
                if pat.search(low):
                    return phrase, original
    return None


def _trim(s: str, limit: int = 240) -> str:
    return s if len(s) <= limit else s[: limit - 1].rstrip() + "…"


REVIEWER_TYPES = {"self": "self-review", "community": "community review", "lawyer": "lawyer", "legal-aid": "legal aid"}
VERIFIED_BY = {"lawyer", "legal-aid"}


def review_label(pack: dict) -> str:
    """Human-readable review line. Only a lawyer or legal-aid review is shown as a review."""
    r = pack.get("review") or {}
    if r.get("reviewer_type") in VERIFIED_BY:
        cred = f", {r['credential']}" if r.get("credential") else ""
        return f"Reviewed by {r['reviewed_by']} ({REVIEWER_TYPES[r['reviewer_type']]}{cred}), {r.get('date', 'date unknown')}"
    date = f" (last checked {r['date']})" if r.get("date") else ""
    return f"Written from official sources; not yet reviewed by a lawyer{date}"


def check_rule(rule: dict, sents: list[str]) -> dict:
    """Evaluate one rule. Status: covered, partly, missing or not-found."""
    results = []
    for chk in rule["checks"]:
        hit = _find(sents, chk["any"])
        results.append({
            "name": chk["name"],
            "found": hit is not None,
            "matched": hit[0] if hit else None,
            "evidence": _trim(hit[1]) if hit else None,
        })
    found = sum(r["found"] for r in results)
    if found == len(results):
        status = COVERED
    elif found:
        status = PARTLY
    else:
        status = NOT_FOUND if rule.get("conditional") else MISSING
    return {
        "id": rule["id"], "title": rule["title"], "reference": rule["reference"],
        "explain": rule["explain"], "fix": rule["fix"],
        "conditional": bool(rule.get("conditional")),
        "status": status, "checks": results,
    }


def check_text(text: str, pack: dict) -> dict:
    """Check a text against one rule pack and return a report dictionary."""
    sents = sentences(text)
    rules = [check_rule(r, sents) for r in pack["rules"]]
    count = {s: sum(r["status"] == s for r in rules) for s in (COVERED, PARTLY, MISSING, NOT_FOUND)}
    return {
        "pack": {**{k: pack.get(k) for k in ("id", "name", "jurisdiction", "law", "source", "version", "status", "note")},
                 "review": pack.get("review", {}), "review_label": review_label(pack)},
        "summary": {"total": len(rules), **count},
        "rules": rules,
    }
