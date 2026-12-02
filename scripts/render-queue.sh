#!/usr/bin/env bash
# A FAIR TURN AT THE MACHINE-WIDE RENDER LOCK (#344): first come, first rendered.
#
#   scripts/render-queue.sh [--wait SECONDS] [--lock FILE] -- <command> [args...]
#
# Runs <command> holding the render lock, after every command that queued before it.
# Default lock: /tmp/panlabs-presentation-builder.render.lock (env RENDER_LOCK overrides);
# default wait: 1800 s. Exit: the command's own code; 75 when the wait ran out.
#
# WHY. Two headless browsers at once hang each other (CLAUDE.md, Pegadinhas), so every
# render on this machine takes one lock. A bare `flock -w` is not a queue: when the lock
# frees, whichever waiter the kernel wakes wins. In the deep review of #271, with fifteen
# agents rendering, 29 commands sat in that scrum and four agents lost it for 37 minutes
# straight while later arrivals went through. This hands the lock out in arrival order.
#
# HOW. Each caller drops a ticket into <lock>.queue/, named by its arrival time in
# nanoseconds and holding its PID. Only the oldest live ticket may try the lock; the others
# poll once a second. A ticket whose PID is gone is swept by whoever sees it, so a killed
# caller never stalls the line. The lock is still a plain `flock -o` on the same file, so a
# caller outside the queue (an old script, a bare `flock`) still excludes and is excluded --
# it only does not get or give the fair turn. `-o` keeps a stray browser from inheriting it.
set -uo pipefail

LOCK="${RENDER_LOCK:-/tmp/panlabs-presentation-builder.render.lock}"
WAIT=1800
while [ $# -gt 0 ]; do
  case "$1" in
    --wait) WAIT="$2"; shift 2 ;;
    --lock) LOCK="$2"; shift 2 ;;
    --) shift; break ;;
    -h|--help) sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) break ;;
  esac
done
if [ $# -eq 0 ]; then
  echo "usage: $(basename "$0") [--wait SECONDS] [--lock FILE] -- <command> [args...]" >&2
  exit 2
fi
command -v flock >/dev/null 2>&1 || { echo "flock is missing: install util-linux"; exit 1; }

QUEUE="$LOCK.queue"
mkdir -p "$QUEUE"
TICKET="$QUEUE/$(date +%s%N)-$$"
echo $$ > "$TICKET"
trap 'rm -f "$TICKET"' EXIT

sweep() { # drop the tickets of callers that died
  local t pid
  for t in "$QUEUE"/*; do
    [ -e "$t" ] || continue
    pid="$(cat "$t" 2>/dev/null)"
    [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null || rm -f "$t"
  done
}

deadline=$((SECONDS + WAIT))
announced=0
while :; do
  sweep
  head="$(ls "$QUEUE" | sort | head -1)"
  if [ "$QUEUE/$head" = "$TICKET" ]; then
    flock -o -n -E 75 "$LOCK" "$@"
    code=$?
    [ "$code" -ne 75 ] && exit "$code"
  elif [ "$announced" -eq 0 ]; then
    ahead="$(ls "$QUEUE" | sort | awk -v me="$(basename "$TICKET")" '$0 < me' | wc -l)"
    echo "render queue: $ahead ahead of you at $LOCK; waiting up to ${WAIT}s for the turn"
    announced=1
  fi
  if [ "$SECONDS" -ge "$deadline" ]; then
    echo "waited ${WAIT}s and the render turn never came: see who holds it with 'ls $QUEUE' and 'pgrep -af tests/run.sh'"
    exit 75
  fi
  sleep 1
done
