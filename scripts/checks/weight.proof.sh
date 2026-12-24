#!/usr/bin/env bash
# THE PROOF that `weight.sh` catches each of its three rules on its own.
# `truncate` makes a file of a real size without writing it.
set -uo pipefail
source "${BASH_SOURCE[0]%/*}/../proof.sh"

proof_begin weight

fill() { # fill <total>: grow SKILL.md to <total> lines
  local have
  have="$(wc -l < "$SKILL/SKILL.md")"
  seq "$(($1 - have))" | sed 's/.*/linha/' >> "$SKILL/SKILL.md"
}

proof_plant
expect_green "a light, short skill with closed fences passes"

# ── the package ───────────────────────────────────────────────────────────────
proof_plant; truncate -s 31M "$SKILL/assets/big.bin"
expect_red "a skill over 30 MB" weight "has 31." "30 MB"
proof_plant; echo 'output/' > "$TREE/.gitignore"; mkdir "$SKILL/output"; truncate -s 31M "$SKILL/output/big.bin"
expect_red "a file that git ignores still counts" weight "30 MB"
proof_plant; mkdir -p "$SKILL/assets/evals"; truncate -s 31M "$SKILL/assets/evals/big.bin"
expect_red "an evals/ below the root counts" weight "30 MB"
proof_plant
mkdir "$SKILL/__pycache__" "$SKILL/node_modules" "$SKILL/evals"
printf '%s\n' '__pycache__/' 'node_modules/' 'evals/' '*.pyc' .DS_Store > "$TREE/.gitignore"
for excluded in __pycache__/pad node_modules/pad evals/pad thing.pyc .DS_Store; do
  truncate -s 10M "$SKILL/$excluded"
done
expect_green "what the packager leaves out does not count"

# ── SKILL.md ──────────────────────────────────────────────────────────────────
proof_plant; fill 400
expect_green "a SKILL.md of 400 lines passes"
proof_plant; fill 401
expect_red "a SKILL.md of 401 lines" weight "401 lines" "references/"
proof_plant; fill 400; printf 'uma linha a mais, sem fim de linha' >> "$SKILL/SKILL.md"
expect_red "the last line counts even without a line feed" weight "401 lines"

# ── the fences ────────────────────────────────────────────────────────────────
proof_plant; printf '\n```bash\necho hi\n' >> "$SKILL/SKILL.md"
expect_red "a fence of SKILL.md that never closes" weight "SKILL.md" "never closes"
proof_plant; printf '# Notas\n\n~~~text\nsem fim\n' > "$SKILL/references/guide.md"
expect_red "a fence of another markdown that never closes" weight "references/guide.md" "line 3" "never closes"
proof_plant; printf '```bash\na\n\nTexto.\n\n```bash\nb\n```\n' > "$SKILL/references/guide.md"
expect_red "a fence that swallows the opening of the next" weight "references/guide.md" "line 1" "line 6"
proof_plant; printf '````markdown\n```bash\na\n````\n\n- item\n\n      ```text\n      b\n      ```\n\n```inline```\n' > "$SKILL/references/guide.md"
expect_green "a shorter fence shown in a longer one, a fence in a list and inline code pass"

proof_verdict
