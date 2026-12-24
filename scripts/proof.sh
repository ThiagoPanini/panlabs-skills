#!/usr/bin/env bash
# THE PROOF LIBRARY -- sourced by every `*.proof.sh` in this tree, never run.
#
# A check that has only ever been seen green is documentation: it passes by
# vacuity if its query is wrong. So every check ships with a proof that builds a
# conforming skill, demands green, plants one defect and demands the red -- all of
# it through the gate itself, the one command people and the server run.
#
#   proof_begin <subject>        headline and a bench removed on exit; when the subject
#                                is a family, the trees carry that family alone
#   proof_tree                   a fresh repository in $TREE: the real scripts/, no skill
#   proof_skill <name>           a CONFORMING skill in $TREE/skills/<name>; path in $SKILL
#   proof_plant                  proof_tree + proof_skill demo: the start of most cases
#   proof_edit <sed -E script>   edit $SKILL/SKILL.md; a script that changes nothing is an error
#   proof_gate [args]            run the gate of $TREE; result in $OUT and $CODE
#
#   expect <title> <green|red> <needle> <output> <code>
#   expect_green <title>                      the gate passes $TREE
#   expect_red <title> <family> <needle>...   the gate fails $TREE, and what <family>
#                                             says holds every needle and a fix
#   proof_verdict                print the verdict and exit 0 green / 1 red
#
# Needles are matched literally; `green` means exit 0, `red` means any other code.

# shellcheck disable=SC2119,SC2120 # the arguments of proof_gate come from the proofs

unset CDPATH
PROOF_SCRIPTS="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROOF_FAILED=0
PROOF_CASES=0

# The verdict on a planted tree must not depend on the ignore rules of whoever runs it.
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1

proof_begin() {
  PROOF_SUBJECT="$1"
  PROOF_TREES=0
  PROOF_BENCH="$(mktemp -d)"
  # shellcheck disable=SC2064 # expanded now, because it must survive the exit
  trap "rm -rf '$PROOF_BENCH'" EXIT
  printf '==== the proof . %s ====\n' "$1"
}

proof_tree() {
  PROOF_TREES=$((PROOF_TREES + 1))
  TREE="$PROOF_BENCH/$PROOF_TREES"
  mkdir -p "$TREE/skills"
  git init -q --template= "$TREE"
  cp -R "$PROOF_SCRIPTS" "$TREE/scripts"
  if [ -f "$PROOF_SCRIPTS/checks/$PROOF_SUBJECT.sh" ]; then
    find "$TREE/scripts/checks" -name '*.sh' ! -name "$PROOF_SUBJECT.sh" -delete
  fi
}

proof_skill() {
  SKILL="$TREE/skills/$1"
  mkdir -p "$SKILL/references" "$SKILL/assets" "$SKILL/scripts"
  echo 'Texto de apoio.' > "$SKILL/references/guide.md"
  echo '{"kind": "model"}' > "$SKILL/assets/model.json"
  printf '#!/usr/bin/env bash\necho hello\n' > "$SKILL/scripts/hello.sh"
  cat > "$SKILL/SKILL.md" <<SKILL_MD
---
name: $1
disable-model-invocation: false
license: MIT
compatibility: Requer bash 4 ou mais novo.
description: Mostra a forma de uma skill conforme. Use ao provar uma checagem do gate.
metadata:
  version: "1.0.0"
  author: paninit_itau
  visibility: public
  scope: global
  display_name: Demo Skill
  keywords: [exemplo, padrao]
  language: pt-BR
---

# Demo Skill

## Purpose

Dar aos autotestes uma skill conforme.

## When to Use

Ao plantar um defeito.

## Quick Start

\`\`\`bash
bash scripts/hello.sh
\`\`\`

## Instructions

### 1. Montar

Copie \`assets/model.json\`.

### 2. Rodar

Rode \`scripts/hello.sh\`.

## Examples

### Example 1 - O caso simples

Uma saudação.

## Best Practices

Um defeito por caso.

## Resources

- [\`references/guide.md\`](references/guide.md): leia antes de montar.
SKILL_MD
}

proof_plant() { proof_tree; proof_skill demo; }

proof_edit() {
  sed -E "$1" "$SKILL/SKILL.md" > "$PROOF_BENCH/edited"
  if cmp -s "$PROOF_BENCH/edited" "$SKILL/SKILL.md"; then
    printf '   x the edit "%s" changed nothing - the next case would prove nothing\n' "$1"
    PROOF_FAILED=1
  fi
  cat "$PROOF_BENCH/edited" > "$SKILL/SKILL.md"
}

proof_gate() { OUT="$("$TREE/scripts/check-skills.sh" "$@" 2>&1)"; CODE=$?; }

proof_case() { # proof_case <passed: 0|1> <title> <what was wanted> <output>
  PROOF_CASES=$((PROOF_CASES + 1))
  if [ "$1" -eq 0 ]; then
    printf '   . %s\n' "$2"
    return 0
  fi
  printf '   x %s - wanted %s, got:\n' "$2" "$3"
  sed 's/^/       | /' <<< "$4"
  PROOF_FAILED=1
  return 1
}

expect() {
  local got="green" passed=1
  [ "$5" -ne 0 ] && got="red"
  [ "$got" = "$2" ] && grep -qF -- "$3" <<< "$4" && passed=0
  proof_case "$passed" "$1" "$2 with \"$3\"" "$4"
}

expect_green() {
  proof_gate
  expect "$1" green "skills green" "$OUT" "$CODE"
}

expect_red() {
  local title="$1" family="$2" said needle passed=0
  shift 2
  proof_gate
  said="$(awk -v head="   x $family" '$0 == head { on = 1; next } !/^       [|]/ { on = 0 } on' <<< "$OUT")"
  [ "$CODE" -eq 1 ] || passed=1
  for needle in "$@" "fix: "; do
    grep -qF -- "$needle" <<< "$said" || passed=1
  done
  proof_case "$passed" "$title" "$family red with \"$*\" and a fix" "$OUT"
}

proof_verdict() {
  echo
  if [ "$PROOF_FAILED" -ne 0 ]; then
    echo "PROOF RED - the gate does not measure what it claims to."
    exit 1
  fi
  printf 'proof green - %d case(s).\n' "$PROOF_CASES"
  exit 0
}
