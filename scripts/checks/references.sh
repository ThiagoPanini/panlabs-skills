#!/usr/bin/env bash
# THE REFERENCES FAMILY -- whoever installs a skill gets its directory and nothing
# beside it, and no tool rewrites a path when a file moves. So every reference is
# followed, and every file meant to be read is demanded in the index.
#
# TWO KINDS OF REFERENCE, TWO RULES.
#
#   A LINK is a promise that the reader can follow: `[text](target)`, an image, or
#   a `[ref]: target`. It resolves from its own file and stays inside the skill.
#
#   A PATH IN THE TEXT -- prose, a comment line, a JSON file -- is a name: a file
#   with an extension under references/, assets/ or scripts/, or anything with a
#   `/` ending in .cjs, .sh, .json or .md. It has to exist, but it may start at its
#   own file or at the root of the skill. A .py elsewhere is left alone: a skill
#   about Python names files of projects that are not here.
#
# The two commands of the gate are the only files of the repository a text may
# name, because the skill that writes skills has to say how to run them.
#
# A fence shows syntax, so nothing in one is followed; inline code is not a link,
# but a path in it counts. A name that starts with a dot, like `.aws/config.json`,
# is of the project the skill works on, not of the skill.
#
# There is no parser of code here: a comment line is one that starts as a comment.
# A comment after code, a Python docstring, CSS and HTML are not read.
set -uo pipefail
source "${BASH_SOURCE[0]%/*}/../family.sh"

rules() {
  cat <<'RULES'
every relative link in a markdown of the skill leads to a file or directory inside the skill
every path named in a markdown, in a .json or in a comment line of a .sh, .py, .cjs, .js or .mjs exists, starting at its own file or at the root of the skill; the only exceptions are what a skill for this repository has to name: scripts/check-skills.sh, scripts/check-skills.proof.sh and docs/delivery.md
what counts as such a path is a name with a / that ends in .cjs, .sh, .json or .md, or that has any extension and is under references/, assets/ or scripts/; never what is in a code fence or in a URL, nor a name that starts with / or with a hidden directory
every symlink of the skill leads to something inside it
every file under references/ is cited, by its path from the root of the skill, in the Resources section of SKILL.md
RULES
}

family_open "$@"

declare -A IS_FILE=() IS_DIR=()
MARKDOWNS=() OTHERS=() REFERENCES=()
while IFS= read -r file; do
  IS_FILE[$file]=1
  dir="$file"
  while [[ $dir == */* ]]; do dir="${dir%/*}"; IS_DIR[$dir]=1; done
  case "$file" in references/*) REFERENCES+=("$file") ;; esac
  if [ -L "$SKILL/$file" ]; then
    case "$(realpath -m -- "$SKILL/$file")" in
      "$SKILL"/*) [ -e "$SKILL/$file" ] || red "$file is a symlink that leads nowhere" "correct it, or remove it" ;;
      *) red "$file is a symlink that leads outside the skill" "replace it with the file itself" ;;
    esac
  fi
  [ -f "$SKILL/$file" ] || continue
  case "$file" in
    *.md) MARKDOWNS+=("$file") ;;
    *.sh | *.py | *.cjs | *.js | *.mjs | *.json) OTHERS+=("$SKILL/$file") ;;
  esac
done < <(skill_files)

# Where <path>, written in <file>, lands: relative to the root of the skill, with
# a leading .. if it leaves. Lexical, so a path to nothing still lands somewhere.
land() { # land <file or ""> <path> -> $LANDED
  local part parts from="" out=()
  [[ $1 != */* ]] || from="${1%/*}"
  IFS=/ read -ra parts <<< "$from/$2"
  for part in "${parts[@]}"; do
    case "$part" in
      '' | .) ;;
      ..) if [ "${#out[@]}" -gt 0 ] && [ "${out[-1]}" != .. ]; then unset 'out[-1]'; else out+=(..); fi ;;
      *) out+=("$part") ;;
    esac
  done
  local IFS=/
  LANDED="${out[*]}"
}

delivered() { [ -z "$1" ] || [ -n "${IS_FILE[$1]:-}" ] || [ -n "${IS_DIR[$1]:-}" ]; }

