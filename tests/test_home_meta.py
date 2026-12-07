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
        for item in self.graph["FAQPage"]["mainEntity"]:
            with self.subTest(item["name"]):
                self.assertIn(item["name"], visible, "question is not on the page")
                self.assertEqual(item["acceptedAnswer"]["text"], visible[item["name"]])


if __name__ == "__main__":
    unittest.main()
