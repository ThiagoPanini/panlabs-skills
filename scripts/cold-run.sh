#!/usr/bin/env bash
# A COLD RUN OF A SKILL (#344): a fresh `claude -p` session that has the skill and nothing else.
#
#   scripts/cold-run.sh <skill> <request.md> [--material DIR] [--model M] [--out DIR] [--dry-run]
#   scripts/cold-run.sh --probe [--model M]
#
# The destination proof of a skill is a session that only has the skill (the #290 run, the
# review of #271). Run as a subagent, it inherits this repository's CLAUDE.md and its tools;
# run here, it starts outside the repository, so the repository's CLAUDE.md never loads.
# Your global ~/.claude/CLAUDE.md and installed skills still do: the prompt tells the session
# to use the copied skill and never the Skill tool.
#
# What it does: copies skills/<skill>/ from this checkout's working tree (no __pycache__) to
# <out>/skill/<skill>/, copies --material to <out>/material/ read-only, writes the request and
# the conditions to <out>/prompt.md, and runs `claude -p` from <out>, logging the stream to
# <out>/transcript.jsonl and the final answer to <out>/answer.md. The deck lands under
# <out>/work/. The last lines print the turns, the duration and the cost the CLI reported.
#
# --probe answers one thing: can a nested session start on this machine right now (the
# permission rule in .claude/settings.json, the login, the usage limit)? It sends one
# one-word request and prints the answer or the error.
#
# Exit: the exit code of `claude -p`; 2 on usage.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODEL="" OUT="" MATERIAL="" DRY=0 PROBE=0
POS=()
while [ $# -gt 0 ]; do
  case "$1" in
    --model) MODEL="$2"; shift 2 ;;
    --out) OUT="$2"; shift 2 ;;
    --material) MATERIAL="$2"; shift 2 ;;
    --dry-run) DRY=1; shift ;;
    --probe) PROBE=1; shift ;;
    -h|--help) sed -n '2,24p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) POS+=("$1"); shift ;;
  esac
done
command -v claude >/dev/null 2>&1 || { echo "the claude CLI is not on PATH"; exit 1; }
MODEL_ARGS=()
[ -n "$MODEL" ] && MODEL_ARGS=(--model "$MODEL")
NESTED=(env -u CLAUDECODE -u CLAUDE_CODE_ENTRYPOINT claude -p)

if [ "$PROBE" -eq 1 ]; then
  dir="$(mktemp -d /tmp/cold-probe.XXXX)"
  (cd "$dir" && "${NESTED[@]}" "Answer with the single word OK." --max-turns 1 "${MODEL_ARGS[@]}")
  code=$?
  rmdir "$dir" 2>/dev/null
  exit "$code"
fi

if [ "${#POS[@]}" -ne 2 ]; then
  echo "usage: $(basename "$0") <skill> <request.md> [--material DIR] [--model M] [--out DIR] [--dry-run] | --probe" >&2
  exit 2
fi
SKILL="${POS[0]}"
REQUEST="${POS[1]}"
[ -d "$ROOT/skills/$SKILL" ] || { echo "no skill named '$SKILL' under $ROOT/skills/"; exit 2; }
[ -f "$REQUEST" ] || { echo "no request file at $REQUEST"; exit 2; }
[ -z "$MATERIAL" ] || [ -d "$MATERIAL" ] || { echo "no material folder at $MATERIAL"; exit 2; }

# A short path under /tmp: a long TMPDIR keeps headless Chrome from starting.
OUT="${OUT:-$(mktemp -d "/tmp/cold-$SKILL.XXXX")}"
mkdir -p "$OUT/skill" "$OUT/work"
tar -C "$ROOT/skills" --exclude='__pycache__' -cf - "$SKILL" | tar -C "$OUT/skill" -xf -
MATERIAL_LINE=""
if [ -n "$MATERIAL" ]; then
  mkdir -p "$OUT/material" && cp -R "$MATERIAL"/. "$OUT/material/" && chmod -R a-w "$OUT/material"
  MATERIAL_LINE=", além da pasta do material (\`$OUT/material/\`), que é só de leitura"
fi

cat > "$OUT/prompt.md" <<EOF
Um usuário fez o pedido abaixo. Atenda-o usando a skill que está em \`$OUT/skill/$SKILL/\` (comece lendo o \`SKILL.md\` dela e siga o que ele manda).

## O pedido do usuário

$(sed 's/^/> /' "$REQUEST")

## Condições desta sessão

- Pasta de trabalho, onde tudo o que você produzir fica: \`$OUT/work/\`.
- Use a skill pelo caminho acima. Não chame a ferramenta Skill (a versão instalada pode ser outra). Não leia nem escreva nada fora da pasta da skill e da sua pasta de trabalho$MATERIAL_LINE. A web está liberada.
- O usuário não está disponível enquanto você trabalha: ele só lê a sua resposta final. Se a skill mandar perguntar algo a ele antes de continuar, termine a sua resposta com a pergunta.
- Regra desta máquina: só um navegador headless roda por vez. Todo comando que abre o Chrome vai sob a trava, assim: \`flock -w 3000 /tmp/panlabs-presentation-builder.render.lock node check.cjs …\`, com \`timeout\` de 600000 ms na chamada do Bash. \`rm\` e \`cp\` são interativos aqui: use \`command rm -f\` e \`command cp\`.

## O que devolver

Primeiro, exatamente o que o usuário leria (o que a skill manda entregar). Depois, separado por uma linha \`---\`, um apêndice curto: o caminho do resultado, quantas montagens e quantos passes de correção você fez, o que a checagem acusou em cada passe, e o que você corrigiu só por ter olhado.
EOF

TOOLS="Read,Write,Edit,Glob,Grep,WebSearch,WebFetch,Bash"
echo "cold run of $SKILL in $OUT"
if [ "$DRY" -eq 1 ]; then
  echo "dry run: would run from $OUT: ${NESTED[*]} \"\$(cat prompt.md)\" --output-format stream-json --verbose --allowedTools $TOOLS ${MODEL_ARGS[*]}"
  exit 0
fi

(cd "$OUT" && "${NESTED[@]}" "$(cat prompt.md)" --output-format stream-json --verbose --allowedTools "$TOOLS" "${MODEL_ARGS[@]}" > transcript.jsonl 2> stderr.log)
code=$?
python3 - "$OUT" <<'PY'
import json, sys
out = sys.argv[1]
result = None
for line in open(f"{out}/transcript.jsonl", encoding="utf-8", errors="replace"):
    try:
        record = json.loads(line)
    except json.JSONDecodeError:
        continue
    if record.get("type") == "result":
        result = record
if not result:
    print(f"no result in {out}/transcript.jsonl -- see {out}/stderr.log")
    sys.exit(0)
open(f"{out}/answer.md", "w", encoding="utf-8").write(result.get("result") or "")
cost = result.get("total_cost_usd")
print(f"answer: {out}/answer.md")
print(f"turns {result.get('num_turns')}, {round((result.get('duration_ms') or 0) / 60000, 1)} min" + (f", cost US$ {cost:.2f}" if isinstance(cost, (int, float)) else ""))
PY
exit "$code"
