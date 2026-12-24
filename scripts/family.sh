#!/usr/bin/env bash
# THE FAMILY LIBRARY -- sourced by every check family under `checks/`, never run.
#
# It holds the contract with the runner and the one reading of a skill that more
# than one family needs. A family defines `rules` (one line per rule) and then:
#
#   family_open "$@"        answer --describe, or put the real path of the skill in
#                           $SKILL and the name its directory is listed under in $NAME
#   red <problem> <fix>     one failure, on one line
#   family_verdict          exit 1 if anything was red, 0 otherwise
#
#   skill_files             the files that ARE the skill, relative to it, one per line
#   markdown <file>         the file line by line, each tagged with what it is
#   frontmatter_block       the lines between the two --- of SKILL.md
#   yaml_scalar <text>      read one YAML value into $VALUE, or say why it cannot be

# Lengths are counted in characters, and ranges like a-z mean exactly that.
export LC_ALL=C.UTF-8

FAILURES=0

family_open() {
  if [ "${1:-}" = "--describe" ]; then
    rules
    exit 0
  fi
  if [ $# -ne 1 ] || [ ! -d "$1" ]; then
    echo "usage: $(basename "$0") --describe | <skill-dir>" >&2
    exit 2
  fi
  { read -r SKILL; read -r NAME; } < <(cd "$1" && pwd -P && pwd)
  # shellcheck disable=SC2034 # read by the families
  NAME="${NAME##*/}"
}

red() {
  printf '%s -- fix: %s\n' "$1" "$2"
  FAILURES=$((FAILURES + 1))
}

family_verdict() {
  [ "$FAILURES" -eq 0 ] && exit 0
  exit 1
}

# What git ignores is a draft or a build product: it is never delivered, and the
# server never sees it, so it cannot be what turns a skill red here. A file not
# yet added counts, because the next commit is what the gate is asked about.
skill_files() {
  local file
  { git -C "$SKILL" -c core.quotePath=false ls-files --cached --others --exclude-standard 2>/dev/null \
    || find "$SKILL" ! -type d -printf '%P\n'; } | LC_ALL=C sort -u \
    | while IFS= read -r file; do
        if [ -e "$SKILL/$file" ] || [ -L "$SKILL/$file" ]; then printf '%s\n' "$file"; fi
      done
}

# Each line comes out as `<tag>:<line number>:<text>`:
#
#   M   frontmatter of SKILL.md       C   inside an HTML comment
#   F   a code fence and its inside   U   an underline that makes the line above a heading
#   1-6 a # heading; the text is its title, the #s gone
#   P   anything else
#   X   an extra line, not in the file: the fence opened here is broken
#
# A fence closes on the same character, at least as long as it opened, with
# nothing after it -- so a four-backtick block can show a three-backtick one.
markdown() {
  local is_skill_md=0
  [ "$1" != "$SKILL/SKILL.md" ] || is_skill_md=1
  awk -v is_skill_md="$is_skill_md" '
    function run(s, c,   n) { while (substr(s, n + 1, 1) == c) n++; return n + 0 }
    function emit(tag, text) { print tag ":" NR ":" text }
    { sub(/\r$/, "") }
    NR == 1 && is_skill_md && $0 == "---" { meta = 1; emit("M", $0); next }
    meta { emit("M", $0); if ($0 == "---") meta = 0; next }
    {
      bare = $0; sub(/^[ \t]+/, "", bare)
      mark = substr(bare, 1, 1)
      size = (mark == "`" || mark == "~") ? run(bare, mark) : 0
      info = substr(bare, size + 1)
      fence = size >= 3 && !(mark == "`" && index(info, "`"))
    }
    open_mark == "" && !comment && fence {
      open_mark = mark; open_size = size; open_at = NR; paragraph = 0; started = 0
      emit("F", $0); next
    }
    open_mark != "" {
      emit("F", $0)
      if (fence && mark == open_mark && size >= open_size) {
        if (info ~ /^[ \t]*$/) open_mark = ""
        else print "X:" open_at ":another fence opens at line " NR " before this one closes"
      }
      next
    }
    !comment && /^ ? ? ?<!--/ { comment = 1 }
    comment { emit("C", $0); if (index($0, "-->")) comment = 0; paragraph = 0; started = 0; next }
    /^ ? ? ?#+([ \t]|$)/ && run(bare, "#") <= 6 {
      level = run(bare, "#"); title = substr(bare, level + 1)
      sub(/[ \t]+#+[ \t]*$/, "", title); gsub(/^[ \t]+|[ \t]+$/, "", title)
      emit(level, title); paragraph = 0; started = 0; next
    }
    paragraph && /^ ? ? ?(=+|-+)[ \t]*$/ { emit("U", $0); paragraph = 0; started = 0; next }
    /^[ \t]*$/ { paragraph = 0; started = 0; emit("P", $0); next }
    !started { started = 1; paragraph = !/^ ? ? ?([-*+][ \t]|[0-9]+[.)][ \t]|>|[|])/ && !/^(    |\t)/ }
    { emit("P", $0) }
    END { if (open_mark != "") print "X:" open_at ":it never closes" }
  ' "$1"
}

