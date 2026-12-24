#!/usr/bin/env bash
# THE PROOF that `frontmatter.sh` enforces the schema field by field, and that it
# refuses whatever a real YAML parser would read differently from what is typed.
set -uo pipefail
source "${BASH_SOURCE[0]%/*}/../proof.sh"

proof_begin frontmatter

proof_plant
expect_green "a conforming skill passes"

# ── the schema: fields, order, presence ───────────────────────────────────────
proof_plant; proof_edit 's/^license: MIT$/&\nallowed-tools: Read/'
expect_red "a field outside the schema" frontmatter "allowed-tools" "not in the schema"

proof_plant; proof_edit 's/^  scope: global$/&\n  team: platform/'
expect_red "a metadata field outside the schema" frontmatter "metadata.team" "not in the schema"

proof_plant; proof_edit 's/^license: MIT$/&\nversion: "1.0.0"/'
expect_red "a metadata field written at the top level" frontmatter "field 'version'" "not in the schema"

for field in name disable-model-invocation license compatibility description \
  version author visibility scope display_name keywords language; do
  proof_plant; proof_edit "/^ *$field:/d"
  expect_red "$field missing" frontmatter "$field" "missing"
done

proof_plant; proof_edit '/^license:/d; s/^description: .*$/&\nlicense: MIT/'
expect_red "two fields swapped" frontmatter "license" "out of order"

proof_plant; proof_edit 's/^license: MIT$/&\n&/'
expect_red "a field written twice" frontmatter "license" "twice"

# ── the values ────────────────────────────────────────────────────────────────
proof_plant; proof_edit 's/^name: demo$/name: other/'
expect_red "a name that is not the directory" frontmatter "'other'" "demo"

proof_plant; ln -s demo "$TREE/skills/alias"
expect_red "the name of a symlink to a skill is its own" frontmatter "'demo'" "alias"

proof_tree; proof_skill Demo_Skill
expect_red "a name outside a-z, 0-9 and hyphen" frontmatter "Demo_Skill" "a-z, 0-9"

proof_tree; proof_skill "$(printf 'a%.0s' {1..64})"
expect_green "a name of 64 characters passes"
proof_tree; proof_skill "$(printf 'a%.0s' {1..65})"
expect_red "a name of 65 characters" frontmatter "name" "65 characters" "64"

for value in yes '"false"' True; do
  proof_plant; proof_edit "s/^(disable-model-invocation:) false\$/\1 $value/"
  expect_red "disable-model-invocation: $value" frontmatter "disable-model-invocation" "true or false"
done
proof_plant; proof_edit 's/^(disable-model-invocation:) false$/\1 true/'
expect_green "disable-model-invocation: true passes"

proof_plant; proof_edit 's/^license: MIT$/license: Apache-2.0/'
expect_red "another license" frontmatter "license" "MIT"

for constant in author visibility scope language; do
  proof_plant; proof_edit "s/^  $constant: .*\$/  $constant: other/"
  expect_red "another metadata.$constant" frontmatter "metadata.$constant" "'other'"
done

for version in '"1.0"' '"v1.0.0"' '"1.0.0-beta"' '"01.0.0"'; do
  proof_plant; proof_edit "s/^  version: .*\$/  version: $version/"
  expect_red "version: $version" frontmatter "metadata.version" "X.Y.Z"
done

# 'é' is one character and two bytes: the limits are counted in characters.
proof_plant; proof_edit "s/^description: .*\$/description: $(printf 'é%.0s' {1..1024})/"
expect_green "a description of 1024 characters passes"
proof_plant; proof_edit "s/^description: .*\$/description: $(printf 'é%.0s' {1..1025})/"
expect_red "a description of 1025 characters" frontmatter "description" "1025" "1024"
proof_plant; proof_edit "s/^compatibility: .*\$/compatibility: $(printf 'é%.0s' {1..500})/"
expect_green "a compatibility of 500 characters passes"
proof_plant; proof_edit "s/^compatibility: .*\$/compatibility: $(printf 'é%.0s' {1..501})/"
expect_red "a compatibility of 501 characters" frontmatter "compatibility" "501" "500"

for empty in '' ' ""' ' # pending'; do
  proof_plant; proof_edit "s/^description: .*\$/description:$empty/"
  expect_red "description:$empty" frontmatter "description" "empty"
done

proof_plant; proof_edit 's/^  display_name: .*$/  display_name: demo skill/; s/^# Demo Skill$/# demo skill/'
expect_red "a display_name not in Capital Case" frontmatter "metadata.display_name" "Capital Case"

proof_plant; proof_edit 's/^  keywords: .*$/  keywords: [exemplo, AWS]/'
expect_red "a keyword with a capital" frontmatter "metadata.keywords" "AWS" "lower case"

