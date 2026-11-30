#!/usr/bin/env bash
# ONE SECTION OF AN ISSUE, not the whole body (#309).
#
#   scripts/issue-section.sh <issue> "<words of a heading>"   print that section
#   scripts/issue-section.sh <issue> --list                   print the headings
#
# A ticket that says "from the spec, read only § Testing Decisions" used to cost the
# whole spec: `gh issue view 271` returns 54 kB, and the queue of #271 fetched it 30
# times. This prints the heading whose text contains the words (case-insensitive) and
# everything under it, down to the next heading of the same or a higher level; every
# matching heading prints. Headings inside ``` fences are text, not headings.
#
# Exit: 0 printed, 1 no heading matched (the headings go to stderr, pick one),
# 2 the issue could not be read.
set -u

if [ $# -ne 2 ]; then
  echo "usage: scripts/issue-section.sh <issue> \"<words of a heading>\" | --list" >&2
  exit 2
fi
issue="$1"
want="$2"

body="$(gh issue view "$issue" --json body --jq .body)" || {
  echo "could not read issue $issue: check the number, and that gh is logged in (gh auth status)" >&2
  exit 2
}

headings() {
  printf '%s\n' "$body" | awk '/^```/ { fence = !fence; next } !fence && /^#+[ \t]/ { print }'
}

if [ "$want" = "--list" ]; then
  headings
  exit 0
fi

printf '%s\n' "$body" | awk -v want="$want" '
  BEGIN { want = tolower(want) }
  /^```/ { fence = !fence }
  {
    if (!fence && match($0, /^#+[ \t]/)) {
      level = RLENGTH - 1
      title = substr($0, RLENGTH + 1)
      if (inside && level <= depth) inside = 0
      if (!inside && index(tolower(title), want)) { inside = 1; depth = level; found = 1 }
    }
    if (inside) print
  }
  END { exit found ? 0 : 3 }'
code=$?
if [ "$code" -eq 3 ]; then
  echo "no heading of issue $issue contains \"$want\": pass words from one of these" >&2
  headings >&2
  exit 1
fi
exit "$code"