# ── every reference, as `<link|path>\t<file>\t<target>` ───────────────────────
searchable() { # the text a reference can be in, as `<file>\t<line>`
  local file
  for file in "${MARKDOWNS[@]}"; do
    markdown "$SKILL/$file" | awk -v file="$file" '/^[^FX]:/ { sub(/^.:[0-9]+:/, ""); print file "\t" $0 }'
  done
  [ "${#OTHERS[@]}" -eq 0 ] || awk -v skip="$((${#SKILL} + 1))" '
    FNR == 1 { file = substr(FILENAME, skip + 1); type = file; sub(/.*\./, "", type); block = 0 }
    type == "json" { print file "\t" $0; next }
    type !~ /^[cm]?js$/ { if (/^[ \t]*#/) print file "\t" $0; next }
    /^[ \t]*\/\*/ { block = 1 }
    block || /^[ \t]*\/\// { print file "\t" $0 }
    index($0, "*/") { block = 0 }
  ' "${OTHERS[@]}"
}

references() {
  searchable | awk -F '\t' '
    function link(target) {
      sub(/^[ \t]+/, "", target)
      if (target ~ /^</) { sub(/^</, "", target); sub(/>.*/, "", target) } else sub(/[ \t].*/, "", target)
      sub(/#.*/, "", target)
      if (target != "" && target !~ /^([A-Za-z][A-Za-z0-9+.-]*:|\/)/) print "link\t" file "\t" target
    }
    {
      file = $1; text = substr($0, length(file) + 2)
      if (file ~ /\.md$/) {
        prose = text
        gsub(/`[^`]*`/, "", prose)
        if (prose ~ /^ ? ? ?\[[^]^][^]]*\]:[ \t]*[^ \t]+([ \t]+["\047(].*)?[ \t]*$/) {
          sub(/^[^]]*\]:/, "", prose); link(prose); next
        }
        while (match(prose, /\]\((<[^>]*>)?[^)]*\)/)) {
          link(substr(prose, RSTART + 2, RLENGTH - 3)); prose = substr(prose, RSTART + RLENGTH)
        }
        gsub(/\[[^]]*\]\((<[^>]*>)?[^)]*\)/, "", text)
      }
      gsub(/[A-Za-z][A-Za-z0-9+.-]*:\/\/[^ \t<>"`|\047]*/, " ", text)
      while (match(text, /[A-Za-z0-9_.\/-]+/)) {
        target = substr(text, RSTART, RLENGTH); text = substr(text, RSTART + RLENGTH)
        sub(/[.\/-]+$/, "", target)
        if (target !~ /.\// || target ~ /^(\/|\.[A-Za-z])/ || target !~ /\.[A-Za-z0-9]+$/) continue
        if (target ~ /\.(cjs|sh|json|md)$/ || target ~ /^(\.\.?\/)*(references|assets|scripts)\//)
          print "path\t" file "\t" target
      }
    }
  ' | LC_ALL=C sort -u
}

while IFS=$'\t' read -r kind file target; do
  # A link is an address, so a space in it is written %20.
  [[ $kind != link || ! $target =~ %[0-9A-Fa-f]{2} ]] || printf -v target '%b' "${target//%/\\x}"
  land "$file" "$target"
  delivered "$LANDED" && continue
  if [ "$kind" = link ]; then
    if [[ $LANDED == ..* ]]; then
      red "$file links to $target, which is outside the skill" "whoever installs the skill gets only its directory: bring the file in, or name its path in inline code instead of a link"
    elif [ -e "$SKILL/$LANDED" ]; then
      red "$file links to $target, which exists only on this machine: git ignores it, or it is an empty directory" "add it to git, or remove the link"
    else
      red "$file links to $target, which does not exist" "correct the target; a link starts at the directory of its own file"
    fi
    continue
  fi
  land "" "$target"
  delivered "$LANDED" && continue
  case "$LANDED" in scripts/check-skills.sh | scripts/check-skills.proof.sh | docs/delivery.md) continue ;; esac
  red "$file names $target, which leads nowhere in the skill" "correct the path; it may start at $file or at the root of the skill, because whoever installs gets only the skill; an invented path goes in a fence or takes a <placeholder>"
done < <(references)

# ── the index ─────────────────────────────────────────────────────────────────
if [ "${#REFERENCES[@]}" -gt 0 ]; then
  resources=""
  [ ! -f "$SKILL/SKILL.md" ] || resources="$(markdown "$SKILL/SKILL.md" \
    | awk '/^[12]:/ { on = ($0 ~ /^2:[0-9]+:Resources$/) } on && /^[P3-6]:/ { sub(/^.:[0-9]+:/, ""); print }')"
  for file in "${REFERENCES[@]}"; do
    cited="$(sed 's/[][\\.*^$+?(){}|]/\\&/g' <<< "$file")"
    grep -qE "(^|[^A-Za-z0-9_./-])(\./)?$cited($|[^A-Za-z0-9_./-]|\.($|[^A-Za-z0-9]))" <<< "$resources" \
      || red "$file is not cited in the Resources section of SKILL.md" "add a line there with \`$file\` and when to read it, or remove the file"
  done
fi

family_verdict
