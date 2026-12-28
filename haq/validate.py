"""Validate every rule pack before it ships. Used by the tests and by the build.

Run: python -m haq.validate   (exit code 1 if any pack has a problem)
"""

from __future__ import annotations

import json
import re
from datetime import date, timedelta
import sys
from urllib.parse import urlparse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REVIEWER_TYPES = {"self", "community", "lawyer", "legal-aid"}
STATUSES = {"community-draft", "verified"}
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
URL = re.compile(r"^https://")
EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[a-z]{2,}$")
OPS = {"eq", "ne", "lt", "lte", "gt", "gte", "in"}
# "Did you know?" facts cite the law itself or the body that runs it, never news or law-firm notes.
OFFICIAL_HOSTS = (".gov.in", ".nic.in", ".sansad.in", "rbi.org.in", ".mygov.in", ".europa.eu", ".gov.uk", "ico.org.uk", ".gov")
RECHECK_MAX_DAYS = 200  # about six months, with a little room


def _next_day(day: str) -> str:
    try:
        return (date.fromisoformat(day) + timedelta(days=1)).isoformat()
    except ValueError:
        return day


def _official(url: str) -> bool:
    host = urlparse(url).hostname or ""
    return any(host == h.lstrip(".") or host.endswith(h if h.startswith(".") else "." + h) for h in OFFICIAL_HOSTS)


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
        _need(pack, ("places", "types", "victims", "questions", "laws", "routes", "route_order", "legal_aid", "evidence", "sources"), name, errors)
        # Every "when" token must name something the person can actually answer.
        known = {f"place:{p['id']}" for p in pack.get("places", [])}
        known |= {f"type:{t['id']}" for t in pack.get("types", [])}
        known |= {f"victim:{v['id']}" for v in pack.get("victims", [])}
        known |= {f"q:{q['id']}" for q in pack.get("questions", [])}
        known |= {"platform:intermediary", "platform:ecommerce", "platform:in_person"}
        qids = {q["id"] for q in pack.get("questions", [])}
        for t in pack.get("types", []):
            _need(t, ("id", "label", "hint", "sample"), f"{name} type {t.get('id', '?')}", errors)
        for q in pack.get("questions", []):
            if q.get("only_if") and q["only_if"] not in qids:
                errors.append(f"{name} question {q.get('id')}: unknown only_if '{q['only_if']}'")

        def check_when(when, where):
            if when is None:
                return
            if not isinstance(when, dict) or set(when) - {"all", "any", "none"}:
                errors.append(f"{where}: 'when' must be an object with all, any or none")
                return
            for tok in [t for k in ("all", "any", "none") for t in when.get(k, [])]:
                if tok not in known and not tok.startswith("platform:"):
                    errors.append(f"{where}: unknown condition '{tok}'")

        for law in pack.get("laws", []):
            _need(law, ("ref", "title", "when"), f"{name} law {law.get('ref', '?')}", errors)
            if law.get("source") and not URL.match(law["source"]):
                errors.append(f"{name} law {law.get('ref')}: source must use https")
            check_when(law.get("when"), f"{name} law {law.get('ref')}")
        # Each law says, in one plain line, what the police will want to use it.
        for law in pack.get("laws", []):
            if not str(law.get("needs", "")).strip():
                errors.append(f"{name} law {law.get('ref')}: needs a 'needs' line (what the police will want)")
        # Proof checklist: items shown for the situation, some ticked by what the person added.
        seen_proof = set()
        for item in pack.get("proof", []):
            pid = item.get("id", "?")
            _need(item, ("id", "text"), f"{name} proof {pid}", errors)
            if pid in seen_proof:
                errors.append(f"{name}: duplicate proof item {pid}")
            seen_proof.add(pid)
            if item.get("when"):
                check_when(item["when"], f"{name} proof {pid}")
            auto = item.get("auto", "")
            if auto and not (auto == "files" or re.fullmatch(r"field:d-[a-z]+(:url)?", auto)):
                errors.append(f"{name} proof {pid}: auto must be 'files' or 'field:d-<name>[:url]'")
        # Words in what the person types can suggest an answer (never a verdict).
        for i, hint in enumerate(pack.get("text_hints", [])):
            facts = hint.get("facts") or []
            if not facts or any(f not in known or f.startswith(("place:", "victim:")) for f in facts):
                errors.append(f"{name} text hint {i}: facts must be type: or q: conditions the person can answer")
            words = hint.get("words") or []
            if not words or any(not isinstance(w, str) or not w.strip() or w != w.lower() for w in words):
                errors.append(f"{name} text hint {i}: words must be non-empty lowercase text")
        for i, note in enumerate(pack.get("notes", [])):
            _need(note, ("when", "text"), f"{name} note {i}", errors)
            check_when(note.get("when"), f"{name} note {i}")
        routes = pack.get("routes", {})
        for rid in pack.get("route_order", []):
            if rid not in routes:
                errors.append(f"{name}: route_order names unknown route '{rid}'")
        for rid, route in routes.items():
            _need(route, ("title", "text", "action"), f"{name} route {rid}", errors)
            if route.get("action") not in {"phone", "email", "portal", "pdf", "steps", "info"}:
                errors.append(f"{name} route {rid}: unknown action '{route.get('action')}'")
            check_when(route.get("when"), f"{name} route {rid}")
            for key in ("url", "officer_list"):
                if route.get(key) and not URL.match(route[key]):
                    errors.append(f"{name} route {rid}: {key} must use https")
    elif module == "platform":
        _need(pack, ("kind", "category", "rules", "report", "grievance", "sources"), name, errors)
        for flag in ("intermediary", "ecommerce", "in_person"):
            if not isinstance(pack.get(flag), bool):
                errors.append(f"{name}: '{flag}' must be true or false")
        email = (pack.get("grievance") or {}).get("email")
        if email and not EMAIL.match(email):
            errors.append(f"{name}: invalid grievance email {email}")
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
            g = sc.get("grievance")
            if g is not None:
                _need(g, ("first", "source"), f"{name} {sid} grievance", errors)
                for key in ("portal", "source"):
                    if g.get(key) and not URL.match(g[key]):
                        errors.append(f"{name} {sid}: grievance {key} must use https")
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
    elif module == "awareness":
        _need(pack, ("facts", "watch", "max_facts"), name, errors)
        # One in, one out: a pack never holds more facts than its max_facts (decided in portfolio #62).
        # Raising max_facts is a content decision, made in review, not a way around this check.
        cap = pack.get("max_facts")
        if cap is not None and (not isinstance(cap, int) or isinstance(cap, bool) or cap < 14):
            errors.append(f"{name}: max_facts must be a whole number of at least 14")
        elif cap is not None and len(pack.get("facts", [])) > cap:
            errors.append(f"{name}: {len(pack['facts'])} facts, more than max_facts {cap}; retire one for each one you add")
        watched = set(pack.get("watch", []))
        for fact in pack.get("facts", []):
            if fact.get("source") and fact["source"] not in watched:
                errors.append(f"{name} fact {fact.get('id', '?')}: add its source to the pack's watch list")
        ids = set()
        for fact in pack.get("facts", []):
            where = f"{name} fact {fact.get('id', '?')}"
            _need(fact, ("id", "law", "source", "checked_on", "recheck_by", "en", "hi", "bn", "es", "fr", "de", "mr", "ta", "te", "ml", "kn", "ur"), where, errors)
            if fact.get("source") and not _official(fact["source"]):
                errors.append(f"{where}: source must be an official site (law, regulator or government), not news or a law firm")
            # When the fact was last confirmed against its source, and when it must be confirmed again:
            # about six months later, or the fact's own start or end date if that comes first.
            dates_ok = True
            for key in ("checked_on", "recheck_by"):
                if key in fact and not DATE.match(str(fact[key])):
                    errors.append(f"{where}: {key} must be YYYY-MM-DD")
                    dates_ok = False
            if dates_ok and fact.get("checked_on") and fact.get("recheck_by"):
                gap = (date.fromisoformat(fact["recheck_by"]) - date.fromisoformat(fact["checked_on"])).days
                if gap < 0:
                    errors.append(f"{where}: recheck_by is before checked_on")
                elif gap > RECHECK_MAX_DAYS:
                    errors.append(f"{where}: recheck_by is more than about six months after checked_on")
                if fact.get("until") and fact["recheck_by"] > fact["until"]:
                    errors.append(f"{where}: recheck_by must be on or before until")
            if fact.get("id") in ids:
                errors.append(f"{where}: duplicate id")
            ids.add(fact.get("id"))
            if fact.get("source") and not URL.match(fact["source"]):
                errors.append(f"{where}: source must use https")
            for lang in ("en", "hi", "bn", "es", "fr", "de", "mr", "ta", "te", "ml", "kn", "ur"):
                for key in ("title", "text", "example"):
                    if not str((fact.get(lang) or {}).get(key, "")).strip():
                        errors.append(f"{where}: missing {lang} {key}")
            # Optional "from" / "until" (YYYY-MM-DD, both days included) let a fact switch
            # on or off when a law changes, by the phone's own date, with no update needed.
            for key in ("from", "until"):
                if key in fact and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(fact[key])):
                    errors.append(f"{where}: {key} must be YYYY-MM-DD")
            if fact.get("from") and fact.get("until") and fact["from"] > fact["until"]:
                errors.append(f"{where}: from is after until")
        # Every day needs enough facts: check today and each date where a fact starts or ends.
        facts = pack.get("facts", [])
        days = {date.today().isoformat()} | {f["from"] for f in facts if f.get("from")} | {_next_day(f["until"]) for f in facts if f.get("until")}
        for day in sorted(days):
            live = [f for f in facts if f.get("from", "0000-00-00") <= day <= f.get("until", "9999-12-31")]
            if len(live) < 14:
                errors.append(f"{name}: only {len(live)} facts on {day}; needs at least 14 (one week, twice a day)")
    elif module == "directory":
        _need(pack, ("apps", "steps", "grievance_text", "grievance_find", "paid_question", "sources"), name, errors)
        platform_ids = {p.stem for p in (ROOT / "packs" / "platforms").glob("*.json")}
        seen = {}
        for app in pack.get("apps", []):
            where = f"{name} app {app.get('name', '?')}"
            _need(app, ("name", "kind", "category", "url"), where, errors)
            if app.get("kind") not in {"social", "ecommerce"}:
                errors.append(f"{where}: kind must be social or ecommerce")
            if app.get("url") and not URL.match(app["url"]):
                errors.append(f"{where}: url must use https")
            if app.get("pack") and app["pack"] not in platform_ids:
                errors.append(f"{where}: no platform pack '{app['pack']}'")
            g = app.get("grievance") or {}
            if g.get("email") and not EMAIL.match(g["email"]):
                errors.append(f"{where}: invalid grievance email {g['email']}")
            for key in ("url", "source"):
                if g.get(key) and not URL.match(g[key]):
                    errors.append(f"{where}: grievance {key} must use https")
            for n in [app.get("name", ""), *app.get("aliases", [])]:
                k = "".join(ch for ch in n.lower() if ch.isalnum())
                if k in seen and seen[k] != app.get("name"):
                    errors.append(f"{where}: '{n}' is also used by {seen[k]}")
                seen[k] = app.get("name")
    elif module == "map":
        # Compliance map: every entry names an official https source, real
        # regions and industries, and says whether it is a law or a standard.
        _need(pack, ("industries", "regions", "items", "checklist"), name, errors)
        regions = {r["id"] for r in pack.get("regions", [])}
        industries = {i["id"] for i in pack.get("industries", [])} | {"all"}
        ids = set()
        for it in pack.get("items", []):
            iid = it.get("id", "?")
            _need(it, ("id", "name", "kind", "regions", "industries", "what", "applies", "source", "status"), f"{name} {iid}", errors)
            if iid in ids:
                errors.append(f"{name}: duplicate entry {iid}")
            ids.add(iid)
            if it.get("kind") not in {"law", "standard"}:
                errors.append(f"{name} {iid}: kind must be law or standard")
            if it.get("status") not in {"in-force", "phased", "proposed"}:
                errors.append(f"{name} {iid}: status must be in-force, phased or proposed")
            if it.get("status") in {"phased", "proposed"} and not it.get("dates"):
                errors.append(f"{name} {iid}: a phased or proposed entry needs its dates")
            for u in [it.get("source", "")] + it.get("watch", []):
                if not URL.match(u or ""):
                    errors.append(f"{name} {iid}: source must use https: {u}")
            for r in it.get("regions", []):
                if r not in regions:
                    errors.append(f"{name} {iid}: unknown region {r}")
            for i in it.get("industries", []):
                if i not in industries:
                    errors.append(f"{name} {iid}: unknown industry {i}")
        for r in regions:
            if not any(r in it.get("regions", []) for it in pack.get("items", [])):
                errors.append(f"{name}: no entry for region {r}")
        for i in industries - {"all"}:
            if not any(i in it.get("industries", []) or "all" in it.get("industries", []) for it in pack.get("items", [])):
                errors.append(f"{name}: no entry for industry {i}")
        for r in pack.get("regions", []):
            if not r.get("client_note"):
                errors.append(f"{name}: region {r.get('id')} needs a client_note (why its laws can reach a company based elsewhere)")
        item_ids = {it.get("id") for it in pack.get("items", [])}
        for rule in pack.get("rules", []):
            rid = rule.get("id", "?")
            _need(rule, ("id", "home", "clients_outside", "text", "source"), f"{name} rule {rid}", errors)
            if rule.get("home") not in regions or rule.get("clients_outside") not in regions:
                errors.append(f"{name} rule {rid}: unknown region")
            if rule.get("item") and rule["item"] not in item_ids:
                errors.append(f"{name} rule {rid}: unknown entry {rule['item']}")
            if not URL.match(rule.get("source", "")):
                errors.append(f"{name} rule {rid}: source must use https")
        for u in pack.get("checklist_sources", []):
            if not URL.match(u):
                errors.append(f"{name}: checklist source must use https: {u}")
    elif module == "scam":
        # Scam reports: every country route names an official https source,
        # a known kind, and a note that exists. Haq never sends anything itself.
        _need(pack, ("notes", "types", "contacts", "payments", "shared", "evidence", "general", "countries"), name, errors)
        notes = pack.get("notes", {})
        kinds = {"online", "call", "sms", "email", "app", "in-person"}
        def check_routes(routes, where):
            if not routes:
                errors.append(f"{where}: needs at least one route")
            for r in routes:
                _need(r, ("kind", "label", "note"), where, errors)
                if r.get("kind") not in kinds:
                    errors.append(f"{where}: unknown route kind {r.get('kind')}")
                if r.get("note") not in notes:
                    errors.append(f"{where}: unknown note {r.get('note')}")
                if r.get("kind") in {"online", "app"} and not URL.match(r.get("url", "")):
                    errors.append(f"{where}: {r.get('label')} needs an https url")
                if r.get("url") and not URL.match(r["url"]):
                    errors.append(f"{where}: url must use https: {r['url']}")
                if r.get("kind") in {"call", "sms"} and not re.match(r"^[+#]?[0-9]{3,15}$", r.get("tel", "")):
                    errors.append(f"{where}: {r.get('label')} needs a phone number")
                if r.get("kind") == "email" and not EMAIL.match(r.get("email", "")):
                    errors.append(f"{where}: {r.get('label')} needs an email address")
        for key in ("types", "contacts", "platforms", "payments", "shared", "evidence"):
            seen = set()
            for it in pack.get(key, []):
                _need(it, ("id", "name"), f"{name} {key}", errors)
                if key == "platforms" and not URL.match(it.get("url", "")):
                    errors.append(f"{name} platforms: {it.get('id')} needs its official https report page")
                if it.get("id") in seen:
                    errors.append(f"{name} {key}: duplicate {it.get('id')}")
                seen.add(it.get("id"))
        check_routes(pack.get("general", {}).get("routes", []), f"{name} general")
        codes = set()
        for c in pack.get("countries", []):
            code = c.get("code", "?")
            _need(c, ("code", "name", "calls", "routes", "sources"), f"{name} {code}", errors)
            for n, who in c.get("calls") or []:
                if not re.match(r"^[0-9]{2,6}$", n) or not who or not set(who) <= {"police", "ambulance", "fire", "women", "children"}:
                    errors.append(f"{name} {code}: bad emergency call {n} {who}")
            if not re.match(r"^[A-Z]{2}$", code):
                errors.append(f"{name} {code}: code must be two capital letters")
            if code in codes:
                errors.append(f"{name}: duplicate country {code}")
            codes.add(code)
            check_routes(c.get("routes", []), f"{name} {code}")
            for u in c.get("sources", []):
                if not URL.match(u):
                    errors.append(f"{name} {code}: source must use https: {u}")
            if c.get("dial") is not None and not re.match(r"^\+[0-9]{1,4}$", c["dial"]):
                errors.append(f"{name} {code}: dial must look like +91")
            for z in c.get("zones", []):
                if not re.match(r"^[A-Za-z]+/[A-Za-z_]+$", z):
                    errors.append(f"{name} {code}: unknown time zone {z}")
            # Laws: an official https source, a known kind, a unique id
            law_ids = set()
            for law in c.get("laws", []):
                _need(law, ("id", "kind", "ref", "source"), f"{name} {code} law", errors)
                if law.get("kind") not in pack.get("law_kinds", {}):
                    errors.append(f"{name} {code}: unknown law kind {law.get('kind')}")
                if not URL.match(law.get("source", "")):
                    errors.append(f"{name} {code}: law {law.get('id')} needs an https source")
                if law.get("id") in law_ids:
                    errors.append(f"{name} {code}: duplicate law {law.get('id')}")
                law_ids.add(law.get("id"))
            if c.get("laws_note") and c["laws_note"] not in notes:
                errors.append(f"{name} {code}: unknown laws_note {c['laws_note']}")
        type_ids = {t.get("id") for t in pack.get("types", [])}
        for kind in pack.get("law_rules", {}):
            if kind not in pack.get("law_kinds", {}):
                errors.append(f"{name}: law_rules has unknown kind {kind}")
        for h in pack.get("text_hints", []):
            if h.get("type") not in type_ids or not h.get("words"):
                errors.append(f"{name}: text_hints entry needs a known type and words")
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


