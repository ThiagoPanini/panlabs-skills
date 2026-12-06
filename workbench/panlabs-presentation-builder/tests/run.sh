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
# runs it first, against the result of the rebase.
#
# ONE SUITE RENDERS AT A TIME ON THIS MACHINE, AND THE SUITE WAITS ITS TURN BY ITSELF
# (#275). Two headless browsers rendering at once hang each other, and parallel sessions
# run this suite at the same time. So the run re-enters itself under `flock -o` on one
# machine-wide file, /tmp/panlabs-presentation-builder.render.lock, held from the first
# line to the last: a second suite started meanwhile says it is waiting and starts when
# the first one exits, however it exits -- the lock dies with the process, and `-o` keeps
# a stray browser from inheriting it. Run the suite through this script, never its steps
# by hand beside a running suite.
#
# Every ruler is `check-<x>.cjs` and is born with `check-<x>.proof.cjs` beside it, which
# plants the ruler's defect in a scratch copy and asserts, through `proof_driver.cjs`:
# planted, red, the red names its fix, green on the real corpus. Nothing is measured on the
# generated markup: the rulers judge what the browser painted.
#
# THE RENDER CHECK'S RULERS (#275) live in the skill, one file each under its rulers/
# folder, and each one's proof lives here, tests/rulers/<name>.proof.cjs, written with
# proof_driver's proveRuler: planted, accused in the right output, named, clean on the
# smoke deck. Layer 2 lists both folders, so a new ruler is two new files and no edit
# here; a ruler without its proof, or a proof without its ruler, is red.
#
# THE LAYERS RUN IN THE ORDER THEY WERE REGISTERED, AND A RED LAYER STOPS THE SUITE. The
# registry is append-only, so that order is not the order of dependence (the review of
# #271 found the header claiming it was). What each layer stands on, in short -- each
# paragraph below says it again: layers 2, 5 and 6 measure the decks layer 1 assembles,
# the kit-examples deck among them, composed there; layer 2's render check photographs
# through ?still and deck.show(), which layer 4 measures, and a red layer 2 stops the
# suite before layer 4 runs -- when that red may be the stage's, tell by running
# `node tests/check-stage.cjs decks/smoke/source.html --only still` by hand; layer 9 runs
# check.cjs, so it stands on layers 1 and 2; layers 3, 7 and 8 stand on nothing.
#
#   1  THE SINGLE FILE   check-deck proves it measures (a smoke source with one slide
#                        fewer must go red and say to put the slide back), then every
#                        tracked deck under decks/ is assembled beside its source,
#                        photographed at 1280 x 720 and judged against the expected.json
#                        beside it. If the file is not built, not self-contained or not
#                        painted, there is nothing for any later layer to measure. Last in
#                        the layer, check-source (#319, #321) proves it measures (twenty-nine
#                        copies of the assembler, each with one reading of a hand-written source
#                        put back -- a comment read as markup, a tag that ends at a > inside an
#                        attribute, an attribute read only in double quotes, a class read by its
#                        exact text -- must go red naming the repair), then plants each of those sources and judges
#                        what the stage paints and what the assembler warns. It stands on
#                        nothing above it.
#
#   2  THE RENDER CHECK  check-render proves it measures (a deck that fails goes red; a
#                        new ruler is found by scan and its hint leaves the exit code
#                        alone; a machine with no browser is its own condition), then
#                        every ruler of the skill runs its proof, then every tracked deck
#                        is checked: no failure, one entry per slide, contact sheets beside
#                        the photos, the deck untouched. Whatever judges composition later
#                        speaks through this verdict. Last in the layer, check-compose
#                        proves it measures (a copy of the skill with one piece of the
#                        composition report cut out -- the wrapped blocks, the rows, the
#                        vertical bands, check.json's lines, the printed report -- must go
#                        red naming the repair), then judges the report on a planted slide
#                        whose breaks and row are known (#331).
#
#   3  THE MATERIAL      check-extract proves it measures (six copies of the reader, each
#      READER            with one defect planted, must go red naming the repair), then
#                        every file under material/ is read by the skill's extract.py and
#                        held to the expected.json beside it, and every damaged copy and the
#                        pdf on a machine without pypdf must exit non-zero naming why. It
#                        opens no browser and stands on nothing above it -- it is last only
#                        because the registry is append-only --, so check-extract.cjs may
#                        also be run by itself, beside a suite that renders.
#
#   4  THE STAGE         check-stage proves it measures (a copy of the skill with one
#                        behaviour switched off -- a key, the click, the notes, the
#                        overview, the key list, full screen, ?still, the scale, print --
#                        goes red on the step that drives it, naming the repair), then the
#                        smoke deck's single file is driven by script: scale in 16:9 and
#                        16:10 with no reflow, every key, the click, notes, overview, key
#                        list, full screen, the still mode the render check photographs
#                        through, and print one slide per page; then the key list once
#                        more, with the smoke deck declared in English (--lang en): it is
#                        deck text, in the deck's language. Appended after the last layer,
#                        as the registry asks, though the render check of layer 2 leans on
#                        two things this layer measures, ?still and deck.show(): see the
#                        order of the layers above.
#
#   5  THE CHART CORPUS  check-charts proves it measures (corpus copies with one label
#                        painted past its box, one set at 11 px and one value misspelt must
#                        each go red and say how the drawer fixes it), then every spec of
#                        charts/source.html is drawn by the assembler and measured in the
#                        browser -- no text out of its box, none touching another, none under
#                        12 px, every mark with label, value and a context sum, colours
#                        by token -- and so is the smoke deck's chart on the dark, the orange
#                        and the white ground. The English corpus, charts/source-en.html, is
#                        the same measure on a deck whose lang is en (#324): the number's marks,
#                        the tooltip's context line and the accessible label come out in English,
#                        each spelling pinned by data-expect-text, -tip and -aria. It stands on
#                        layer 2: the browser client and the assembled single file are what it
#                        measures through. Last in the layer, check-chart-input (#334) proves it
#                        measures (thirteen copies of the drawer, each with one fix put back --
#                        a loop that cannot leave, a "decimals" read as it came, a NaN taken as
#                        a number, a field ignored in silence, a null refused -- must go red and
#                        name the repair) and then judges, with no browser, what the drawer says
#                        to a declaration it cannot draw as written: a line and exit 2, never a
#                        traceback, a loop or a drawing with "nan" in it.
#
#   6  THE REFERENCE     check-reference proves it measures (a token's colour swapped on
#                        one slide of a copy must go red naming that slide, the share of
#                        its area and the box; a ceiling with no reason, or one kept for a
#                        slide that matches exactly, must go red), then the two decks the
#                        owner approved on screen are photographed and compared slide by
#                        slide with their approved captures, 24 of 255 per channel, each
#                        slide held to the ceiling ceilings.json registers with its reason.
#                        It photographs through the Chromium headless shell of Playwright's
#                        cache, the browser the captures were taken with: on a machine
#                        without it the step exits 3, NOT COMPARED, naming the command that
#                        installs it, and the layer is red -- it never passes in silence.
#                        The kit-examples deck has no tracked source: at the end of layer 1,
#                        compose-kit-examples joins the skill's kit/examples/ into a scratch
#                        deck, and every later step measures that. It stands on layers 1
#                        and 2: a deck that is not built clean has nothing to compare.
#
#   7  THE COUNT         check-count proves it measures (a limit that misses the long title,
#                        the note counted as words, a quoted formula taken for a use, a hint
#                        that moves the exit code, a count that gives up with no browser
#                        must each go red naming the repair), then count.py reads a source
#                        planted by hand -- a title, a subtitle and a slide over their limits
#                        (the words one is the render ruler's), the ready contrast in each of
#                        the four places -- and points at
#                        each, with its slide and excerpt, also with the browser hidden from
#                        the process; and the kit-examples deck and the proof deck count clean. It
#                        opens no browser and stands on nothing above it -- it is last only
#                        because the registry is append-only --, so check-count.cjs may also
#                        be run by itself.
#
#   8  THE CATALOG       check-catalog proves it measures (a class of kit.css the catalog
#                        never names, one reached only inside @media, a modifier chained
#                        onto a documented class, an attribute of stage.css, a class named
#                        only in prose must each go red naming the repair), then every class
#                        and every attribute the kit's stylesheets select must be named in
#                        the code of kit/KIT.md (#288): the catalog is what the composing
#                        session reads before it writes a slide. It opens no browser and
#                        stands on nothing above it.
#
#   9  THE JOURNEY       check-journey proves it measures (a SKILL.md that lost step 4 of
#                        the journey, and one that cites the assembler under a wrong name,
#                        must each go red naming the repair), then SKILL.md carries the
#                        eight steps of the journey as numbered sections, in order, and
#                        every command it cites runs as written, from the skill folder,
#                        against a scratch copy of decks/smoke (#289): SKILL.md is all the
#                        session that builds a deck reads first. It runs check.cjs, so it
#                        stands on the render check of layers 1 and 2.
#
# THIS FILE IS A REGISTRY, AND REGISTRIES HERE ARE APPEND-ONLY (docs/agents/workflow.md
# § Registro é append-only). A new step goes at the END of the layer it belongs to; a new
# layer goes after the last one. Never in the middle, never reordering.
#
# EVERY STEP AND EVERY LAYER PRINTS ITS WALL TIME, and the last line sums them (#309).
# The suite runs under a lock no other suite on the machine can share, so its length is
# what a queue of parallel tickets waits on: cut where the times point, not by guess.
#
# ONE LAYER WHEN THAT IS ALL YOU NEED (#344): `run.sh --layer 7`, or `--layer 2,4`. A layer
# not asked for runs nothing, except what a chosen layer reads from layer 1 (the kit-examples
# deck that layers 2, 5 and 6 measure), and the last line names the layers that ran. A partial
# run is for iterating on a ticket; landing still asks for the whole suite green.
#
# THE TURN AT THE LOCK GOES BY ARRIVAL (#344), through scripts/render-queue.sh: a bare
# `flock -w` hands the lock to whichever waiter the kernel wakes, and in the review of #271
# four agents lost that scrum for 37 minutes straight. Without the script, a bare flock.
set -uo pipefail
export PYTHONDONTWRITEBYTECODE=1

