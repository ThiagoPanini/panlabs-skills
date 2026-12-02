#!/usr/bin/env bash
# EVERY MARKDOWN PARAGRAPH IN A SKILL IS ONE PHYSICAL LINE (#344).
#
#   scripts/checks/hard-wrap.sh --describe
#   scripts/checks/hard-wrap.sh <skill-dir>
#
# The rule lived only as prose in CLAUDE.md, and prose is a rule that holds until the
# session that never read it writes a wrapped paragraph. It is mechanical -- a line either
# continues the one above it or it does not -- so it belongs here, where it fails a merge and
# names the line. The detection itself lives in `scripts/hard-wrap.py`, which
# `scripts/issue-lint.sh` also runs over issue and PR bodies: one detector, two readers.
#
# What is not measured: text written by someone else, grafted as its owner wrote it -- any
# file under a `vendor/` directory and any `LICENSE*` file. The engine of panlabs-aws-diagrams
# vendors one, and reflowing a licence is not ours to do.
#
# This family needs python3, the first in the gate to: the hosted runner has it, and the
# detector reads fences and front matter more plainly than awk would.
#
# See `hard-wrap.proof.sh` for the proof that it can go red.
set -uo pipefail

if [ "${1:-}" = "--describe" ]; then
  echo "every Markdown paragraph, list item and quote in a skill is one physical line -- no hard wrap (vendor/ and LICENSE files exempt)"
  exit 0
fi

SKILL="${1:-}"
if [ -z "$SKILL" ]; then
  echo "usage: $(basename "$0") [--describe] <skill-dir>" >&2
  exit 2
fi
if [ ! -d "$SKILL" ]; then
  echo "not a directory: $SKILL" >&2
  exit 2
fi

DETECTOR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/hard-wrap.py"
if ! command -v python3 >/dev/null 2>&1; then
  echo "python3 is missing: this family runs $DETECTOR"
  exit 1
fi

mapfile -d '' FILES < <(find "$SKILL" -type f -name '*.md' -not -path '*/vendor/*' -not -name 'LICENSE*' -print0 | sort -z)
[ "${#FILES[@]}" -eq 0 ] && exit 0

out="$(cd "$SKILL" && python3 "$DETECTOR" "${FILES[@]#"$SKILL"/}" 2>&1)"
code=$?
[ -n "$out" ] && printf '%s\n' "$out"
exit "$code"
