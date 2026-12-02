#!/usr/bin/env bash
# LINT AN ISSUE, PR OR COMMENT BODY BEFORE `gh` SENDS IT (#344).
#
#   scripts/issue-lint.sh <body.md> [...]            no hard wrap
#   scripts/issue-lint.sh --ticket <body.md> [...]   and the shape of a ticket of the queue
#
# The gate reads skills/ only; a body written for the tracker never passes through it, and
# the rule that a paragraph is one physical line holds there too (CLAUDE.md). This runs the
# same detector as the gate family, `scripts/hard-wrap.py`, so the two never disagree.
#
# --ticket adds the shape every ticket of a spec's queue has (#273 to #290, and the review's
# #312 to #343): the sections Parent, What to build, Acceptance criteria and Blocked by, in that
# order, and at least two checkable boxes under Acceptance criteria.
#
# Exit 0 when every body passes, 1 when one does not, 2 on usage.
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TICKET=0
if [ "${1:-}" = "--ticket" ]; then TICKET=1; shift; fi
if [ $# -eq 0 ] || [ "${1:-}" = "-h" ] || [ "${1:-}" = "--help" ]; then
  sed -n '2,15p' "$0" | sed 's/^# \{0,1\}//'
  [ $# -eq 0 ] && exit 2 || exit 0
fi

failed=0
for body in "$@"; do
  if [ ! -f "$body" ]; then echo "$body: no such file"; failed=1; continue; fi
  python3 "$HERE/hard-wrap.py" "$body" || failed=1
  if [ "$TICKET" -eq 1 ]; then
    last=0
    for section in '## Parent' '## What to build' '## Acceptance criteria' '## Blocked by'; do
      line="$(grep -n -x -F "$section" "$body" | head -1 | cut -d: -f1)"
      if [ -z "$line" ]; then echo "$body: missing the section \"$section\""; failed=1; continue; fi
      if [ "$line" -lt "$last" ]; then echo "$body:$line: \"$section\" is out of order"; failed=1; fi
      last=$line
    done
    boxes="$(awk '/^## Acceptance criteria$/{on=1;next} /^## /{on=0} on && /^[[:space:]]*- \[ \]/{n++} END{print n+0}' "$body")"
    if [ "$boxes" -lt 2 ]; then echo "$body: Acceptance criteria has $boxes checkable box(es); a ticket needs at least two"; failed=1; fi
  fi
done
exit "$failed"