ONLY_LAYERS=""
args=("$@")
for ((i = 0; i < ${#args[@]}; i++)); do
  case "${args[$i]}" in
    --layer) ONLY_LAYERS="${args[$((i + 1))]:-}"; i=$((i + 1)) ;;
    --layer=*) ONLY_LAYERS="${args[$i]#--layer=}" ;;
    -h|--help) echo "usage: run.sh [--layer N[,N...]] -- the layers, and what each one measures, are in this file's header"; exit 0 ;;
    *) echo "unknown argument '${args[$i]}': run.sh takes only --layer N[,N...]"; exit 2 ;;
  esac
done
if [ -n "$ONLY_LAYERS" ] && ! [[ "$ONLY_LAYERS" =~ ^[0-9]+(,[0-9]+)*$ ]]; then
  echo "--layer takes layer numbers, comma-separated (--layer 7, --layer 2,4): got '$ONLY_LAYERS'"
  exit 2
fi
wants_layer() { [ -z "$ONLY_LAYERS" ] || [[ ",$ONLY_LAYERS," == *",$1,"* ]]; }

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKBENCH="$(cd "$HERE/.." && pwd)"
SKILL="$(cd "$HERE/../../../skills/panlabs-presentation-builder" && pwd)" || {
  echo "the skill tree is not where this suite expects it: run from a checkout that has skills/panlabs-presentation-builder/"
  exit 1
}

