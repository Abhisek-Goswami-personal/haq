"""The privacy notice keeps what a careful reader relies on (team check 21 Dec, F1)."""
import unittest
from pathlib import Path

PAGE = (Path(__file__).resolve().parent.parent / "app" / "privacy.html").read_text(encoding="utf-8")


class PrivacyNotice(unittest.TestCase):
    def test_live_session_line(self):
        self.assertIn("The server can see that a live session exists", PAGE)

    def test_all_languages(self):
        self.assertIn("available in all 12 languages Haq offers", PAGE)

    def test_offline_copy_and_sos_sensors(self):
        self.assertIn("your browser also keeps a copy of Haq's own pages and code", PAGE)
        self.assertIn("If you tapped Someone is following me or Someone is hurting me", PAGE)

    def test_live_link_says_everything_it_shares(self):  # what seal() in app/sos/sos.js locks
        self.assertIn("One exception: if you share your live location", PAGE)
        for part in ("what you tapped", "what the phone guessed", "how many people the camera counted", "still, walking or in a vehicle", "your battery level"):
            self.assertIn(part, PAGE)

    def test_contents_and_anchors(self):
        self.assertIn('<nav class="ptoc" aria-label="On this page">', PAGE)
        for n in range(1, 13):
            self.assertIn(f'id="p{n}"', PAGE)


if __name__ == "__main__":
    unittest.main()
