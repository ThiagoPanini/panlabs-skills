#!/usr/bin/env bash
# THE PROOF that `skill-md-present.sh` can go red. The rule is one `[ -f ]`, which
# is the easiest kind to write inside out and never notice.
set -uo pipefail
source "${BASH_SOURCE[0]%/*}/../proof.sh"

proof_begin skill-md-present

proof_plant
expect_green "a skill with a SKILL.md passes"

rm "$SKILL/SKILL.md"
expect_red "no SKILL.md" skill-md-present "no SKILL.md"
echo "text" > "$SKILL/references/SKILL.md"
expect_red "a SKILL.md one level down does not count" skill-md-present "no SKILL.md"
mkdir "$SKILL/SKILL.md"
expect_red "a directory named SKILL.md" skill-md-present "not a regular file"

proof_verdict