RENDER_LOCK=/tmp/panlabs-presentation-builder.render.lock
RENDER_WAIT=1800
if [ -z "${PANLABS_RENDER_LOCK_HELD:-}" ]; then
  RENDER_QUEUE="$HERE/../../../scripts/render-queue.sh"
  if [ -x "$RENDER_QUEUE" ]; then
    PANLABS_RENDER_LOCK_HELD=1 "$RENDER_QUEUE" --lock "$RENDER_LOCK" --wait "$RENDER_WAIT" -- bash "$HERE/run.sh" "$@"
    exit $?
  fi
  if ! command -v flock >/dev/null 2>&1; then
    echo "flock is missing: install util-linux -- the suite waits its turn to render with it"
    exit 1
  fi
  # 75 is flock's "not mine": first try without waiting, so only a suite that really
  # waits says so; then wait for the turn.
  PANLABS_RENDER_LOCK_HELD=1 flock -o -n -E 75 "$RENDER_LOCK" bash "$HERE/run.sh" "$@"
  code=$?
  if [ "$code" -eq 75 ]; then
    echo "another suite is rendering on this machine ($RENDER_LOCK): waiting up to ${RENDER_WAIT}s for its turn"
    PANLABS_RENDER_LOCK_HELD=1 flock -o -w "$RENDER_WAIT" -E 75 "$RENDER_LOCK" bash "$HERE/run.sh" "$@"
    code=$?
    if [ "$code" -eq 75 ]; then
      echo "waited ${RENDER_WAIT}s and $RENDER_LOCK is still held: find the holder with 'pgrep -af tests/run.sh', and let it finish, or end it if it hung"
    fi
  fi
  exit "$code"
fi
echo "render lock held from $(date +%T): $RENDER_LOCK"

