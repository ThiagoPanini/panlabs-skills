#!/usr/bin/env bash
# THE FRONTMATTER FAMILY -- SKILL.md opens with the schema of this house: these
# fields, in this order, and no other.
#
# WHAT IS READ AS YAML. Only what the schema needs: one `field: value` per line,
# metadata indented by two spaces, text plain or quoted, an inline list for the
# keywords, comments. Everything else is red, valid YAML or not, because this
# reader could then disagree with the parser that `npx skills` runs. In
# `description` and `compatibility` a bare ' #' is red too: YAML would cut the
# sentence there, and nothing tells a comment from a sentence that mentions #12.
set -uo pipefail
source "${BASH_SOURCE[0]%/*}/../family.sh"

# The schema, each field as it is meant to be written.
SCHEMA='name: <the name of the directory>
disable-model-invocation: false
license: MIT
compatibility: <one sentence with the runtimes it requires, or saying there are none>
description: <what it does and when to use it>
metadata:
  version: "1.0.0"
  author: paninit_itau
  visibility: public
  scope: global
  display_name: <Readable Name In Capital Case>
  keywords: [<lower case>, <words>]
  language: pt-BR'

# ── the schema as a table: the fields in order, and the line that writes each ──
FIELDS=() TOP="" NESTED="" parent=""
declare -A PLACE=() LINE=() MEANT=()
while IFS= read -r line; do
  field="${line%%:*}"
  case "$field" in
    ' '*) NESTED+=", ${field#  }" field="$parent.${field#  }" ;;
    *) TOP+=", $field" parent="$field" ;;
  esac
  PLACE[$field]="${#FIELDS[@]}" LINE[$field]="${line#  }" MEANT[$field]="${line#*: }"
  FIELDS+=("$field")
done <<< "$SCHEMA"

declare -A MAX=([name]=64 [compatibility]=500 [description]=1024) # in characters

# The lists of fields, the constants and the limits come from SCHEMA and MAX, so that
# what --list prints is what is enforced.
rules() {
  cat <<RULES
SKILL.md opens with a frontmatter between two --- lines, one 'field: value' per line, quoted where YAML would read the bare text differently
the fields are exactly these, in this order: ${TOP#, }
the metadata fields are exactly these, in this order: ${NESTED#, }
name is the name of the directory: a-z, 0-9 and hyphen, at most ${MAX[name]} characters
disable-model-invocation is true or false
license is ${MEANT[license]}; metadata has author ${MEANT[metadata.author]}, visibility ${MEANT[metadata.visibility]}, scope ${MEANT[metadata.scope]}, language ${MEANT[metadata.language]}
compatibility is not empty and has at most ${MAX[compatibility]} characters
description is not empty and has at most ${MAX[description]} characters
metadata.version is a quoted X.Y.Z
metadata.display_name is in Capital Case
metadata.keywords is an inline list, in lower case
RULES
}

family_open "$@"
TARGET="$SKILL/SKILL.md"

if [ ! -f "$TARGET" ]; then
  red "there is no SKILL.md to read a frontmatter from" "create SKILL.md at the root of the skill"
  family_verdict
fi
if [ "$(head -n 1 "$TARGET" | tr -d '\0')" != "---" ]; then
  red "SKILL.md does not open with a frontmatter" "make its first line exactly ---, without a byte order mark before it or a Windows line ending after it"
  family_verdict
fi
if [ "$(grep -cx -- --- "$TARGET")" -lt 2 ]; then
  red "the frontmatter does not close" "add a line that is exactly --- after the last metadata field"
  family_verdict
fi

# ── one value at a time ───────────────────────────────────────────────────────
read_text() { # read_text <field> <raw> -> $VALUE, or red
  if ! yaml_scalar "$2"; then
    red "$1 cannot be read as typed: $WHY" "keep it on one line and quote it, as in ${1#metadata.}: \"...\""
    return 1
  fi
  if [ -z "${VALUE// /}" ]; then
    red "$1 is empty" "write '${LINE[$1]}'"
    return 1
  fi
}

at_most() { # at_most <field>
  [ "${#VALUE}" -le "${MAX[$1]}" ] || red "$1 has ${#VALUE} characters, and the limit is ${MAX[$1]}" "shorten it to ${MAX[$1]} characters"
}

sentence() { # sentence <field> <raw>
  read_text "$1" "$2" || return
  if [ "$QUOTED" -eq 0 ] && [ "$COMMENT" -eq 1 ]; then
    red "$1 has a bare ' #', and YAML drops everything from there on as a comment" "quote the whole sentence; a real comment goes after the closing quote"
    return
  fi
  at_most "$1"
}

keywords() { # keywords <raw>
  local rest="${1#"${1%%[! ]*}"}" word mark
  local item='^ *("([^"\\]|\\["\\])*"|'"'([^']|'')*'"'|[^]["'"'"'{},]+)( *)([],])(.*)$'
  local fix="write an inline list such as [draw.io, \"ci/cd: deploy\"], quoting a word that has punctuation"
  if [ "${rest:0:1}" != "[" ]; then
    red "metadata.keywords is not an inline list" "$fix"
    return
  fi
  rest="${rest:1}" mark=","
  while [ "$mark" = "," ]; do
    if ! [[ $rest =~ $item ]]; then
      red "metadata.keywords has an empty or unreadable item at '$rest'" "$fix"
      return
    fi
    word="${BASH_REMATCH[1]}" mark="${BASH_REMATCH[5]}" rest="${BASH_REMATCH[6]}"
    if ! yaml_scalar "$word" || [ -z "$VALUE" ] || [ "$COMMENT" -eq 1 ]; then
      red "metadata.keywords has an item that is not plain text: '$word'${WHY:+ ($WHY)}" "$fix"
      return
    fi
    [ "$VALUE" = "${VALUE,,}" ] || red "metadata.keywords has '$VALUE'" "write it in lower case: ${VALUE,,}"
  done
  [[ $rest =~ ^(\ +#.*|\ *)$ ]] || red "metadata.keywords has '$rest' after the list" "$fix"
}

check() { # check <field> <raw>
  local expected="${MEANT[$1]}"
  case "$1" in
    metadata)
      yaml_scalar "$2" && [ -z "$VALUE" ] && [ "$QUOTED" -eq 0 ] && return
      red "metadata has a value on its own line" "leave 'metadata:' alone and write its fields below it, indented by two spaces" ;;
    name)
      read_text "$1" "$2" || return
      [[ $VALUE =~ ^[a-z0-9-]+$ ]] || red "name '$VALUE' has more than a-z, 0-9 and hyphen" "rename the directory and the field"
      at_most "$1"
      [ "$VALUE" = "$NAME" ] || red "name '$VALUE' is not the name of the directory" "write 'name: $NAME', or rename the directory" ;;
    disable-model-invocation)
      yaml_scalar "$2"
      [[ $QUOTED -eq 0 && ( $VALUE == true || $VALUE == false ) ]] \
        || red "disable-model-invocation is not true or false" "write false, or true in a skill that is only called by name, without quotes" ;;
    compatibility | description) sentence "$1" "$2" ;;
    metadata.version)
      yaml_scalar "$2"
      [[ $QUOTED -eq 1 && $VALUE =~ ^(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*)){2}$ ]] \
        || red "metadata.version is not a quoted X.Y.Z" "write three numbers in quotes, as in version: \"1.0.0\"" ;;
    metadata.display_name)
      read_text "$1" "$2" || return
      [[ ! $VALUE =~ (^|\ )[[:lower:]] ]] || red "metadata.display_name '$VALUE' is not in Capital Case" "start every word with a capital" ;;
    metadata.keywords) keywords "$2" ;;
    *)
      read_text "$1" "$2" || return
      [ "$VALUE" = "$expected" ] || red "$1 is '$VALUE', and it is '$expected' in every skill" "write '${1#metadata.}: $expected'" ;;
  esac
}

