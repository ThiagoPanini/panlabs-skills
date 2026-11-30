#!/usr/bin/env bash
# THE MAIN CHECKOUT FOLLOWS origin/main, by fast-forward only (#309).
#
#   scripts/sync-main.sh      run by the SessionStart hook in .claude/settings.json
#
# The skills installed in ~/.claude/skills are links into the main checkout, so a
# checkout left behind serves an old skill to every session: the queue of #271 landed
# 17 commits while it sat at d6dbcd0, and the clean-context run of #290 had to be kept
# off the installed copy. Landing never moves it -- a session isolated in a worktree is
# refused `git -C` into the main checkout -- so this moves it at the start of every
# session of this repository, from the root or from any worktree.
#
# It moves the checkout only when that is safe for whoever else works in it: the branch
# is main, nothing tracked is modified or staged, and the move is a fast-forward. Any
# other state is left as it is, in silence. One run at a time (flock); the fetch is
# skipped while the last one is under ten minutes old, and bounded, so a dead network
# never holds a session up. It prints one line, and only when it moved the checkout.
set -u

common="$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" || exit 0
root="$(dirname "$common")"

[ "$(git -C "$root" symbolic-ref --quiet --short HEAD 2>/dev/null)" = main ] || exit 0
[ -z "$(git -C "$root" status --porcelain --untracked-files=no 2>/dev/null)" ] || exit 0

exec 9>"$common/sync-main.lock"
flock -n 9 || exit 0

fetched="$common/FETCH_HEAD"
if [ ! -f "$fetched" ] || [ $(( $(date +%s) - $(stat -c %Y "$fetched") )) -ge 600 ]; then
  timeout 15 git -C "$root" fetch --quiet origin main 2>/dev/null || exit 0
fi

before="$(git -C "$root" rev-parse --short HEAD)"
git -C "$root" merge --ff-only --quiet origin/main >/dev/null 2>&1 || exit 0
after="$(git -C "$root" rev-parse --short HEAD)"
[ "$before" = "$after" ] || echo "main checkout fast-forwarded $before -> $after: the installed skills now serve origin/main"
exit 0
