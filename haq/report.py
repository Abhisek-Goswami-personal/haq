"""Turn engine reports into text or Markdown."""

from __future__ import annotations

LABEL = {"covered": "Covered", "partly": "Partly covered", "missing": "Missing", "not-found": "Not found (may not apply)"}
ICON = {"covered": "✅", "partly": "🟡", "missing": "❌", "not-found": "➖"}

DISCLAIMER = ("Haq shows legal information as per law. It is not legal advice. "
              "Check every result and act at your own discretion; for serious or "
              "sensitive matters, consult a lawyer or free legal aid.")


def _score(rep: dict) -> str:
    s = rep["summary"]
    return f"{s['covered']} of {s['total']} covered, {s['partly']} partly, {s['missing']} missing"


def to_markdown(reports: list[dict], source_name: str = "your text") -> str:
    out = [f"# Haq compliance report", "", f"Checked: **{source_name}**", "", f"> {DISCLAIMER}", ""]
    for rep in reports:
        p = rep["pack"]
        out += [f"## {p['name']}", "",
                f"**{_score(rep)}.** Rule pack v{p['version']}, {p['status']}. {p['review_label']}. "
                f"Source: {p['source']}", ""]
        if p.get("note"):
            out += [f"*{p['note']}*", ""]
        out += ["| Status | Rule | Reference |", "| --- | --- | --- |"]
        for r in rep["rules"]:
            out.append(f"| {ICON[r['status']]} {LABEL[r['status']]} | {r['id']}: {r['title']} | {r['reference']} |")
        out.append("")
        for r in rep["rules"]:
            out += [f"### {ICON[r['status']]} {r['id']}: {r['title']} ({r['reference']})", "", r["explain"], ""]
            for c in r["checks"]:
                if c["found"]:
                    out.append(f"- **{c['name']}:** found. *\"{c['evidence']}\"*")
                else:
                    out.append(f"- **{c['name']}:** not found.")
            if r["status"] != "covered":
                out += ["", f"**Fix tip:** {r['fix']}"]
            out.append("")
    return "\n".join(out).rstrip() + "\n"


def to_text(reports: list[dict], source_name: str = "your text") -> str:
    out = [f"Haq compliance report: {source_name}", "=" * 40]
    for rep in reports:
        out += ["", rep["pack"]["name"], _score(rep), "-" * 40]
        for r in rep["rules"]:
            out.append(f"{ICON[r['status']]} {r['id']:<8} {LABEL[r['status']]:<26} {r['title']}")
            if r["status"] in ("missing", "partly"):
                miss = ", ".join(c["name"] for c in r["checks"] if not c["found"])
                out.append(f"   not found: {miss}")
                out.append(f"   fix: {r['fix']}")
    out += ["", DISCLAIMER]
    return "\n".join(out) + "\n"
