#!/usr/bin/env bash
# THE GATE -- one command says whether every skill is in the standard. The same
# one runs on the server.
#
#   scripts/check-skills.sh          every check family over every skill
#   scripts/check-skills.sh --list   the rules in force
#
# Exit 0 when every skill clears every family, non-zero otherwise. There is no
# warning: a rule not worth failing on is not a check.
#
# Nothing is registered. A skill is every directory under `skills/`, and a family
# is every executable `checks/<family>.sh`, with two verbs:
#
#   <family> --describe     one line per rule it enforces; exit 0
#   <family> <skill-dir>    one line per failure, `<problem> -- fix: <fix>`; exit 1
#                           if any, and exit 0 in silence if none
#
# One rule is of the runner, because it is about what a family is given to read: a
# symlink under `skills/` is red, and nothing is measured through it.
#
# `family.sh` is the library families share. `<family>.proof.sh` is the proof of
# a family, run by `check-skills.proof.sh`. Needs bash 4.3, git and the GNU tools.
set -uo pipefail

# With CDPATH, cd prints where it went, or goes to a namesake somewhere else.
unset CDPATH
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILLS_DIR="${HERE%/*}/skills"
FAMILIES_DIR="$HERE/checks"

plural() { # plural <count> <singular> <plural>
  if [ "$1" -eq 1 ]; then printf '%d %s' "$1" "$2"; else printf '%d %s' "$1" "$3"; fi
}

NOT_EXECUTABLE="it is not executable, so its rules were not applied -- fix: chmod +x"

FAMILIES=() SKILLS=()
for path in "$FAMILIES_DIR"/*.sh; do
  [ -e "$path" ] || continue
  case "$path" in *.proof.sh) ;; *) FAMILIES+=("$path") ;; esac
done
for path in "$SKILLS_DIR"/* "$SKILLS_DIR"/.[!.]*; do
  if [ -d "$path" ] || [ -L "$path" ]; then SKILLS+=("$path"); fi
done

# ── --list . straight from the families, so it cannot drift from them ─────────
if [ "${1:-}" = "--list" ]; then
  printf '==== check-skills . the rules in force ====\n\n'
  if [ "${#FAMILIES[@]}" -eq 0 ]; then
    echo "NO RULES - no check family in $FAMILIES_DIR -- fix: restore scripts/checks/"
    exit 1
  fi
  printf -- '-- symlink\n   . no entry of skills/ is a symlink\n'
  rules=1 broken=0
  for family in "${FAMILIES[@]}"; do
    name="${family##*/}"
    printf -- '-- %s\n' "${name%.sh}"
    if [ ! -x "$family" ]; then
      printf '   x %s\n' "$NOT_EXECUTABLE"
      broken=$((broken + 1))
      continue
    fi
    if ! said="$("$family" --describe 2>&1)"; then
      printf '   x it could not state its rules -- fix: run scripts/checks/%s --describe and correct what it reports\n' "$name"
      broken=$((broken + 1))
      continue
    fi
    while IFS= read -r rule; do
      rules=$((rules + 1))
      printf '   . %s\n' "$rule"
    done <<< "$said"
  done
  printf '\n%s, %s.\n' "$(plural "${#FAMILIES[@]}" family families)" "$(plural "$rules" rule rules)"
  [ "$broken" -eq 0 ]
  exit
fi

if [ $# -gt 0 ]; then
  echo "usage: ${0##*/} [--list]" >&2
  exit 2
fi

# ── the run ───────────────────────────────────────────────────────────────────
printf '==== check-skills . %s x %s ====\n\n' \
  "$(plural "${#SKILLS[@]}" skill skills)" "$(plural "${#FAMILIES[@]}" family families)"

# A gate that finds nothing to measure and says green is worse than no gate.
if [ "${#SKILLS[@]}" -eq 0 ]; then
  echo "NOTHING MEASURED - no skill in $SKILLS_DIR -- fix: run the gate of a complete checkout"
  exit 1
fi
if [ "${#FAMILIES[@]}" -eq 0 ]; then
  echo "NOTHING MEASURED - no check family in $FAMILIES_DIR -- fix: restore scripts/checks/"
  exit 1
fi

failures=0 skills_red=0
for skill in "${SKILLS[@]}"; do
  printf -- '-- %s\n' "${skill##*/}"
  if [ -L "$skill" ]; then
    printf '   x symlink\n       | skills/%s is a symlink, and what it leads to is not delivered -- fix: replace it with the directory itself, or remove it\n' "${skill##*/}"
    failures=$((failures + 1)) skills_red=$((skills_red + 1))
    continue
  fi
  before="$failures"
  for family in "${FAMILIES[@]}"; do
    name="${family##*/}"
    if [ -x "$family" ]; then
      said="$("$family" "$skill" 2>&1)"
      code=$?
      if [ "$code" -eq 0 ] && [ -z "$said" ]; then
        printf '   . %s\n' "${name%.sh}"
        continue
      fi
      # A green says nothing and a red says the fix. Anything else is the family
      # that broke, not the skill -- and an unknown verdict is not a green.
      [ "$code" -eq 1 ] && [[ $said == *" -- fix: "* ]] \
        || said="the family itself broke (exit $code), so its verdict is unknown -- fix: correct scripts/checks/$name, which said:"$'\n'"$said"
    else
      said="$NOT_EXECUTABLE scripts/checks/$name"
    fi
    printf '   x %s\n' "${name%.sh}"
    while IFS= read -r line; do
      printf '       | %s\n' "$line"
    done <<< "$said"
    failures=$((failures + 1))
  done
  [ "$failures" -eq "$before" ] || skills_red=$((skills_red + 1))
done

echo
if [ "$failures" -ne 0 ]; then
  printf 'SKILLS RED - %s across %s.\n' "$(plural "$failures" failure failures)" "$(plural "$skills_red" skill skills)"
  exit 1
fi
printf 'skills green - %s, %s, no failure.\n' \
  "$(plural "${#SKILLS[@]}" skill skills)" "$(plural "$((${#SKILLS[@]} * ${#FAMILIES[@]}))" check checks)"
