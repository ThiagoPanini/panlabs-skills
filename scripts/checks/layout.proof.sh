#!/usr/bin/env bash
# THE PROOF that `layout.sh` keeps the root of a skill to its four names, and
# that what git ignores is not taken for part of the skill.
set -uo pipefail
source "${BASH_SOURCE[0]%/*}/../proof.sh"

proof_begin layout

proof_plant
expect_green "SKILL.md and the three base directories pass"
rm -r "$SKILL/scripts" "$SKILL/assets"
proof_edit '/^bash scripts/d; /hello\.sh/d; /model\.json/d; s/^### [12].*$/&\n\nTexto./'
expect_green "a skill of pure text needs none of the empty ones"

proof_plant; echo "print()" > "$SKILL/run.py"
expect_red "a script at the root" layout "run.py" "scripts/"
proof_plant; echo "text" > "$SKILL/GUIDE.md"
expect_red "a markdown at the root" layout "GUIDE.md" "references/"
proof_plant; mkdir -p "$SKILL/engine/deep"; echo 1 > "$SKILL/engine/deep/a.cjs"; echo 1 > "$SKILL/engine/b.cjs"
expect_red "another directory at the root" layout "engine/" "scripts/"
proof_plant; echo 1 > "$SKILL/.env.example"
expect_red "a hidden file at the root" layout ".env.example"
proof_plant; mkdir "$SKILL/minhas notas"; echo 1 > "$SKILL/minhas notas/é.txt"
expect_red "a name with a space and an accent" layout "minhas notas/"
proof_plant; rm -r "$SKILL/assets"; echo 1 > "$SKILL/assets"
expect_red "a base directory that is a file" layout "assets"
proof_plant; mkdir -p "$SKILL/references/deep/er" "$SKILL/scripts/engine"; echo 1 > "$SKILL/scripts/engine/a.cjs"
expect_green "inside the three directories the organization is free"

for name in LICENSE LICENSE.md LICENSE.txt; do
  proof_plant; echo "MIT" > "$SKILL/$name"
  expect_green "a $name at the root passes"
done

# ── a file is of the skill when git would deliver it ──────────────────────────
printf 'output/\n__pycache__/\n' > "$TREE/.gitignore"
mkdir "$SKILL/output" "$SKILL/__pycache__"; echo 1 > "$SKILL/output/draft.svg"; echo 1 > "$SKILL/__pycache__/a.pyc"
expect_green "an ignored draft and bytecode are not part of the skill"
git -C "$TREE" add -f "$SKILL/output/draft.svg"
expect_red "an ignored file that was added anyway is" layout "output/"
rm -r "$SKILL/output"
expect_green "a file deleted and not committed yet is gone"
mkdir "$SKILL/output"; echo 1 > "$SKILL/output/draft.svg"
rm -rf "$TREE/.git"; rm "$SKILL/LICENSE.txt"
expect_red "outside a git repository every file counts" layout "output/" "scripts/"

proof_verdict
