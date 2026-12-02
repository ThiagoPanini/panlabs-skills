#!/usr/bin/env python3
"""THE HARD-WRAP DETECTOR (#344): a Markdown paragraph, list item or quote is one physical line.

    scripts/hard-wrap.py <file.md> [...]

Prints one line per hard wrap, `<file>:<line>: hard wrap -- this line continues "<previous>"`,
and exits 1 if there was any, 0 if none, 2 on usage. Two readers share it, so the rule has one
source: the gate family `scripts/checks/hard-wrap.sh`, over every skill's Markdown, and
`scripts/issue-lint.sh`, over an issue, PR or comment body before `gh` sends it.

WHY THE RULE EXISTS (CLAUDE.md): a wrap written into the file only shows up when it hurts --
editing the sentence, and reading the diff. The house writes every paragraph as one line.

WHAT A HARD WRAP IS, here: a non-empty line that carries on the text of the non-empty line
above it instead of opening a block of its own. A line opens a block when it is a list item,
a heading, a table row, a quote, a fence, an HTML tag, a horizontal rule or a link definition.
What is never read: YAML front matter, fenced code (``` or ~~~), table rows, HTML lines, and
a line after a deliberate break (two trailing spaces or a trailing backslash).
"""
import re
import sys

OPENS_BLOCK = re.compile(
    r"^\s*(?:[-*+]\s|\d+[.)]\s|#{1,6}(?:\s|$)|\||>|```|~~~|<|-{3,}\s*$|\*{3,}\s*$|_{3,}\s*$|\[\^?[^\]]+\]:\s)"
)
FENCE = re.compile(r"^\s*(```|~~~)")


def hard_wraps(text):
    """Yield (line_number, previous_line) for every line that continues the one above it."""
    lines = text.split("\n")
    start = 0
    if lines and lines[0].strip() == "---":
        for index in range(1, len(lines)):
            if lines[index].strip() == "---":
                start = index + 1
                break
    fence = None
    previous = ""
    for index in range(start, len(lines)):
        line = lines[index]
        opened = FENCE.match(line)
        if opened:
            marker = opened.group(1)
            fence = None if fence == marker else (fence or marker)
            previous = ""
            continue
        if fence:
            continue
        if line.strip() and previous.strip():
            above = previous.lstrip()
            deliberate_break = previous.endswith("  ") or previous.endswith("\\")
            if not above.startswith(("|", "<")) and not deliberate_break and not OPENS_BLOCK.match(line):
                yield index + 1, previous.strip()
        previous = line


def main(argv):
    if not argv or argv[0] in ("-h", "--help"):
        print(__doc__.strip())
        return 0 if argv else 2
    found = False
    for path in argv:
        try:
            with open(path, encoding="utf-8") as handle:
                text = handle.read()
        except OSError as error:
            print(f"{path}: cannot read: {error.strerror}", file=sys.stderr)
            return 2
        for number, previous in hard_wraps(text):
            found = True
            shown = previous if len(previous) <= 60 else previous[:59] + "…"
            print(f'{path}:{number}: hard wrap -- this line continues "{shown}"; join it to the line above')
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
