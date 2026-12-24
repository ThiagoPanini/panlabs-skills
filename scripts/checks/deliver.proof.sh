#!/usr/bin/env bash
# THE PROOF of the `deliver` job of the workflow, which writes to `main`. It is not
# about a family: it is here to run with every other proof. The cases are in
# scripts/deliver-proof/cases.py, and need python3 and jq, as the job itself needs jq.
set -uo pipefail
unset CDPATH
SCRIPTS="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "==== the proof . the deliver job ===="
for tool in python3 jq; do
  command -v "$tool" > /dev/null || { echo "PROOF RED - install $tool: the deliver job was not proved."; exit 1; }
done
exec python3 -B "$SCRIPTS/deliver-proof/cases.py" "$SCRIPTS/../.github/workflows/skills.yml"
