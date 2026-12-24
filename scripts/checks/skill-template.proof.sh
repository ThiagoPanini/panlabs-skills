#!/usr/bin/env bash
# THE PROOF that the template of `panlabs-skill-builder` is in the standard. The
# template and the families state the same rules in two places, and this is what
# keeps the two from drifting: the real template, filled with the least that can
# be written, has to pass every family.
#
# A placeholder is <text between angle brackets, on one line>. Only three of them
# have to agree with something else in the skill, so only those are named here;
# rewording any other one is not a defect.
set -uo pipefail
source "${BASH_SOURCE[0]%/*}/../proof.sh"

TEMPLATE="${BASH_SOURCE[0]%/*}/../../skills/panlabs-skill-builder/assets/skill-template.md"

proof_begin "the skill template"

proof_plant
cat "$TEMPLATE" > "$SKILL/SKILL.md"
proof_edit 's/<nome-da-skill>/demo/g'
proof_edit 's/<Nome Legível>/Demo Skill/g'
proof_edit 's/<arquivo>/guide/g'
proof_edit 's/<[^<>]+>/texto/g'

left="$(grep -n '[<>]' "$SKILL/SKILL.md")"
proof_case "$((${#left} > 0))" "every placeholder can be filled" "no angle bracket left" "$left"
expect_green "the filled template passes every family"

proof_verdict
