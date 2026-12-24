#!/usr/bin/env bash
# THE WEIGHT FAMILY -- three limits: the size of the package, the length of
# SKILL.md, and fences that close.
#
# THE PACKAGE is what Anthropic's `package_skill.py` would zip: the directory but
# for `__pycache__`, `node_modules`, `*.pyc`, `.DS_Store` and an `evals/` at the
# root. It never reads .gitignore, so neither does this measure. The size is a
# limit of the Skills API, which rejects the upload; the packager itself says
# nothing.
#
# SKILL.md is loaded whole every time the skill fires. The limit of lines is of
# this repository, under the 500 usually advised, and exists so that a skill
# cannot double without somebody deciding it.
#
# A FENCE left open swallows the rest of the file for whoever reads it.
set -uo pipefail
source "${BASH_SOURCE[0]%/*}/../family.sh"

MAX_MB=30 MAX_LINES=400

rules() {
  cat <<RULES
the skill directory has at most $MAX_MB MB uncompressed, counted over the files the official packager takes
SKILL.md has at most $MAX_LINES lines
every code fence in a markdown of the skill closes
RULES
}

family_open "$@"

bytes="$(find "$SKILL" \
  \( -type d \( -name __pycache__ -o -name node_modules -o -path "$SKILL/evals" \) -prune \) -o \
  \( -type f ! -name '*.pyc' ! -name .DS_Store -printf '%s\n' \) | awk '{ sum += $1 } END { printf "%d", sum }')"
[ "$bytes" -le $((MAX_MB * 1024 * 1024)) ] \
  || red "the package has $(numfmt --to=iec --format=%.1f "$bytes")B, and the limit is $MAX_MB MB" "remove or shrink the largest files: du -ah $NAME | sort -h | tail"

if [ -f "$SKILL/SKILL.md" ]; then
  lines="$(awk 'END { print NR }' "$SKILL/SKILL.md")"
  [ "$lines" -le "$MAX_LINES" ] || red "SKILL.md has $lines lines, and the limit is $MAX_LINES" "move detail to a file under references/ and cite it in Resources"
fi

while IFS= read -r file; do
  [ -f "$SKILL/$file" ] || continue
  while IFS=: read -r _ at problem; do
    red "$file has a broken code fence at line $at: $problem" "close it with a line holding only its own mark"
  done < <(markdown "$SKILL/$file" | grep '^X:')
done < <(skill_files | grep '\.md$')

family_verdict