def facts_due(on: str | None = None, root: Path = ROOT) -> list[str]:
    """Facts whose recheck_by date has come: confirm each against its source again, or switch it off."""
    day = on or date.today().isoformat()
    due = []
    for path in sorted((root / "packs" / "awareness").glob("*.json")):
        for fact in json.loads(path.read_text(encoding="utf-8")).get("facts", []):
            if fact.get("until", "9999-12-31") < day:
                continue  # already switched off by its own end date
            if fact.get("recheck_by", "0000-00-00") <= day:
                due.append(f"{path.relative_to(root)} {fact.get('id')}: recheck by {fact.get('recheck_by')} (checked {fact.get('checked_on')}) {fact.get('source')}")
    return due


if __name__ == "__main__":
    if "--due" in sys.argv:
        # python -m haq.validate --due [YYYY-MM-DD]: list facts to re-confirm (never fails the build)
        rest = sys.argv[sys.argv.index("--due") + 1:]
        listed = facts_due(rest[0] if rest else None)
        print("\n".join(listed) if listed else "No facts are due for a recheck.")
        sys.exit(0)
    problems = validate_all()
    for p in problems:
        print("✗", p)
    print("All packs valid." if not problems else f"{len(problems)} problem(s) found.")
    sys.exit(1 if problems else 0)
