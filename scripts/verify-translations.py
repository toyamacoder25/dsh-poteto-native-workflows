#!/usr/bin/env python3
"""Check that every bundled translation still mirrors its upstream SKILL.md.

This is a structural audit, not a replacement for human review. It catches dropped
sections, changed commands, broken links, and accidental edits to frontmatter.
"""

from __future__ import annotations

import collections
import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
UPSTREAM = ROOT / "upstream" / "skills"
TRANSLATIONS = ROOT / "translations" / "zh-CN"

FRONTMATTER = re.compile(r"^---\r?\n(.*?)\r?\n---\r?\n", re.S)
FENCE = re.compile(r"^```[^\n]*\n.*?^```\s*$", re.M | re.S)
HEADING = re.compile(r"^(#{1,6})\s+")
LINK = re.compile(r"(?<!!)\[[^\]]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")


def parse(path: Path) -> tuple[dict, str]:
    raw = path.read_text(encoding="utf-8")
    match = FRONTMATTER.match(raw)
    if not match:
        raise ValueError("missing YAML frontmatter")
    return yaml.safe_load(match.group(1)) or {}, raw[match.end():]


def structure(body: str) -> dict:
    without_fences = FENCE.sub("", body)
    return {
        "headings": [len(m.group(1)) for m in map(HEADING.match, body.splitlines()) if m],
        "fences": FENCE.findall(body),
        "inline": collections.Counter(re.findall(r"`([^`\n]+)`", without_fences)),
        "links": LINK.findall(without_fences),
        "bullets": len(re.findall(r"^\s*(?:[-*+]|\d+[.)])\s+", body, re.M)),
        "table_lines": sum(1 for line in body.splitlines() if line.strip().startswith("|")),
    }


def main() -> int:
    errors: list[str] = []
    sources = sorted(UPSTREAM.glob("*/SKILL.md"))
    if len(sources) != 60:
        errors.append(f"expected 60 upstream skills, found {len(sources)}")
    expected_files = {source.parent.name + ".md" for source in sources}
    actual_files = {path.name for path in TRANSLATIONS.glob("*.md")}
    for extra in sorted(actual_files - expected_files):
        errors.append(f"{extra}: not present upstream")

    for source in sources:
        name = source.parent.name
        target = TRANSLATIONS / f"{name}.md"
        if not target.exists():
            errors.append(f"{name}: translation missing")
            continue
        try:
            src_meta, src_body = parse(source)
            tr_meta, tr_body = parse(target)
        except Exception as exc:  # noqa: BLE001 - report file and parser message
            errors.append(f"{name}: {exc}")
            continue

        if list(src_meta) != list(tr_meta):
            errors.append(f"{name}: frontmatter keys/order changed")
        for key, value in src_meta.items():
            if key == "description":
                if not isinstance(tr_meta.get(key), str) or "description" not in tr_meta:
                    errors.append(f"{name}: description must be a string")
                elif not re.search(r"[\u4e00-\u9fff]", tr_meta[key]):
                    errors.append(f"{name}: description is not translated")
            elif tr_meta.get(key) != value:
                errors.append(f"{name}: frontmatter field {key} changed")

        src = structure(src_body)
        tr = structure(tr_body)
        if src["headings"] != tr["headings"]:
            errors.append(f"{name}: heading outline changed")
        if src["fences"] != tr["fences"]:
            errors.append(f"{name}: fenced code changed")
        # Extra inline code in the translation is fine when it marks a literal path.
        missing_inline = src["inline"] - tr["inline"]
        if missing_inline:
            errors.append(f"{name}: inline code missing: {list(missing_inline)[:6]}")
        if src["links"] != tr["links"]:
            errors.append(f"{name}: link targets changed")
        if src["bullets"] != tr["bullets"]:
            errors.append(f"{name}: bullet count {src['bullets']} → {tr['bullets']}")
        if src["table_lines"] != tr["table_lines"]:
            errors.append(f"{name}: table line count changed")

    if errors:
        print(f"Translation audit failed ({len(errors)} problems):", file=sys.stderr)
        for error in errors:
            print(f"  - {error}", file=sys.stderr)
        return 1
    print(f"Translation audit passed: {len(sources)} skills match upstream structure and commands.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
