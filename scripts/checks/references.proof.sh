#!/usr/bin/env bash
# THE PROOF that `references.sh` catches a link that leaves the skill, a path that
# leads nowhere and a reference file that Resources forgets -- and only those.
set -uo pipefail
source "${BASH_SOURCE[0]%/*}/../proof.sh"

proof_begin references

guide() { printf '%s\n' "$@" > "$SKILL/references/guide.md"; }

proof_plant
expect_green "a conforming skill passes"

# ── links ─────────────────────────────────────────────────────────────────────
proof_plant; guide '[raiz](../SKILL.md) [pasta](../assets/) [aqui](#secao) [com âncora](../SKILL.md#purpose)' \
  '[título](../assets/model.json "o modelo") [colchetes](<../assets/model.json>)' '' '[ref]: ../assets/model.json'
expect_green "links to a file, a directory, an anchor and with a title pass"
proof_plant; guide '[web](https://example.com/a.md) [mail](mailto:a@example.com) [tel](tel:123) [abs](/etc/a.md)'
expect_green "an address with a scheme and an absolute path are not relative links"

proof_plant; echo 1 > "$SKILL/assets/lição a.md"
guide '[espaço](../assets/li%C3%A7%C3%A3o%20a.md) [colchetes](<../assets/lição a.md>)' '' '[ref]: ../assets/li%c3%a7%c3%a3o%20a.md'
expect_green "an escaped name in a link is the name of the file"
rm "$SKILL/assets/lição a.md"
expect_red "and it still has to exist" references "../assets/lição a.md, which does not exist"

proof_plant; guide '[some](missing.md)'
expect_red "a link to nothing" references "references/guide.md" "missing.md" "does not exist"
proof_plant; guide '![some](missing.png "título")'
expect_red "an image to nothing" references "missing.png" "does not exist"
proof_plant; guide 'Veja [o guia][ref].' '' '[ref]: missing.md'
expect_red "a reference-style link to nothing" references "missing.md" "does not exist"
proof_plant; guide '## [título](missing.md)'
expect_red "a link inside a heading" references "missing.md" "does not exist"

# The target exists: what is wrong is that whoever installs the skill gets only
# its directory. The gate and the delivery may be named in text, because a
# skill that writes skills for this repository has to say how to run one and do the other.
proof_plant; guide '[gate](../../../scripts/check-skills.sh)'
expect_red "a link that leaves the skill" references "check-skills.sh" "outside the skill"
proof_plant; guide '[gate](scripts/check-skills.sh)'
expect_red "a link written from the root of the repository" references "does not exist"
proof_plant; guide 'Rode `scripts/check-skills.sh` e `./scripts/check-skills.proof.sh` na raiz do repositório, e leia `docs/delivery.md`.'
expect_green "the text may name the commands of the gate and the delivery document"
proof_plant; mkdir "$TREE/docs"; echo 1 > "$TREE/docs/other.md"; guide 'Leia `docs/other.md`.'
expect_red "a path in the text that only the repository has" references "docs/other.md" "only the skill"
proof_plant; guide 'Veja `scripts/family.sh`.'
expect_red "nor may it name another program of the gate" references "scripts/family.sh"
proof_plant; ln -s ../../../scripts/check-skills.sh "$SKILL/references/gate.sh"
proof_edit '$s/$/\n- [`references\/gate.sh`](references\/gate.sh): ao rodar o gate./'
expect_red "a link through a symlink that leaves the skill" references "gate.sh" "outside the skill"

proof_plant; ln -s hello.sh "$SKILL/scripts/alias.sh"
expect_green "a symlink that stays in the skill passes"
rm "$SKILL/scripts/hello.sh"; proof_edit '/hello\.sh/d'
expect_red "a symlink to nothing" references "scripts/alias.sh" "nowhere"

proof_plant; mkdir "$SKILL/references/deep"; guide '[raiz](../SKILL.md)'
mv "$SKILL/references/guide.md" "$SKILL/references/deep/"
proof_edit 's|references/guide\.md|references/deep/guide.md|g'
expect_red "a file moved a level down with its own link untouched" references "references/deep/guide.md" "does not exist"

proof_plant; guide '```markdown' '[a](missing.md) e scripts/missing.sh' '```' '' '````' '```' '[a](missing.md)' '```' '````' '' 'Escreva `[a](missing.md)`.'
expect_green "a link shown in a fence or in inline code is syntax, not a link"

