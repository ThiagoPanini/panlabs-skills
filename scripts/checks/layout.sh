#!/usr/bin/env bash
# THE LAYOUT FAMILY -- the root of every skill is the same, so nobody has to
# learn a skill before finding its code. Inside the three directories the
# organization is free. Drafts and build products that git ignores do not count.
set -uo pipefail
source "${BASH_SOURCE[0]%/*}/../family.sh"

rules() {
  echo "the root of a skill holds only SKILL.md, references/, assets/, scripts/ and, if there is one, a license file (LICENSE, LICENSE.md or LICENSE.txt)"
}

family_open "$@"

while IFS= read -r entry; do
  case "$entry" in
    SKILL.md | LICENSE | LICENSE.md | LICENSE.txt | references/ | assets/ | scripts/) ;;
    references | assets | scripts)
      red "$entry is not a directory" "make it a directory, or remove it" ;;
    *)
      red "$entry is at the root of the skill" "move it under references/ (markdown to read), assets/ (what is copied or read as data) or scripts/ (code), or remove it" ;;
  esac
done < <(skill_files | sed 's|/.*|/|' | sort -u)

family_verdict