for list in 'exemplo' '[]' '[exemplo,]' '[exemplo' '[exemplo] outro' '[a: b]' '[2024]'; do
  proof_plant; proof_edit "s/^  keywords: .*\$/  keywords: $list/"
  expect_red "keywords: $list" frontmatter "metadata.keywords"
done
proof_plant; proof_edit 's/^  keywords: .*$/  keywords:\n    - exemplo/'
expect_red "keywords as a block list" frontmatter "metadata.keywords"

# ── the YAML an author really writes ──────────────────────────────────────────
proof_plant
proof_edit 's/^name: demo$/&   # igual ao diretório/
  s/^disable-model-invocation: false$/&  # só em skill chamada pelo nome/
  s/^metadata:$/& # o resto/
  s/^(  keywords:) .*$/\1 [exemplo, "ci\/cd, e mais", '"'d''água'"', c#, dois termos]  # lista [curta]/
  s/^(  language:) .*$/# um comentário na linha inteira\n\n\1 "pt-BR" # constante/'
expect_green "comments, blank lines, quotes and an inline list pass"

proof_plant
proof_edit 's/^description: .*$/description: "Faz: \\"isto\\" # e aquilo." # é o gatilho/'
expect_green "a quoted description holds a colon, a hash and quotes"
proof_plant; proof_edit "s/^description: .*\$/description: 'Faz: d''água # e aquilo.'/"
expect_green "single quotes do too"
proof_plant; proof_edit 's/^description: .*$/description: Slides 16:9 em C#, sem rede (a\/b); "assim"./'
expect_green "a colon or a hash glued to text needs no quotes"

proof_plant; proof_edit 's/^description: .*$/description: Faz isto: aquilo./'
expect_red "a bare ': ' inside the description" frontmatter "description" "': '" "quote"
proof_plant; proof_edit 's/^description: .*$/description: Fecha a issue #12 do tracker./'
expect_red "a bare ' #' inside the description" frontmatter "description" "' #'" "quote"
proof_plant; proof_edit 's/^compatibility: .*$/compatibility: Requer bash. # e nada mais/'
expect_red "a bare ' #' inside the compatibility" frontmatter "compatibility" "' #'" "quote"

for bare in '[a] b' '{a}' '*a' '\&a' '!a' '@a' '`a`' '%a' '- a' '? a' ', a'; do
  proof_plant; proof_edit "s/^description: .*\$/description: $bare/"
  expect_red "description: $bare" frontmatter "description" "quote"
done
for bare in 2024 1.5 null '~' true no 2026-12-24; do
  proof_plant; proof_edit "s/^description: .*\$/description: $bare/"
  expect_red "description: $bare is not text" frontmatter "description" "quote"
done
for broken in '"a' "'a" '"a" b' '"a\\n"' "'a'b'" '"a"# b'; do
  proof_plant; proof_edit "s/^description: .*\$/description: $broken/"
  expect_red "description: $broken" frontmatter "description" "quote"
done

for block in '>-' '|'; do
  proof_plant; proof_edit "s/^description: .*\$/description: $block\n  Faz isto./"
  expect_red "a block scalar ($block)" frontmatter "description" "one line"
done
proof_plant; proof_edit 's/^description: .*$/&\n  Continua aqui./'
expect_red "a value that continues on the next line" frontmatter "line 7" "one line"
proof_plant; proof_edit 's/^(description:) .*$/\1\n  what: Faz isto./'
expect_red "a map under another field" frontmatter "line 7" "one line"
proof_plant; proof_edit 's/^  scope: global$/    scope: global/'
expect_red "metadata indented by four spaces" frontmatter "two spaces"
proof_plant; proof_edit 's/^license: MIT$/license:MIT/'
expect_red "no space after the colon" frontmatter "line 4"
proof_plant; proof_edit 's/^metadata:$/metadata: {}/'
expect_red "a value on the metadata line" frontmatter "metadata" "two spaces"
proof_plant; proof_edit 's/^license: MIT$/license:\tMIT/'
expect_red "a tab" frontmatter "line 4" "tab"
proof_plant; proof_edit '2,14s/$/\r/'
expect_red "Windows line endings" frontmatter "LF"

proof_plant; proof_edit 's/$/\r/'
expect_red "Windows line endings in the whole file" frontmatter "Windows"
proof_plant; seq 20000 | sed 's/.*/uma linha de texto/' >> "$SKILL/SKILL.md"
expect_green "a file larger than a pipe is read the same"

# ── the block itself ──────────────────────────────────────────────────────────
proof_plant; proof_edit '1d'
expect_red "no opening ---" frontmatter "open"
proof_plant; proof_edit '1s/^/\xEF\xBB\xBF/'
expect_red "a byte order mark before the opening ---" frontmatter "open"
proof_plant; proof_edit '15d'
expect_red "no closing ---" frontmatter "close"
proof_plant; rm "$SKILL/SKILL.md"
expect_red "no SKILL.md to read" frontmatter "SKILL.md"

proof_verdict