OUTPUT_DIR="$(mktemp -d "${TMPDIR:-/tmp}/panlabs-presentation-builder.XXXXXX")"
if [ -z "$OUTPUT_DIR" ] || [ ! -d "$OUTPUT_DIR" ]; then
  echo "could not make a scratch directory for the photographs: free space under \${TMPDIR:-/tmp} and run again"
  exit 1
fi
export OUTPUT_DIR
trap 'rm -rf "$OUTPUT_DIR"' EXIT

failed=0
declare -a REDS=()
declare -a LAYER_TIMES=()
LAYER_START=$SECONDS
LAYER_NOW=1
declare -a LAYERS_RUN=()
step() {
  local title="$1"; shift
  if ! wants_layer "$LAYER_NOW"; then
    # Not asked for: run nothing, except the kit-examples deck that layers 2, 5 and 6 read.
    if [[ "$*" == *compose-kit-examples.cjs* ]] && { wants_layer 2 || wants_layer 5 || wants_layer 6; }; then
      "$@" >/dev/null || { failed=1; REDS+=("$title"); }
    fi
    return 0
  fi
  local start=$SECONDS
  printf '\n── %s\n' "$title"
  if "$@"; then :; else failed=1; REDS+=("$title"); echo "   ✗ RED"; fi
  printf '   ⏱ %ss\n' "$((SECONDS - start))"
}
unproven() {
  echo "   ✗ the skill's rulers/$1.cjs has no proof"
  echo "     → write tests/rulers/$1.proof.cjs with proveRuler from proof_driver.cjs -- a ruler ships with its proof or it is unmeasured"
  return 1
}
sourceless() {
  echo "   ✗ decks/$1/ has no source.html"
  echo "     → write decks/$1/source.html beside its expected.json, or delete the folder -- every deck under decks/ is checked"
  return 1
}
orphaned() {
  echo "   ✗ tests/rulers/$1.proof.cjs proves a ruler the skill does not have"
  echo "     → put rulers/$1.cjs back in the skill, or delete its proof with it"
  return 1
}
end_layer() {
  LAYER_NOW=$(($1 + 1))
  if ! wants_layer "$1"; then
    printf '\n──── layer %s skipped (--layer %s)\n' "$1" "$ONLY_LAYERS"
    LAYER_START=$SECONDS
    if [ "$failed" -ne 0 ]; then
      printf '\n════ what layer %s prepares for --layer %s is RED\n' "$1" "$ONLY_LAYERS"
      printf '   ✗ %s\n' "${REDS[@]}"
      exit 1
    fi
    return 0
  fi
  LAYERS_RUN+=("$1")
  LAYER_TIMES+=("layer $1 · $((SECONDS - LAYER_START))s")
  printf '\n──── layer %s took %ss\n' "$1" "$((SECONDS - LAYER_START))"
  LAYER_START=$SECONDS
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
step "decks/kit-examples · composed from the kit's examples" node "$HERE/compose-kit-examples.cjs" "$OUTPUT_DIR/kit-examples"
# Every tracked deck under decks/, found by scan: the source beside its expected.json, or,
# for kit-examples, which tracks none, the one composed above. Layer 2 checks the same list.
declare -a DECKS=()
for dir in "$WORKBENCH"/decks/*/; do
  name="$(basename "$dir")"
  if [ -f "$dir/source.html" ]; then DECKS+=("$name=$dir/source.html")
  elif [ "$name" = kit-examples ]; then DECKS+=("$name=$OUTPUT_DIR/kit-examples/source.html")
  else step "decks/$name has a source" sourceless "$name"
  fi
done
for deck in "${DECKS[@]}"; do
  step "decks/${deck%%=*}" node "$HERE/check-deck.cjs" "${deck#*=}"
done
step "check-source proves it measures" node "$HERE/check-source.proof.cjs"
step "malformed sources · what the assembler reads from them" node "$HERE/check-source.cjs"
end_layer 1

echo
echo "════ layer 2 · the render check ════"
step "check-render proves it measures" node "$HERE/check-render.proof.cjs"
for ruler in "$SKILL"/rulers/*.cjs; do
  [ -e "$ruler" ] || continue
  name="$(basename "$ruler" .cjs)"
  if [ -f "$HERE/rulers/$name.proof.cjs" ]; then
    step "rulers/$name proves it measures" node "$HERE/rulers/$name.proof.cjs"
  else
    step "rulers/$name has its proof" unproven "$name"
  fi
done
for proof in "$HERE"/rulers/*.proof.cjs; do
  [ -e "$proof" ] || continue
  name="$(basename "$proof" .proof.cjs)"
  [ -f "$SKILL/rulers/$name.cjs" ] || step "tests/rulers/$name.proof.cjs has its ruler" orphaned "$name"
done
for deck in "${DECKS[@]}"; do
  step "decks/${deck%%=*}" node "$HERE/check-render.cjs" "${deck#*=}"
done
step "check-compose proves it measures" node "$HERE/check-compose.proof.cjs"
step "composition report · a planted slide, said in text" node "$HERE/check-compose.cjs" "$SKILL"
end_layer 2

echo
echo "════ layer 3 · the material reader ════"
step "check-extract proves it measures" node "$HERE/check-extract.proof.cjs"
step "material/" node "$HERE/check-extract.cjs" "$SKILL/extract.py"
end_layer 3

echo
echo "════ layer 4 · the stage ════"
step "check-stage proves it measures" node "$HERE/check-stage.proof.cjs"
step "decks/smoke" node "$HERE/check-stage.cjs" "$WORKBENCH/decks/smoke/source.html"
step "decks/context-economy-steps · its beats" node "$HERE/check-stage.cjs" "$WORKBENCH/decks/context-economy-steps/source.html" --only beats,still,print
step "decks/smoke · declared in English, its key list" node "$HERE/check-stage.cjs" "$WORKBENCH/decks/smoke/source.html" --only help --lang en
end_layer 4

echo
echo "════ layer 5 · the chart corpus ════"
step "check-charts proves it measures" node "$HERE/check-charts.proof.cjs"
step "charts/ · every spec of the corpus" node "$HERE/check-charts.cjs" "$WORKBENCH/charts/source.html"
step "decks/smoke · the chart on three grounds" node "$HERE/check-charts.cjs" "$WORKBENCH/decks/smoke/source.html"
step "decks/kit-examples · its declared charts" node "$HERE/check-charts.cjs" "$OUTPUT_DIR/kit-examples/source.html"
step "decks/context-economy · its declared charts" node "$HERE/check-charts.cjs" "$WORKBENCH/decks/context-economy/source.html"
step "charts/ · the English corpus" node "$HERE/check-charts.cjs" "$WORKBENCH/charts/source-en.html"
step "check-chart-input proves it measures" node "$HERE/check-chart-input.proof.cjs"
step "charts/ · what the drawer says to a declaration it cannot draw" node "$HERE/check-chart-input.cjs"
end_layer 5

echo
echo "════ layer 6 · the reference ════"
step "check-reference proves it measures" node "$HERE/check-reference.proof.cjs"
step "decks/kit-examples" node "$HERE/check-reference.cjs" "$OUTPUT_DIR/kit-examples/source.html" "$WORKBENCH/decks/kit-examples/approved"
step "decks/context-economy" node "$HERE/check-reference.cjs" "$WORKBENCH/decks/context-economy/source.html"
step "decks/context-economy-steps · whole, it is the approved deck" node "$HERE/check-reference.cjs" "$WORKBENCH/decks/context-economy-steps/source.html" "$WORKBENCH/decks/context-economy/approved"
end_layer 6

echo
echo "════ layer 7 · the count without a browser ════"
step "check-count proves it measures" node "$HERE/check-count.proof.cjs"
step "count.py · the planted source, the kit-examples deck, decks/context-economy" node "$HERE/check-count.cjs" "$SKILL/count.py"
end_layer 7

echo
echo "════ layer 8 · the catalog ════"
step "check-catalog proves it measures" node "$HERE/check-catalog.proof.cjs"
step "kit/KIT.md · every class and attribute of the kit's CSS" node "$HERE/check-catalog.cjs" "$SKILL/kit/KIT.md"
end_layer 8

echo
echo "════ layer 9 · the journey ════"
step "check-journey proves it measures" node "$HERE/check-journey.proof.cjs"
step "SKILL.md · the eight steps, and every command it cites against decks/smoke" node "$HERE/check-journey.cjs" "$SKILL/SKILL.md"
end_layer 9

if [ -n "$ONLY_LAYERS" ]; then
  for n in ${ONLY_LAYERS//,/ }; do
    if [[ " ${LAYERS_RUN[*]} " != *" $n "* ]]; then
      printf '\n════ --layer %s: this suite has no layer %s -- the layers are in its header\n' "$ONLY_LAYERS" "$n"
      exit 2
    fi
  done
  printf '\n════ green -- only layer %s measured (--layer); landing still asks for the whole suite green\n' "$ONLY_LAYERS"
else
  printf '\n════ green -- every layer measured, nothing red\n'
fi
printf '════ wall time %ss: %s\n' "$SECONDS" "$(IFS=,; echo "${LAYER_TIMES[*]}" | sed 's/,/, /g')"
