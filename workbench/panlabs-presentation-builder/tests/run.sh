#!/usr/bin/env bash
# The suite of `panlabs-presentation-builder` (#274): the invocation check its maintainer runs.
#
#   workbench/panlabs-presentation-builder/tests/run.sh
#
# THE SUITE LIVES OUTSIDE THE SKILL AND POINTS INTO IT. Whoever installs the skill gets
# skills/panlabs-presentation-builder/ and nothing beside it; this suite, its decks and the
# photographs it takes are read and run by whoever MAINTAINS the skill. A reference from
# here travels into the skill, never the other way.
#
# NO MACHINE RUNS THIS. The pipeline runs `scripts/check-skills.sh` and its proof, and
# nothing else. This suite is session discipline: whoever lands a change under the skill
# runs it first, against the result of the rebase, ALONE ON THE MACHINE -- two headless
# browsers rendering at once hang each other.
#
# Every ruler is `check-<x>.cjs` and is born with `check-<x>.proof.cjs` beside it, which
# plants the ruler's defect in a scratch copy and asserts, through `proof_driver.cjs`:
# planted, red, the red names its fix, green on the real corpus. Nothing is measured on the
# generated markup: the rulers judge what the browser painted.
#
# THE ORDER OF THE LAYERS IS THE ORDER IN WHICH ONE FAILURE INVALIDATES THE ONES THAT
# FOLLOW. A red layer stops the suite: what a later layer would measure stands on it.
#
#   1  THE SINGLE FILE   check-deck proves it measures (a smoke source with one slide
#                        fewer must go red and say to put the slide back), then every
#                        tracked deck under decks/ is assembled beside its source,
#                        photographed at 1280 x 720 and judged against the expected.json
#                        beside it. If the file is not built, not self-contained or not
#                        painted, there is nothing for any later layer to measure.
#
# THIS FILE IS A REGISTRY, AND REGISTRIES HERE ARE APPEND-ONLY (docs/agents/workflow.md
# § Registro é append-only). A new step goes at the END of the layer it belongs to; a new
# layer goes after the last one. Never in the middle, never reordering.
set -uo pipefail
export PYTHONDONTWRITEBYTECODE=1

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKBENCH="$(cd "$HERE/.." && pwd)"
SKILL="$(cd "$HERE/../../../skills/panlabs-presentation-builder" && pwd)" || {
  echo "the skill tree is not where this suite expects it: run from a checkout that has skills/panlabs-presentation-builder/"
  exit 1
}
OUTPUT_DIR="$(mktemp -d "${TMPDIR:-/tmp}/panlabs-presentation-builder.XXXXXX")"
if [ -z "$OUTPUT_DIR" ] || [ ! -d "$OUTPUT_DIR" ]; then
  echo "could not make a scratch directory for the photographs: free space under \${TMPDIR:-/tmp} and run again"
  exit 1
fi
export OUTPUT_DIR
trap 'rm -rf "$OUTPUT_DIR"' EXIT

failed=0
declare -a REDS=()
step() {
  local title="$1"; shift
  printf '\n── %s\n' "$title"
  if "$@"; then :; else failed=1; REDS+=("$title"); echo "   ✗ RED"; fi
}
end_layer() {
  if [ "$failed" -ne 0 ]; then
    printf '\n════ layer %s is RED -- the layers after it measure nothing until it is green\n' "$1"
    printf '   ✗ %s\n' "${REDS[@]}"
    exit 1
  fi
}

echo "skill: $SKILL"

echo
echo "════ layer 1 · the single file ════"
step "check-deck proves it measures" node "$HERE/check-deck.proof.cjs"
step "decks/smoke" node "$HERE/check-deck.cjs" "$WORKBENCH/decks/smoke/source.html"
step "decks/warnings" node "$HERE/check-deck.cjs" "$WORKBENCH/decks/warnings/source.html"
end_layer 1

printf '\n════ green -- every layer measured, nothing red\n'
