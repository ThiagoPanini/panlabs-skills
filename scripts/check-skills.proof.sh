#!/usr/bin/env bash
# THE PROOF that the gate measures: first the runner's own plumbing, then the
# proof of every family. This is the one command that proves everything.
#
#   scripts/check-skills.proof.sh
#
# What only the runner can get wrong is discovery, the exit code, and the two ways
# to report success having measured nothing. The trees are real and so is the
# runner in them: there is no flag that exists for a test.
#
# A proof is every `checks/*.proof.sh`, found by scanning. One without a family of
# the same name is welcome -- it proves something else against the gate -- but a
# family without a proof is red.
set -uo pipefail

unset CDPATH
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$HERE/proof.sh"

proof_begin "the runner"

program() { # program <path in $TREE/scripts/checks> <line>...
  local file="$TREE/scripts/checks/$1"
  shift
  printf '%s\n' '#!/usr/bin/env bash' "$@" > "$file"
  chmod +x "$file"
}

# ── discovery ─────────────────────────────────────────────────────────────────
proof_tree; proof_skill alpha; proof_skill beta
expect_green "two conforming skills pass"
mkdir "$TREE/skills/gamma"
expect_red "a new directory is measured without being registered" skill-md-present "SKILL.md"
expect "and the red names the skill" red "-- gamma" "$OUT" "$CODE"

proof_tree; proof_skill aaa-broken; rm "$SKILL/SKILL.md"; proof_skill zzz-fine
expect_red "a red early in the list survives the green after it" skill-md-present "SKILL.md"

proof_plant; mkdir "$TREE/skills/.hidden"
expect_red "a hidden directory is measured too" skill-md-present "SKILL.md"

proof_plant; echo "not a skill" > "$TREE/skills/README.md"
expect_green "a file directly under skills/ is not a skill"

# A link goes to the server as a link: what it leads to is not delivered.
proof_plant; mkdir "$PROOF_BENCH/outside"; mv "$SKILL" "$PROOF_BENCH/outside/demo"; ln -s "$PROOF_BENCH/outside/demo" "$TREE/skills/demo"
expect_red "a skill that is a symlink to outside the repository" symlink "skills/demo"
proof_plant; ln -s demo "$TREE/skills/alias"
expect_red "a symlink to another skill" symlink "skills/alias"
proof_plant; ln -s nowhere "$TREE/skills/.ghost"
expect_red "a symlink that leads nowhere" symlink "skills/.ghost"

proof_plant; program extra.sh '[ "$1" = --describe ] && echo "no skill is demo" && exit 0' 'echo "it is demo -- fix: rename it"; exit 1'
expect_red "a new family is run without being registered" extra "it is demo"
proof_gate --list
expect "and its rule is listed" green "no skill is demo" "$OUT" "$CODE"

proof_plant; program extra.proof.sh 'exit 2'
expect_green "a proof next to the families is not run as one"

# ── a verdict that was not reached is not a green ─────────────────────────────
proof_tree
proof_gate
expect "an empty skills/ is red" red "NOTHING MEASURED" "$OUT" "$CODE"
rmdir "$TREE/skills"; proof_gate
expect "a missing skills/ is red" red "NOTHING MEASURED" "$OUT" "$CODE"
proof_plant; rm "$TREE"/scripts/checks/*; proof_gate
expect "a gate without families is red" red "NOTHING MEASURED" "$OUT" "$CODE"
proof_gate --list
expect "and so is its list" red "NO RULES" "$OUT" "$CODE"

proof_plant; program exploding.sh 'echo boom >&2; exit 2'
expect_red "a family that breaks is red" exploding "unknown" "boom"
proof_gate --list
expect "a family that cannot state its rules turns the list red" red "exploding" "$OUT" "$CODE"
proof_plant; program silent.sh 'exit 1'
expect_red "a family that is red without saying why is broken" silent "unknown"
proof_plant; program noisy.sh 'missing_tool; exit 0'
expect_red "a family that is green over an error is broken" noisy "unknown" "missing_tool"
proof_plant; chmod -x "$TREE/scripts/checks/weight.sh"
expect_red "a family without the exec bit is red" weight "not executable"
proof_plant; rm "$TREE/scripts/family.sh"
expect_red "families without their library are red" weight "unknown"
proof_plant; proof_gate --lst
expect "an unknown argument is not a pass" red "usage" "$OUT" "$CODE"

# ── the list ──────────────────────────────────────────────────────────────────
proof_plant; proof_gate --list
for rule in "every directory under skills/" "in this order: name," "## Instructions" "the root of a skill" \
  "Resources section" "at most 400 lines" "at most 30 MB" "at most 1024 characters" "author paninit_itau" "no entry of skills/ is a symlink"; do
  expect "--list states '$rule'" green "${rule#\#\# }" "$OUT" "$CODE"
done
( cd / && "$TREE/scripts/check-skills.sh" >/dev/null 2>&1 )
expect "the gate runs from any directory" green "" "" "$?"
mkdir -p "$PROOF_BENCH/namesake/scripts" "$PROOF_BENCH/namesake/skills/demo"
for command in scripts/check-skills.sh "scripts/checks/skill-md-present.sh skills/demo" "bash scripts/checks/skill-md-present.proof.sh"; do
  said="$(cd "$TREE" && CDPATH="$PROOF_BENCH/namesake:." bash -c "$command" 2>&1)"
  expect "$command ignores an exported CDPATH" green "" "$said" "$?"
done

# ── every other proof, at the same time ───────────────────────────────────────
echo
echo "==== every proof under checks/ ===="
for family in "$HERE"/checks/*.sh; do
  case "$family" in *.proof.sh) continue ;; esac
  name="${family##*/}" missing=0
  [ -f "${family%.sh}.proof.sh" ] || missing=1
  proof_case "$missing" "$name has a proof" "${name%.sh}.proof.sh next to it" "no such file"
done

pids=() names=()
for proof in "$HERE"/checks/*.proof.sh; do
  name="${proof##*/}"
  bash "$proof" > "$PROOF_BENCH/$name.out" 2>&1 &
  pids+=("$!") names+=("$name")
done
for i in "${!pids[@]}"; do
  wait "${pids[$i]}"
  proof_case "$?" "${names[$i]} - $(tail -n 1 "$PROOF_BENCH/${names[$i]}.out")" "green" "$(cat "$PROOF_BENCH/${names[$i]}.out")"
done

proof_verdict
