# skills

Um acervo de agent skills e o harness que o sustenta. Cada diretório sob `skills/` é uma skill, e quem instala recebe a pasta como ela está. Todo o resto do repositório existe para verificar e entregar skills.

## O gate

```bash
scripts/check-skills.sh          # julga todas as skills
scripts/check-skills.sh --list   # imprime as regras em vigor
scripts/check-skills.proof.sh    # os autotestes: rode também ao mexer em scripts/, no workflow ou no molde
```

Só se entrega com o gate verde; a esteira roda o mesmo comando. Cada vermelho diz o conserto. O gate julga a forma da skill, não se o código dela funciona: para isso, rode o que você mudou.

## Criar ou mudar uma skill

- Leia antes o padrão que toda skill segue, em `skills/panlabs-skill-builder/references/skill-standard.md`.
- Para criar uma skill, siga `skills/panlabs-skill-builder/SKILL.md`, que tem o molde e conduz do pedido à entrega.
- O `metadata.version` de uma skill só sobe quando o dono decide.

## A entrega

O push para a branch de trabalho, `feature/improving-skills`, é a entrega: a esteira roda o gate, abre o PR e o mergeia por squash na `main`, sem aprovação humana. Vale igual para uma sessão ou para várias ao mesmo tempo.

1. Parta do que já foi empurrado:

   ```bash
   git fetch --prune origin
   git switch -c <branch-local> origin/feature/improving-skills   # origin/main, se ela não existir
   ```

2. Commite o trabalho terminado, com o gate verde. Se ele veio de um ticket, ponha uma linha `Closes #<n>` no corpo do commit.
3. Entregue com `git push origin HEAD:feature/improving-skills`.
4. Acompanhe até a mudança estar na `main`.

Deixe o PR e o merge com a esteira. Nunca use force-push: ele apaga o commit de outra sessão.

**Pronto** é a mudança estar na `main` e, se ela toca `skills/`, a cópia global do dono alinhada. Na máquina dele, depois do merge:

```bash
npx skills add ThiagoPanini/skills -g -a claude-code -a codex -a github-copilot --skill '*' -y
```

Leia `docs/delivery.md` para acompanhar a entrega, quando o push for recusado, quando a execução não sair verde, ao renomear ou remover uma skill e ao mexer na configuração do GitHub.

## Idioma

- Em português: instruções de agente, documentação, ADRs, issues, commits e o conteúdo das skills.
- Em inglês: código, nomes de arquivo e de diretório, identificadores, mensagens que os programas imprimem, os títulos das seções do `SKILL.md` e os nomes de workflow e de job.

## Agent skills

### Issue tracker

Issues e specs vivem nas GitHub Issues de `ThiagoPanini/skills`, pelo `gh`. Ver `docs/agents/issue-tracker.md`.

### Triage labels

Cinco labels, cada uma com o nome do próprio papel. Ver `docs/agents/triage-labels.md`.

### Domain docs

Contexto único: o vocabulário em `GLOSSARY.md` e as decisões em `docs/adr/`. Ver `docs/agents/domain.md`.
