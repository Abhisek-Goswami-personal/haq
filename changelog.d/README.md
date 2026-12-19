# Changelog notes

Do not edit `CHANGELOG.md` in a pull request. Two pull requests that both edit the top of that file always conflict.

Instead, add one small file here per change, named after the branch, for example `scam-read-screenshot.md`. It holds the changelog line(s) exactly as they should read, one bullet per line:

    - Scam: **Read a screenshot or PDF.** ...

Different file names never conflict. At release time run `node scripts/changelog.mjs`: it moves every note into the "Unreleased" part of `CHANGELOG.md` (oldest file first) and deletes the note files.
