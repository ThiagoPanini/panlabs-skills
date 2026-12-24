#!/usr/bin/env bash
# THE PROOF that no script here has a defect ShellCheck knows. It is not about a
# family: it is here to run with every other proof. The server always has
# ShellCheck, so its absence is red there; elsewhere the last line says that
# nothing was measured, because the gate asks nobody to install anything.
set -uo pipefail
unset CDPATH
SCRIPTS="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "==== the proof . the shell scripts ===="
if ! shellcheck --version > /dev/null 2>&1; then
  [ -z "${CI:-}" ] || { echo "PROOF RED - there is no shellcheck on the server."; exit 1; }
  echo "NOT MEASURED - there is no shellcheck here; the server runs it."
  exit 0
fi

files=("$SCRIPTS"/*.sh "$SCRIPTS"/checks/*.sh "$SCRIPTS"/deliver-proof/bin/sleep)
if ! shellcheck --external-sources --severity=warning "${files[@]}"; then
  echo "PROOF RED - fix what is above, or disable it on its line with the reason."
  exit 1
fi
echo "proof green - ${#files[@]} script(s)."
