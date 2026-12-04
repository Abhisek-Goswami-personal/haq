"""Validate every rule pack before it ships. Used by the tests and by the build.

Run: python -m haq.validate   (exit code 1 if any pack has a problem)
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REVIEWER_TYPES = {"self", "community", "lawyer", "legal-aid"}
STATUSES = {"community-draft", "verified"}
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
URL = re.compile(r"^https://")
EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[a-z]{2,}$")
OPS = {"eq", "ne", "lt", "lte", "gt", "gte", "in"}


def _need(obj: dict, keys: tuple, where: str, errors: list) -> None:
    for k in keys:
        if k not in obj or obj[k] in (None, "", []):
            errors.append(f"{where}: missing '{k}'")


def validate_pack(pack: dict, name: str) -> list[str]:
    errors: list[str] = []
    _need(pack, ("id", "name", "module", "version", "status", "review"), name, errors)

    review = pack.get("review") or {}
    _need(review, ("reviewed_by", "reviewer_type", "date"), f"{name} review", errors)
    if review.get("reviewer_type") not in REVIEWER_TYPES:
        errors.append(f"{name}: reviewer_type must be one of {sorted(REVIEWER_TYPES)}")
    if review.get("date") and not DATE.match(review["date"]):
        errors.append(f"{name}: review date must be YYYY-MM-DD")
    if pack.get("status") not in STATUSES:
        errors.append(f"{name}: status must be one of {sorted(STATUSES)}")
    if pack.get("status") == "verified" and review.get("reviewer_type") not in {"lawyer", "legal-aid"}:
        errors.append(f"{name}: only a lawyer or legal-aid review can mark a pack 'verified'")
    for url in pack.get("watch", []):
        if not URL.match(url):
            errors.append(f"{name}: watch URL must use https: {url}")

    module = pack.get("module")
    if module == "compliance":
        _need(pack, ("law", "source", "rules"), name, errors)
        ids = set()
        for rule in pack.get("rules", []):
            rid = rule.get("id", "?")
            _need(rule, ("id", "title", "reference", "explain", "fix", "checks"), f"{name} {rid}", errors)
            if rid in ids:
                errors.append(f"{name}: duplicate rule id {rid}")
            ids.add(rid)
            for chk in rule.get("checks", []):
                if not chk.get("any"):
                    errors.append(f"{name} {rid}: a check needs at least one phrase")
                for phrase in chk.get("any", []):
                    if phrase != phrase.lower():
                        errors.append(f"{name} {rid}: phrase must be lowercase: {phrase}")
    elif module == "report":
        _need(pack, ("questions", "incidents", "routes", "legal_aid", "evidence", "sources"), name, errors)
        qids = {q["id"] for q in pack.get("questions", [])}
        routes = set(pack.get("routes", {}))
        for inc in pack.get("incidents", []):
            iid = inc.get("id", "?")
            _need(inc, ("id", "title", "example", "laws", "routes"), f"{name} {iid}", errors)
            for law in inc.get("laws", []):
                _need(law, ("ref", "title"), f"{name} {iid} law", errors)
                for cond in law.get("when", []):
                    if cond not in qids:
                        errors.append(f"{name} {iid}: unknown question '{cond}' in {law.get('ref')}")
            for r in inc.get("routes", []):
                if r not in routes:
                    errors.append(f"{name} {iid}: unknown route '{r}'")
        for rid, route in pack.get("routes", {}).items():
            _need(route, ("title", "text"), f"{name} route {rid}", errors)
            for cond in route.get("when", []):
                if cond not in qids:
                    errors.append(f"{name} route {rid}: unknown question '{cond}'")
            for key in ("url", "officer_list"):
                if route.get(key) and not URL.match(route[key]):
                    errors.append(f"{name} route {rid}: {key} must use https")
    elif module == "platform":
        _need(pack, ("kind", "rules", "report", "grievance", "sources"), name, errors)
        if not isinstance(pack.get("intermediary"), bool):
            errors.append(f"{name}: 'intermediary' must be true or false")
        for rule in pack.get("rules", []):
            _need(rule, ("id", "title", "text", "source"), f"{name} {rule.get('id', '?')}", errors)
        for sid, svc in (pack.get("services") or {}).items():
            _need(svc, ("label",), f"{name} service {sid}", errors)
            if svc.get("available") is False:
                _need(svc, ("note",), f"{name} service {sid}", errors)
            else:
                _need(svc, ("grievance",), f"{name} service {sid}", errors)
            email = (svc.get("grievance") or {}).get("email")
            if email and not EMAIL.match(email):
                errors.append(f"{name} service {sid}: invalid email {email}")
    elif module == "benefits":
        _need(pack, ("profile", "schemes", "catalogue", "sources"), name, errors)
        fields = {f.get("id"): f for f in pack.get("profile", [])}
        for f in pack.get("profile", []):
            _need(f, ("id", "type", "label"), f"{name} field {f.get('id', '?')}", errors)
            if f.get("type") not in {"number", "choice", "yesno"}:
                errors.append(f"{name} field {f.get('id')}: type must be number, choice or yesno")
            if f.get("type") == "choice" and not f.get("options"):
                errors.append(f"{name} field {f.get('id')}: a choice needs options")
        ids = set()
        for sc in pack.get("schemes", []):
            sid = sc.get("id", "?")
            _need(sc, ("id", "name", "benefit", "cost", "documents", "how", "url", "source", "rules"), f"{name} {sid}", errors)
            if sid in ids:
                errors.append(f"{name}: duplicate scheme id {sid}")
            ids.add(sid)
            for key in ("url", "source"):
                if sc.get(key) and not URL.match(sc[key]):
                    errors.append(f"{name} {sid}: {key} must use https")
            for r in sc.get("rules", []):
                _need(r, ("field", "op", "why"), f"{name} {sid} rule", errors)
                if r.get("op") not in OPS:
                    errors.append(f"{name} {sid}: unknown op '{r.get('op')}'")
                f = fields.get(r.get("field"))
                if not f:
                    errors.append(f"{name} {sid}: unknown field '{r.get('field')}'")
                    continue
                vals = r.get("value") if isinstance(r.get("value"), list) else [r.get("value")]
                if f["type"] == "choice":
                    allowed = {o["id"] for o in f.get("options", [])}
                    for v in vals:
                        if v not in allowed:
                            errors.append(f"{name} {sid}: '{v}' is not an option of '{f['id']}'")
                elif f["type"] == "yesno" and not all(isinstance(v, bool) for v in vals):
                    errors.append(f"{name} {sid}: '{f['id']}' needs true or false")
                elif f["type"] == "number" and not all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in vals):
                    errors.append(f"{name} {sid}: '{f['id']}' needs a number")
    else:
        errors.append(f"{name}: unknown module '{module}'")
    return errors


def validate_all(root: Path = ROOT) -> list[str]:
    errors = []
    for path in sorted((root / "packs").rglob("*.json")):
        try:
            pack = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as e:
            errors.append(f"{path.name}: invalid JSON ({e})")
            continue
        errors += validate_pack(pack, str(path.relative_to(root)))
    return errors


if __name__ == "__main__":
    problems = validate_all()
    for p in problems:
        print("✗", p)
    print("All packs valid." if not problems else f"{len(problems)} problem(s) found.")
    sys.exit(1 if problems else 0)
