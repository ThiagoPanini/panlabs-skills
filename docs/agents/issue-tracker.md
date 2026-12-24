# Issue tracker: GitHub

Issues e specs vivem nas GitHub Issues de `ThiagoPanini/skills`. Use o `gh` para tudo; dentro do clone, ele descobre o repositório sozinho.

Alguns títulos e frases abaixo estão em inglês porque são os que as skills de engenharia procuram.

## Operações

- **Criar**: `gh issue create --title "..." --body-file <arquivo>`, com `--label`, `--parent <n>` e `--blocked-by <n>` quando couber.
- **Ler**: `gh issue view <n> --json number,title,body,labels,comments`.
- **Listar**: `gh issue list --state open --json number,title,body,labels,comments`, com os filtros `--label` e `--state`.
- **Pôr sob uma issue-mãe**: `--parent <mãe>` ao criar, ou `gh issue edit <n> --parent <mãe>` depois.
- **Marcar o bloqueio**: `--blocked-by <n>` ao criar, ou `gh issue edit <n> --add-blocked-by <bloqueador>` depois.
- **Comentar**: `gh issue comment <n> --body-file <arquivo>`.
- **Pôr e tirar label**: `gh issue edit <n> --add-label "..."` e `--remove-label "..."`.
- **Fechar o que não passa por entrega**: `gh issue close <n> --comment "..."`, com `--reason "not planned"` se não vai ser feito.

O repositório guarda só as cinco labels de triagem. Para usar outra, veja em `gh label list` se ela existe e, se não, crie-a com `gh label create "<nome>"`.

## Como um ticket fecha

Pela entrega: um commit com uma linha `Closes #<n>` no corpo, empurrado para a branch de trabalho. A esteira abre o PR, mergeia na `main`, e o merge fecha o ticket. Nenhuma sessão abre PR, nem de rascunho. O protocolo inteiro está em `docs/delivery.md`.

Numa spec com vários tickets, a branch de integração é local: junte nela o trabalho de cada um e empurre quando o que está ali estiver pronto para a `main`, porque o push leva tudo. Cada ticket tem o seu `Closes #<n>`.

## Pull requests as a triage surface

**PRs as a request surface: no.** Só colaboradores abrem PR, e quem os abre é a esteira, então não há PR para triar.

## When a skill says "publish to the issue tracker"

Crie uma GitHub issue.

## When a skill says "fetch the relevant ticket"

Leia-a como em **Ler**, acima.

## Wayfinding operations

Usadas pela `/wayfinder`. O **mapa** é uma issue, e os tickets são sub-issues dela.

- **Labels**: `wayfinder:map`, `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling` e `wayfinder:task`. Crie a que faltar antes de usá-la.
- **Mapa**: `gh issue create --label wayfinder:map --title "..." --body-file <arquivo>`.
- **Ticket**: `gh issue create --parent <mapa> --label wayfinder:<tipo> --title "..." --body-file <arquivo>`.
- **Bloqueio**: `gh issue edit <n> --add-blocked-by <bloqueador>`. Um ticket está livre quando todo bloqueador está fechado.
- **Fronteira**: os tickets abertos do mapa, livres e sem responsável. Vale o primeiro da lista:

  ```bash
  gh issue list --state open --limit 200 --json number,title,assignees,parent,blockedBy --jq '
    sort_by(.number)[]
    | select(.parent.number == <mapa> and .assignees == [])
    | select(all(.blockedBy.nodes[]; .state == "CLOSED"))
    | "#\(.number) \(.title)"'
  ```

- **Tomar**: `gh issue edit <n> --add-assignee @me`, antes de qualquer trabalho.
- **Resolver**: comente a resposta, feche com `gh issue close <n>` e acrescente à seção «Decisions so far» do mapa uma linha com o resumo e o link.
