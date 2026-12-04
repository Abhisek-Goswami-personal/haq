"""Command line: python -m haq check PATH [--packs gdpr,dpdp] [--format text|md|json]

PATH can be a file (.txt, .md, .html) or a folder; folders are read recursively.
Exit code 1 means at least one rule is Missing, so you can fail a CI build on it.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from . import __version__
from .engine import MISSING, check_text, clean_text, load_pack
from .report import to_markdown, to_text

ROOT = Path(__file__).resolve().parent.parent
PACKS = {"gdpr": ROOT / "packs/compliance/gdpr.json", "dpdp": ROOT / "packs/compliance/dpdp.json"}
EXTS = {".txt", ".md", ".markdown", ".html", ".htm"}


def read_input(path: Path) -> str:
    files = [path] if path.is_file() else sorted(p for p in path.rglob("*") if p.suffix.lower() in EXTS)
    if not files:
        sys.exit(f"haq: no .txt, .md or .html files found in {path}")
    parts = []
    for f in files:
        raw = f.read_text(encoding="utf-8", errors="replace")
        parts.append(clean_text(raw, is_html=f.suffix.lower() in {".html", ".htm"}))
    return "\n\n".join(parts)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="haq", description="Haq compliance checker. Legal information as per law, not legal advice.")
    ap.add_argument("--version", action="version", version=f"haq {__version__}")
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("check", help="check a privacy notice file or folder")
    c.add_argument("path", type=Path)
    c.add_argument("--packs", default="gdpr,dpdp", help="comma-separated: gdpr, dpdp, or a path to a pack .json")
    c.add_argument("--format", choices=["text", "md", "json"], default="text")
    args = ap.parse_args(argv)

    if not args.path.exists():
        sys.exit(f"haq: {args.path} does not exist")
    text = read_input(args.path)
    packs = []
    for name in (n.strip() for n in args.packs.split(",") if n.strip()):
        path = PACKS.get(name.lower(), Path(name))
        if not path.exists():
            sys.exit(f"haq: unknown pack '{name}'. Use gdpr, dpdp or a path to a .json pack.")
        packs.append(load_pack(path))

    reports = [check_text(text, p) for p in packs]
    if args.format == "json":
        print(json.dumps(reports, indent=2, ensure_ascii=False))
    elif args.format == "md":
        print(to_markdown(reports, args.path.name), end="")
    else:
        print(to_text(reports, args.path.name), end="")
    return 1 if any(r["status"] == MISSING for rep in reports for r in rep["rules"]) else 0


if __name__ == "__main__":
    sys.exit(main())
