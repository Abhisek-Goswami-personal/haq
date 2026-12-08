"""Write each page's FAQ structured data from the questions it shows.

Search engines and AI assistants read this data; built from the visible
questions, it can't drift from them. Run after editing a page's FAQ:
    python3 scripts/faq_ld.py
tests/test_home_meta.py checks every page stays in step.
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES = ["report.html", "benefits.html", "compliance.html", "community.html"]
MARK = '<script type="application/ld+json" id="faq-ld">'


def plain(s: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()


# Only the questions under "Questions about this page" (details.faq-q) count; other boxes on
# the page, such as "How were these sample cases chosen?" or the SOS message preview, don't.
FAQ = re.compile(r'<details class="faq-q"[^>]*>\s*<summary[^>]*>((?:(?!</summary>).)*)</summary>\s*<p[^>]*>((?:(?!</p>).)*)</p>', re.S)


def pairs(page: str):
    return [(q, a) for q, a in ((plain(q), plain(a)) for q, a in FAQ.findall(page)) if q and a]


def block(page: str) -> str:
    data = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in pairs(page)]}
    return MARK + json.dumps(data, ensure_ascii=False) + "</script>"


def main():
    for name in PAGES:
        path = ROOT / "app" / name
        page = path.read_text(encoding="utf-8")
        if not pairs(page):
            continue
        page = re.sub(re.escape(MARK) + r".*?</script>\n?", "", page, flags=re.S)
        page = page.replace("</head>", block(page) + "\n</head>", 1)
        path.write_text(page, encoding="utf-8")
        print(f"{name}: {len(pairs(page))} questions")


if __name__ == "__main__":
    main()