# ── paths in text, comments and strings ───────────────────────────────────────
proof_plant; mkdir "$SKILL/scripts/lib"; echo 1 > "$SKILL/scripts/lib/b.cjs"
printf '// see scripts/hello.sh and ./b.cjs\n/** const b = require("./b.cjs")\n */\nconst x = "not/checked.cjs"\n' > "$SKILL/scripts/lib/a.cjs"
printf '#!/usr/bin/env python3\n# see lib/b.cjs\n' > "$SKILL/scripts/a.py"
echo '{"description": "see assets/model.json"}' > "$SKILL/assets/schema.json"
expect_green "a path may start at its own file or at the root of the skill"
proof_plant; guide 'Leia `references/missing.md`.'
expect_red "a path in text that leads nowhere" references "references/guide.md" "references/missing.md"
proof_plant; guide 'Rode `python3 scripts/missing.py`.'
expect_red "a python script in text that leads nowhere" references "scripts/missing.py"
proof_plant; guide 'O kit está em `assets/kit/missing.css`.'
expect_red "any file under a base directory that leads nowhere" references "assets/kit/missing.css"
proof_plant; guide 'Num projeto Python, `application/__init__.py` e `finance/http.py`. Aqui, `scripts/<nome>.py`, `scripts/*.cjs`.' 'Rode `scripts/hello.sh`. E scripts/hello.sh.'
expect_green "a path of somebody else's project, a placeholder and the end of a sentence pass"
proof_plant; guide 'Ver https://unpkg.com/react@18/umd/react.json, http://localhost:8080/api/spec.json e <https://example.com/a?file=docs/x.md>.' \
  'Ver "https://github.com/x/y/blob/main/docs/a%20b/c.md" e https://example.com/a_(b)/scripts/c@1/d.cjs.'
expect_green "nothing in an address is a path, whatever it holds"
proof_plant; guide '|https://example.com/a@1/b.json|scripts/missing.sh|'
expect_red "a path right after an address is still one" references "scripts/missing.sh"
proof_plant; echo '# see scripts/missing.sh' >> "$SKILL/scripts/hello.sh"
expect_red "a path in a shell comment that leads nowhere" references "scripts/hello.sh" "scripts/missing.sh"
proof_plant; echo '# see scripts/missing.cjs' > "$SKILL/scripts/a.py"
expect_red "a path in a python comment that leads nowhere" references "scripts/a.py" "scripts/missing.cjs"
for name in a.cjs a.js a.mjs; do
  proof_plant; echo '// see scripts/missing.cjs' > "$SKILL/scripts/$name"
  expect_red "a path in a comment of $name that leads nowhere" references "scripts/$name" "scripts/missing.cjs"
done
proof_plant; printf '// all of scripts/*.cjs\nconst a = "image/*"\nconst b = "out/result.json" // see out/log.json\n' > "$SKILL/scripts/a.js"
printf '"""See out/result.json."""\nx = 1  # see out/log.json\n' > "$SKILL/scripts/a.py"
echo '/* see out/result.json */' > "$SKILL/assets/a.css"
expect_green "what is not a comment line is not read, as the rule says"
proof_plant; echo '{"description": "see scripts/missing.cjs"}' > "$SKILL/assets/model.json"
expect_red "a path in a json string that leads nowhere" references "assets/model.json" "scripts/missing.cjs"

proof_plant; echo 'output/' > "$TREE/.gitignore"; mkdir "$SKILL/output"; echo '[a](missing.md)' > "$SKILL/output/draft.md"
expect_green "what an ignored draft says is not measured"
proof_plant; echo '*.draft.md' > "$TREE/.gitignore"; echo 1 > "$SKILL/references/a.draft.md"; guide '[a](a.draft.md)'
expect_red "a link to a file that git ignores" references "a.draft.md" "ignores"

# ── the index in Resources ────────────────────────────────────────────────────
proof_plant; echo 'Mais.' > "$SKILL/references/extra.md"
expect_red "a reference file that nothing cites" references "references/extra.md" "Resources"
proof_edit 's/^Um defeito por caso\.$/Leia `references\/extra.md`./'
expect_red "a reference file cited in another section" references "references/extra.md" "Resources"
proof_edit '$s/$/\n\n```\nreferences\/extra.md\n```\n\n<!--\nreferences\/extra.md\n-->/'
expect_red "a citation inside a fence or a comment of Resources" references "references/extra.md" "Resources"
proof_edit '$s/$/\n\n### Mais\n\n- `references\/extra.md`: quando faltar./'
expect_green "cited in Resources, even without a link, it passes"
proof_plant; mkdir "$SKILL/references/deep"; echo 1 > "$SKILL/references/deep/data.csv"
expect_red "a file below references/ that is not markdown" references "references/deep/data.csv" "Resources"
proof_plant; echo 'Mais.' > "$SKILL/references/guide.md.txt"; echo 'Mais.' > "$SKILL/references/de.md"
proof_edit '$s|$|\n- `assets/references/de.md`|'
mkdir "$SKILL/assets/references"; echo 1 > "$SKILL/assets/references/de.md"
expect_red "a citation of a longer path does not count for a shorter one" references "references/de.md"
expect_red "nor the shorter for the longer" references "references/guide.md.txt"
proof_plant; echo 1 > "$SKILL/references/a (b)+c.md"; echo 1 > "$SKILL/references/axmd"
proof_edit '$s|$|\n- [a](<references/a (b)+c.md>), references/a.md|'
expect_red "a dot in a name is only a dot" references "references/axmd is not cited"
rm "$SKILL/references/axmd"; echo 1 > "$SKILL/references/a.md"
expect_green "a name with a space and punctuation can be cited"
proof_plant; proof_edit '/^## Resources$/,$d'
expect_red "no Resources section to cite in" references "references/guide.md" "Resources"

proof_verdict
