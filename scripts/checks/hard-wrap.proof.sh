#!/usr/bin/env bash
# THE PROOF that `hard-wrap.sh` can go red (#344).
#
#   scripts/checks/hard-wrap.proof.sh
#
# The real tree has had no hard wrap since before this family existed, so the tree alone
# would show it green forever even if it measured nothing. Every case below plants one shape
# of the defect and demands the red; the controls plant everything that is NOT a hard wrap --
# fences, tables, front matter, HTML, nested items, a deliberate break, vendored text -- and
# demand the green, which is what stops "red on any multi-line file" from passing.
set -uo pipefail

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/../proof.sh"

CHECK="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/hard-wrap.sh"
[ -x "$CHECK" ] || { echo "x check not found or not executable: $CHECK"; exit 2; }

proof_begin "the proof . hard-wrap goes red on a paragraph written across lines"
proof_bench

skill() { # skill <name> -- a skill dir with a valid SKILL.md, the body read from stdin
  mkdir -p "$PROOF_BENCH/$1"
  { printf -- '---\nname: %s\ndescription: a test skill\n  that wraps inside the front matter\n---\n\n' "$1"; cat; } > "$PROOF_BENCH/$1/SKILL.md"
}

# ── 1 . THE CONTROL: everything that is not a hard wrap ─────────────────────────
skill healthy <<'EOF'
# A heading

A paragraph on one physical line, however long it grows.

- a list item on one line
  - a nested item opens its own block
1. a numbered item

> a quote on one line

| a | table |
| --- | --- |
| rows are | lines |

```bash
code inside a fence
wraps freely
```

<details>
<summary>html</summary>
</details>

A line ending in a deliberate break\
continues after a trailing backslash.

---
EOF
out="$("$CHECK" "$PROOF_BENCH/healthy" 2>&1)"; code=$?
expect "fences, tables, front matter, HTML, nested items and a deliberate break pass" green "" "$out" "$code"

# ── 2 . THE DEFECT, in each place a paragraph lives ─────────────────────────────
skill paragraph <<'EOF'
A paragraph that was written
across two physical lines.
EOF
out="$("$CHECK" "$PROOF_BENCH/paragraph" 2>&1)"; code=$?
expect "a wrapped paragraph turns red, naming the line" red "SKILL.md:8: hard wrap" "$out" "$code"

skill item <<'EOF'
- a list item that was written
  across two physical lines
EOF
out="$("$CHECK" "$PROOF_BENCH/item" 2>&1)"; code=$?
expect "a wrapped list item turns red" red "hard wrap" "$out" "$code"

skill quote <<'EOF'
> a quote that was written
across two physical lines
EOF
out="$("$CHECK" "$PROOF_BENCH/quote" 2>&1)"; code=$?
expect "a wrapped quote turns red" red "hard wrap" "$out" "$code"

# ── 3 . EVERY MARKDOWN FILE, NOT ONLY SKILL.md ──────────────────────────────────
skill nested <<'EOF'
Fine here.
EOF
mkdir -p "$PROOF_BENCH/nested/docs"
printf 'A reference file written\nacross two lines.\n' > "$PROOF_BENCH/nested/docs/REFERENCE.md"
out="$("$CHECK" "$PROOF_BENCH/nested" 2>&1)"; code=$?
expect "a wrap in a nested .md turns red, naming the file" red "docs/REFERENCE.md:2" "$out" "$code"

# ── 4 . TEXT WRITTEN BY SOMEONE ELSE IS EXEMPT ──────────────────────────────────
skill vendored <<'EOF'
Fine here.
EOF
mkdir -p "$PROOF_BENCH/vendored/engine/vendor"
printf 'Licensed text that\nwraps as its owner wrote it.\n' > "$PROOF_BENCH/vendored/engine/vendor/NOTICE.md"
printf 'Copyright text that\nwraps as its owner wrote it.\n' > "$PROOF_BENCH/vendored/LICENSE.md"
out="$("$CHECK" "$PROOF_BENCH/vendored" 2>&1)"; code=$?
expect "vendor/ and LICENSE files are not measured" green "" "$out" "$code"

# ── 5 . THE TWO VERBS ───────────────────────────────────────────────────────────
out="$("$CHECK" --describe 2>&1)"; code=$?
expect "--describe states the rule" green "one physical line" "$out" "$code"

out="$("$CHECK" 2>&1)"; code=$?
expect "no argument is an error, not a pass" red "usage" "$out" "$code"

proof_verdict
