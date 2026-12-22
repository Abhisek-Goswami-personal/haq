"""The home page's structured data and llms.txt (what search engines and AI
assistants read) must match the page and the current version.

Search results can show the FAQ answers and app details from this data, so an
answer that drifts from the visible FAQ shows people out-of-date facts.

Run: python -m unittest discover -s tests
"""

import html
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = (ROOT / "app/index.html").read_text(encoding="utf-8")


def _plain(s: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()


class HomeStructuredData(unittest.TestCase):
    def setUp(self):
        block = re.search(r'<script type="application/ld\+json">(.*?)</script>', PAGE, re.S)
        self.assertIsNotNone(block, "home page has no structured data")
        self.graph = {g["@type"]: g for g in json.loads(block.group(1))["@graph"]}

    def test_version_matches_package(self):
        version = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
        self.assertEqual(self.graph["WebApplication"]["softwareVersion"], version)
        llms = (ROOT / "app/llms.txt").read_text(encoding="utf-8")
        self.assertIn(f"Version {version} ", llms, "app/llms.txt names another version")

    def test_faq_matches_visible_faq(self):
        visible = {_plain(q): _plain(a) for q, a in re.findall(r"<summary[^>]*>(.*?)</summary><p[^>]*>(.*?)</p>", PAGE, re.S)}
        # The home page draws its questions in the browser now, so it may carry FAQ data only for questions that are in its HTML.
        for item in self.graph.get("FAQPage", {}).get("mainEntity", []):
            with self.subTest(item["name"]):
                self.assertIn(item["name"], visible, "question is not on the page")
                self.assertEqual(item["acceptedAnswer"]["text"], visible[item["name"]])


class SitemapPages(unittest.TestCase):
    """Every page in the sitemap may be indexed and names itself as the main address. The live location page may not."""

    def test_each_page(self):
        locs = re.findall(r"<loc>https://haq\.abhisek-goswami\.com(/[^<]*)</loc>", (ROOT / "app/sitemap.xml").read_text(encoding="utf-8"))
        self.assertIn("/sos/sos", locs)
        self.assertIn("/phone/phone", locs)
        for loc in locs:
            page = (ROOT / "app" / ("index.html" if loc == "/" else loc[1:] + ".html")).read_text(encoding="utf-8")
            with self.subTest(loc):
                self.assertNotRegex(page, r'name="robots" content="[^"]*noindex')
                self.assertIn(f'<link rel="canonical" href="https://haq.abhisek-goswami.com{loc}">', page)
        self.assertRegex((ROOT / "app/sos/live.html").read_text(encoding="utf-8"), r'name="robots" content="noindex, nofollow"')


class PageFaqData(unittest.TestCase):
    """Report, Schemes, Compliance and Community carry FAQ data that matches what they show."""

    def test_each_page(self):
        for name in ["report.html", "benefits.html", "compliance.html", "community.html"]:
            page = (ROOT / "app" / name).read_text(encoding="utf-8")
            with self.subTest(name):
                m = re.search(r'<script type="application/ld\+json" id="faq-ld">(.*?)</script>', page, re.S)
                self.assertIsNotNone(m, "no FAQ data: run python3 scripts/faq_ld.py")
                visible = {_plain(q): _plain(a) for q, a in re.findall(r'<details class="faq-q"[^>]*>\s*<summary[^>]*>(.*?)</summary>\s*<p[^>]*>(.*?)</p>', page, re.S)}
                data = json.loads(m.group(1))["mainEntity"]
                self.assertEqual({d["name"]: d["acceptedAnswer"]["text"] for d in data}, visible)
                for d in data:  # a question is one short line with a real answer, never a chunk of the page
                    self.assertLess(len(d["name"]), 200, d["name"][:80])
                    self.assertTrue(d["acceptedAnswer"]["text"].strip(), d["name"])


if __name__ == "__main__":
    unittest.main()
