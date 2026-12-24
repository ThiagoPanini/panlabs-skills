#!/usr/bin/env bash
# THE PRESENCE FAMILY -- SKILL.md is the file an agent reads to decide whether a
# skill applies. A directory without one is not a skill, and every other family
# opens this same file.
set -uo pipefail
source "${BASH_SOURCE[0]%/*}/../family.sh"

rules() {
  echo "every directory under skills/ has a SKILL.md at its root"
}

family_open "$@"

if [ ! -e "$SKILL/SKILL.md" ]; then
  red "there is no SKILL.md at the root of the skill" "write one, or delete the directory if it is what is left of a removed skill"
elif [ ! -f "$SKILL/SKILL.md" ]; then
  red "SKILL.md is not a regular file" "replace it with a file"
fi

family_verdict