# ── the sweep ─────────────────────────────────────────────────────────────────
declare -A seen=()
parent="" last=-1 ordered=1 at=1
while IFS= read -r line; do
  at=$((at + 1))
  if [[ $line == *[[:cntrl:]]* ]]; then
    red "line $at of SKILL.md has a tab or another control character" "indent with spaces and save the file with LF line endings"
    continue
  fi
  [[ $line =~ ^\ *(#.*)?$ ]] && continue
  if [[ $line =~ ^([A-Za-z0-9_-]+):(\ .*)?$ ]]; then
    field="${BASH_REMATCH[1]}" raw="${BASH_REMATCH[2]}" parent="$field"
  elif [[ $parent == metadata && $line =~ ^\ \ ([A-Za-z0-9_-]+):(\ .*)?$ ]]; then
    field="metadata.${BASH_REMATCH[1]}" raw="${BASH_REMATCH[2]}"
  else
    red "line $at of SKILL.md is not a 'field: value'" "keep each value on one line, quoted if it needs to be, and indent only the metadata fields, by exactly two spaces"
    continue
  fi
  place="${PLACE[$field]:-}"
  if [ -z "$place" ]; then
    red "field '$field' is not in the schema" "remove it; the fields are: ${FIELDS[*]}"
    continue
  fi
  if [ -n "${seen[$field]:-}" ]; then
    red "field '$field' is written twice" "keep one"
    continue
  fi
  seen[$field]=1
  if [ "$place" -gt "$last" ]; then
    last="$place"
  elif [ "$ordered" -eq 1 ]; then
    ordered=0
    red "field '$field' is out of order: it comes after '${FIELDS[$last]}'" "keep this order: ${FIELDS[*]}"
  fi
  check "$field" "$raw"
done < <(frontmatter_block)

for field in "${FIELDS[@]}"; do
  [ -n "${seen[$field]:-}" ] || red "field '$field' is missing" "add the line '${LINE[$field]}'"
done

family_verdict
