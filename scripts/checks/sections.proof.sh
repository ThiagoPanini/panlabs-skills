#!/usr/bin/env bash
# THE PROOF that `sections.sh` holds the body of SKILL.md to one shape, and that
# it reads headings the way Markdown does: a # in a fence or a comment is not one.
set -uo pipefail
source "${BASH_SOURCE[0]%/*}/../proof.sh"

proof_begin sections

proof_plant
expect_green "a conforming skill passes"

# ── the title ─────────────────────────────────────────────────────────────────
proof_plant; proof_edit 's/^# Demo Skill$/# Another Name/'
expect_red "a title that is not the display_name" sections "Another Name" "Demo Skill"
proof_plant; proof_edit '/^# Demo Skill$/d'
expect_red "no title" sections "title" "# Demo Skill"
proof_plant; proof_edit 's/^## Resources$/# More\n\n&/'
expect_red "a second # heading" sections "'# More'"
proof_plant; proof_edit '/^# Demo Skill$/d; s/^## When to Use$/# Demo Skill\n\n&/'
expect_red "a title below the first section" sections "title" "first heading"
proof_plant; proof_edit 's/^(  display_name:) .*$/\1 "Demo: O Caso" # legível/; s/^# Demo Skill$/# Demo: O Caso #/'
expect_green "a quoted display_name is compared by its value"
proof_plant; proof_edit '/^  display_name:/d'
expect_red "no display_name to compare with" sections "display_name"

proof_plant; proof_edit "s/^(  keywords:) .*\$/\\1 [$(seq -s ', ' -f 'palavra%g' 1 8000)]/"
expect_green "a frontmatter larger than a pipe is read the same"

# ── the sections ──────────────────────────────────────────────────────────────
for title in "Purpose" "When to Use" "Quick Start" "Instructions" "Examples" "Best Practices" "Resources"; do
  proof_plant; proof_edit "s/^## $title\$/### $title/"
  expect_red "no '## $title'" sections "'## $title'" "missing"
done
proof_plant; proof_edit 's/^## Purpose$/&\n\nTexto.\n\n## Overview/'
expect_red "a ## that is not in the standard" sections "'## Overview'" "###"
proof_plant; proof_edit 's/^## Purpose$/## purpose/'
expect_red "a title in other letters" sections "'## purpose'"
proof_plant; proof_edit 's/^## Purpose$/## Later/; s/^## Examples$/## Purpose/; s/^## Later$/## Examples/'
expect_red "two sections swapped" sections "out of order" "Purpose, When to Use"
proof_plant; proof_edit 's/^## Best Practices$/&\n\nTexto.\n\n&/'
expect_red "a section written twice" sections "'## Best Practices'" "twice"
proof_plant; proof_edit '/^Ao plantar um defeito\.$/d'
expect_red "an empty section" sections "'## When to Use'" "empty"
proof_plant; proof_edit 's/^Ao plantar um defeito\.$/### Quando\n\n<!-- escreva aqui -->/'
expect_red "a section with only a heading and a comment" sections "'## When to Use'" "empty"
proof_plant; proof_edit 's/^Dar aos autotestes uma skill conforme\.$/&\n\nExtra\n-----/'
expect_red "a section made by underlining its title" sections "underline" "#"

# ── what is not a heading ─────────────────────────────────────────────────────
proof_plant; proof_edit 's/^Dar aos autotestes uma skill conforme\.$/&\n\n```markdown\n# Título\n## Seção\n```\n\n~~~\n## Seção\n~~~/'
expect_green "a # or ## inside a fence is not a heading"
proof_plant; proof_edit 's/^Dar aos autotestes uma skill conforme\.$/````markdown\n```yaml\na: b\n```\n## Seção\n````/'
expect_green "a fence shown inside a longer fence does not close it"
proof_plant; proof_edit 's/^Dar aos autotestes uma skill conforme\.$/&\n\n<!--\n## Seção\n-->/'
expect_green "a ## inside a comment is not a heading"
proof_plant; proof_edit 's/^## Purpose$/```markdown\n&\n```/'
expect_red "a required section that only exists inside a fence" sections "'## Purpose'" "missing"
proof_plant; proof_edit 's/^Dar aos autotestes uma skill conforme\.$/- um\n- dois\n---\n\n#hashtag\n\n    ## código/'
expect_green "a rule after a list, a hashtag and indented code are not headings"
proof_plant; proof_edit 's/^Dar aos autotestes uma skill conforme\.$/&\n\n### Um\n\n#### Dois\n\n### 7. Três/'
expect_green "a ### elsewhere is free"

# ── the numbering ─────────────────────────────────────────────────────────────
proof_plant; proof_edit 's/^### 2\. Rodar$/### Rodar/'
expect_red "an instruction without a number" sections "'### Rodar'" "### 2. "
proof_plant; proof_edit 's/^### 2\. Rodar$/### 3. Rodar/'
expect_red "an instruction out of sequence" sections "'### 3. Rodar'" "### 2. "
proof_plant; proof_edit 's/^### 2\. Rodar$/### 2 - Rodar/'
expect_red "a number in another form" sections "'### 2 - Rodar'" "### 2. "
proof_plant; proof_edit 's/^### 2\. Rodar$/### 2./'
expect_red "a number without a name" sections "'### 2.'" "### 2. "
proof_plant; proof_edit '/^### [12]\. /d'
expect_red "instructions with no numbered step" sections "Instructions" "### 1. "
for title in "O caso simples" "Example 1: O caso simples" "Example 1 — O caso simples" "Example 2 - O caso" "Example 1 -"; do
  proof_plant; proof_edit "s/^### Example 1 - .*\$/### $title/"
  expect_red "an example titled '$title'" sections "'### $title'" "### Example 1 - "
done
proof_plant; proof_edit '/^### Example 1/d'
expect_red "examples with no title" sections "Examples" "### Example 1 - "
proof_plant; proof_edit 's/^Uma saudação\.$/&\n\n### Example 2 - Outro ###\n\n#### Detalhe\n\nTexto./'
expect_green "a second example, closed by #s and with a level below, passes"

proof_plant; rm "$SKILL/SKILL.md"
expect_red "no SKILL.md to read" sections "SKILL.md"

proof_verdict
