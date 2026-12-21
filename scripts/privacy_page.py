"""Build app/privacy.html from PRIVACY.md.

Run after editing PRIVACY.md:  python3 scripts/privacy_page.py
It also re-runs Haq's own GDPR and DPDP checks and prints the result on the page.
"""
import html
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINK = re.compile(r"(https://[^\s)]+?)([.,]?)(?=[\s)]|$)")


def inline(text: str) -> str:
    out = html.escape(text, quote=False)
    out = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", out)

    def link(m):
        url, tail = m.group(1), m.group(2)
        return f'<a href="{url}" target="_blank" rel="noopener noreferrer">{url}</a>{tail}'

    return LINK.sub(link, out)


def body(md: str) -> str:
    parts, items, toc = [], [], []
    for line in md.splitlines():
        if line.startswith("- "):
            items.append(f"<li>{inline(line[2:])}</li>")
            continue
        if items:
            parts.append("<ul>\n" + "\n".join(items) + "\n</ul>")
            items = []
        if line.startswith("# "):
            parts.append(f"<h1>{inline(line[2:])}</h1>")
        elif line.startswith("## "):
            toc.append(f'<li><a href="#p{len(toc) + 1}">{inline(line[3:])}</a></li>')
            parts.append(f'<h2 id="p{len(toc)}">{inline(line[3:])}</h2>')
        elif line.strip():
            parts.append(f"<p>{inline(line)}</p>")
    if items:
        parts.append("<ul>\n" + "\n".join(items) + "\n</ul>")
    # "On this page" list goes after the date line, before the first section
    first = next(i for i, p in enumerate(parts) if p.startswith("<h2"))
    parts.insert(first, '<nav class="ptoc" aria-label="On this page"><ul>' + "".join(toc) + "</ul></nav>")
    return "\n".join(parts)


def score(pack: str) -> str:
    out = subprocess.run([sys.executable, "-m", "haq", "check", "PRIVACY.md", "--packs", pack, "--format", "json"],
                         cwd=ROOT, capture_output=True, text=True).stdout
    import json
    data = json.loads(out)
    res = data[0] if isinstance(data, list) else data
    rows = res.get("results") or res.get("rules") or []
    ok = sum(1 for r in rows if str(r.get("status", "")).lower() == "covered")
    return f"{ok} of {len(rows)}"


def main():
    md = (ROOT / "PRIVACY.md").read_text(encoding="utf-8")
    page = ROOT / "app" / "privacy.html"
    old = page.read_text(encoding="utf-8")
    start = old.index('<article class="card prose-c">') + len('<article class="card prose-c">')
    end = old.index("</article>")
    note = (f'<p class="muted small">This notice was checked with Haq\'s own compliance checker: '
            f'{score("gdpr")} GDPR Article 13 items and {score("dpdp")} DPDP Act items covered.</p>')
    page.write_text(old[:start] + "\n" + body(md) + "\n" + note + "\n" + old[end:], encoding="utf-8")
    print("Wrote", page.relative_to(ROOT))


if __name__ == "__main__":
    main()