frontmatter_block() {
  sed -n '2,/^---$/p' "$SKILL/SKILL.md" | sed '$d'
}

# One YAML value, the text after `field: `. There is no YAML parser on a bare
# machine, and `npx skills` uses a real one -- so this reads only one-line plain
# and quoted text, and refuses whatever a parser would read differently from what
# is typed. On success: $VALUE is the text, $QUOTED is 1 if it was in quotes and
# $COMMENT is 1 if a comment followed it. On refusal: returns 1, reason in $WHY.
# shellcheck disable=SC2034 # the three are read by the families
yaml_scalar() {
  local raw="$1" tail='( +#.*| *)$'
  local double='^"(([^"\\]|\\["\\])*)"'"$tail" single="^'(([^']|'')*)'$tail"
  VALUE="" QUOTED=0 COMMENT=0 WHY=""
  raw="${raw#"${raw%%[! ]*}"}"
  case "$raw" in
    '"'*)
      if ! [[ $raw =~ $double ]]; then
        WHY='the double quotes do not hold the whole value, or hold an escape other than \" and \\'
        return 1
      fi
      QUOTED=1 VALUE="${BASH_REMATCH[1]}"
      VALUE="${VALUE//\\\"/\"}"; VALUE="${VALUE//\\\\/\\}"
      [ -z "${BASH_REMATCH[3]// /}" ] || COMMENT=1
      return 0 ;;
    "'"*)
      if ! [[ $raw =~ $single ]]; then
        WHY="the single quotes do not hold the whole value (a quote inside them is written '')"
        return 1
      fi
      QUOTED=1 VALUE="${BASH_REMATCH[1]//\'\'/\'}"
      [ -z "${BASH_REMATCH[3]// /}" ] || COMMENT=1
      return 0 ;;
    '#'*) COMMENT=1; return 0 ;;
  esac
  VALUE="${raw%%" #"*}"
  [ "$VALUE" = "$raw" ] || COMMENT=1
  VALUE="${VALUE%"${VALUE##*[! ]}"}"
  if [[ $VALUE == *": "* || $VALUE == *: ]]; then
    WHY="YAML reads the ': ' in it as another field"
  elif [[ $VALUE =~ ^([][{},\&*!|\>%@\`]|[-?]( |$)) ]]; then
    WHY="YAML gives its first character, '${VALUE:0:1}', a meaning of its own"
  elif [[ $VALUE =~ ^[-+.]?[0-9][-+0-9_.:]*([eE][-+]?[0-9]+)?$ || $VALUE =~ ^0[xob][0-9a-fA-F]+$ \
    || ${VALUE,,} =~ ^(~|null|true|false|yes|no|on|off|y|n|[-+]?\.inf|\.nan)$ ]]; then
    WHY="YAML does not read '$VALUE' as text"
  fi
  [ -z "$WHY" ]
}
