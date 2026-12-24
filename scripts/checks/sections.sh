#!/usr/bin/env bash
# THE SECTIONS FAMILY -- the body of every SKILL.md has the same shape, so that
# whoever uses a skill finds the start and the steps without reading all of it.
#
# Headings are read as Markdown reads them: one inside a code fence or an HTML
# comment is not a heading, and text underlined with --- or === is one, which is
# why the underline is refused -- it would be a section the eye misses.
set -uo pipefail
source "${BASH_SOURCE[0]%/*}/../family.sh"

SECTIONS=("Purpose" "When to Use" "Quick Start" "Instructions" "Examples" "Best Practices" "Resources")
printf -v ORDER '%s, ' "${SECTIONS[@]}"
ORDER="${ORDER%, }"

rules() {
  cat <<RULES
the first heading of SKILL.md is its only '#', and its title is metadata.display_name
the '##' sections are exactly these, in this order, each with content: $ORDER
Instructions is divided into '### 1. <name>', '### 2. <name>', numbered in sequence
Examples is divided into '### Example 1 - <title>', '### Example 2 - <title>', numbered in sequence
RULES
}

family_open "$@"

if [ ! -f "$SKILL/SKILL.md" ]; then
  red "there is no SKILL.md to read sections from" "create SKILL.md at the root of the skill"
  family_verdict
fi

display_name=""
raw="$(frontmatter_block | sed -n 's/^  display_name: //p')"
[ -z "$raw" ] || ! yaml_scalar "$raw" || display_name="$VALUE"
[ -n "$display_name" ] || red "the title has no metadata.display_name to be compared with" "write a readable display_name in the frontmatter"

declare -A seen=() filled=() steps=([Instructions]=0 [Examples]=0)
title="" section="" last=-1 ordered=1 headings=0

heading_1() { # heading_1 <text>
  if [ "$headings" -eq 1 ]; then
    title="$1"
    [ -z "$display_name" ] || [ "$title" = "$display_name" ] \
      || red "the title is '# $title', and metadata.display_name is '$display_name'" "make the two equal"
  elif [ "$1" = "$display_name" ] && [ -z "$title" ]; then
    title="$1"
    red "the title '# $1' is not the first heading" "move it to the top of the body"
  else
    red "'# $1' is a second top heading" "keep only the title as '#'; use '###' or lower inside a section"
  fi
}

heading_2() { # heading_2 <text>
  local i
  section="$1"
  for i in "${!SECTIONS[@]}"; do
    [ "${SECTIONS[$i]}" = "$1" ] || continue
    if [ -n "${seen[$1]:-}" ]; then
      red "'## $1' is written twice" "merge the two"
    elif [ "$i" -gt "$last" ]; then
      last="$i"
    elif [ "$ordered" -eq 1 ]; then
      ordered=0
      red "'## $1' is out of order: it comes after '## ${SECTIONS[$last]}'" "keep this order: $ORDER"
    fi
    seen[$1]=1
    return
  done
  red "'## $1' is not a section of the standard" "move its content into a section of the standard, under a '###' if it needs a title"
}

heading_3() { # heading_3 <text>
  local prefix
  case "$section" in
    Instructions) prefix="$((steps[Instructions] + 1)). " ;;
    Examples) prefix="Example $((steps[Examples] + 1)) - " ;;
    *) return ;;
  esac
  steps[$section]=$((steps[$section] + 1))
  [[ $1 == "$prefix"?* ]] || red "'### $1' in $section is not numbered in sequence" "write it as '### $prefix<title>'"
}

while IFS= read -r row; do
  tag="${row%%:*}" row="${row#*:}"
  at="${row%%:*}" text="${row#*:}"
  case "$tag" in
    [1-6]) headings=$((headings + 1)) ;;&
    1) section="" heading_1 "$text" ;;
    2) heading_2 "$text" ;;
    3) heading_3 "$text" ;;
    U) red "line $at of SKILL.md underlines the text above it, which makes it a heading" "write a heading with #, or leave a blank line before the rule" ;;
    P | F) [ -z "$section" ] || [ -z "${text//[[:space:]]/}" ] || filled[$section]=1 ;;
  esac
done < <(markdown "$SKILL/SKILL.md")

[ -n "$title" ] || red "SKILL.md has no title" "make '# ${display_name:-<display_name>}' the first heading"
missing=""
for name in "${SECTIONS[@]}"; do
  if [ -z "${seen[$name]:-}" ]; then
    missing+=", '## $name'"
  elif [ -z "${filled[$name]:-}" ]; then
    red "'## $name' is empty" "write at least one true sentence in it"
  fi
done
[ -z "$missing" ] || red "missing from SKILL.md: ${missing#, }" "add what is missing; the order is: $ORDER"
[ -z "${seen[Instructions]:-}" ] || [ "${steps[Instructions]}" -gt 0 ] \
  || red "Instructions has no numbered step" "divide it into '### 1. <name>', '### 2. <name>'"
[ -z "${seen[Examples]:-}" ] || [ "${steps[Examples]}" -gt 0 ] \
  || red "Examples has no titled example" "divide it into '### Example 1 - <title>', '### Example 2 - <title>'"

family_verdict
