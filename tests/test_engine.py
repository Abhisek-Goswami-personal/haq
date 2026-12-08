"""Tests for the Python engine, using the shared cases in tests/cases.json.

Run: python -m unittest discover -s tests
"""

import json
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from haq.engine import check_text, load_pack  # noqa: E402

CASES = json.loads((ROOT / "tests/cases.json").read_text(encoding="utf-8"))


class SharedCases(unittest.TestCase):
    def test_cases(self):
        for case in CASES:
            with self.subTest(case["name"]):
                text = (ROOT / case["file"]).read_text(encoding="utf-8") if "file" in case else case["text"]
                rep = check_text(text, load_pack(ROOT / case["pack"]))
                by_id = {r["id"]: r for r in rep["rules"]}
                for rule_id, status in case["expect"].items():
                    self.assertEqual(by_id[rule_id]["status"], status, rule_id)
                if "summary" in case:
                    self.assertEqual(rep["summary"], case["summary"])
                for rule_id, ev in case.get("evidence", {}).items():
                    self.assertEqual(by_id[rule_id]["checks"][0]["evidence"], ev)


class Packs(unittest.TestCase):
    def test_all_packs_valid(self):
        from haq.validate import validate_all
        self.assertEqual(validate_all(ROOT), [])

    def test_verified_needs_lawyer(self):
        from haq.validate import validate_pack
        pack = load_pack(ROOT / "packs/compliance/gdpr.json")
        pack["status"] = "verified"
        self.assertTrue(any("verified" in e for e in validate_pack(pack, "gdpr")))
        pack["review"]["reviewer_type"] = "lawyer"
        self.assertEqual(validate_pack(pack, "gdpr"), [])

    def test_facts_need_official_source_and_dates(self):
        from haq.validate import validate_pack
        pack = load_pack(ROOT / "packs/awareness/india.json")
        fact = pack["facts"][0]
        del fact["checked_on"]
        self.assertTrue(any("missing 'checked_on'" in e for e in validate_pack(pack, "india")))
        fact["checked_on"] = "2026-12-05"
        fact["recheck_by"] = "2028-01-01"
        self.assertTrue(any("six months" in e for e in validate_pack(pack, "india")))
        fact["recheck_by"] = "2026-12-01"
        self.assertTrue(any("before checked_on" in e for e in validate_pack(pack, "india")))
        fact["recheck_by"] = "2027-06-01"
        fact["source"] = "https://www.example-lawfirm.com/note"
        errs = validate_pack(pack, "india")
        self.assertTrue(any("official site" in e for e in errs))
        self.assertTrue(any("watch list" in e for e in errs))
        fact["source"] = "https://www.indiacode.nic.in/handle/123456789/20099"
        fact["until"] = "2027-01-31"
        self.assertTrue(any("on or before until" in e for e in validate_pack(pack, "india")))

    def test_facts_due_lists_only_live_facts_past_recheck(self):
        from haq.validate import facts_due
        self.assertEqual(facts_due("2026-12-08", ROOT), [])  # every fact was checked on or before this day
        due = facts_due("2099-01-01", ROOT)
        facts = [f for p in ("india", "global") for f in load_pack(ROOT / f"packs/awareness/{p}.json")["facts"]]
        ended = [f["id"] for f in facts if f.get("until")]
        self.assertTrue(due)
        for fid in ended:  # facts with an end date have switched themselves off by then
            self.assertFalse(any(f" {fid}:" in d for d in due), fid)


class Cli(unittest.TestCase):
    def test_exit_code(self):
        run = subprocess.run([sys.executable, "-m", "haq", "check", "examples/sample-privacy-notice.md"],
                             cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(run.returncode, 1, "a Missing rule should give exit code 1")
        self.assertIn("GDPR-10", run.stdout)


if __name__ == "__main__":
    unittest.main()
