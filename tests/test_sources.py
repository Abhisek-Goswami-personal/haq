"""Every law shows where it comes from, and every scheme says where to complain."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class SourcesTest(unittest.TestCase):
    def test_every_law_has_an_official_source(self):
        pack = json.loads((ROOT / "packs/report/india.json").read_text(encoding="utf-8"))
        for law in pack["laws"]:
            self.assertTrue(law.get("source", "").startswith("https://"), law["ref"])

    def test_every_scheme_has_documents_how_and_grievance(self):
        pack = json.loads((ROOT / "packs/benefits/india.json").read_text(encoding="utf-8"))
        for s in pack["schemes"]:
            self.assertTrue(s["documents"], s["id"])
            self.assertTrue(s["how"], s["id"])
            g = s.get("grievance")
            self.assertIsNotNone(g, s["id"])
            self.assertTrue(g["first"], s["id"])
            self.assertTrue(g["source"].startswith("https://"), s["id"])
        self.assertTrue(pack["escalation"]["url"].startswith("https://"))


if __name__ == "__main__":
    unittest.main()
