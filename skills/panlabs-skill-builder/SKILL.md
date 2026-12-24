---
name: panlabs-skill-builder
disable-model-invocation: true
license: MIT
compatibility: Nenhum runtime para escrever a skill; no repositório ThiagoPanini/skills, o gate pede bash 4.3 ou mais novo, git e as ferramentas GNU, e o experimento e a instalação global pedem Node.js com npx.
description: Cria uma agent skill nova num padrão fixo de frontmatter, seções e diretórios, do entendimento do pedido até a entrega. Use ao criar uma skill do zero, no repositório ThiagoPanini/skills ou em qualquer outro projeto.
metadata:
  version: "1.0.0"
  author: paninit_itau
  visibility: public
  scope: global
  display_name: Panlabs Skill Builder
  keywords: [skill, agent skills, molde, padrao, skill.md]
  language: pt-BR
---

# Panlabs Skill Builder

## Purpose

Levar um pedido de skill até uma skill pronta: entendida antes de escrita, com cada conteúdo no lugar certo e na mesma forma de todas as outras.

Esta skill também guarda as duas fontes dessa forma: o **molde** (`assets/skill-template.md`), que se copia, e o **padrão** (`references/skill-standard.md`), que diz cada regra e o porquê dela.

## When to Use

- Para criar uma skill nova, no acervo ou em qualquer outro projeto.
- Para mudar uma skill que já existe, leia só `references/skill-standard.md` e edite a skill. Os passos abaixo são de criação.

O **acervo** é o repositório `ThiagoPanini/skills`. Você está nele quando a raiz do repositório git tem o **gate**, o programa que julga toda skill:

```bash
test -x "$(git rev-parse --show-toplevel)/scripts/check-skills.sh" && echo acervo
```

Os passos 1 a 3 valem em qualquer lugar. Os passos 4 a 7 só valem no acervo: fora dele, o trabalho termina no passo 3.

## Quick Start

Chame a skill pelo nome, com o pedido na mesma frase:

```text
/panlabs-skill-builder uma skill que revisa migrações de banco antes do deploy
```

## Instructions

O **dono** é quem pede a skill. `<raiz-desta-skill>` é o diretório onde está este `SKILL.md`. `<destino>` é o diretório que guarda as skills: `skills/` no acervo; em outro projeto, o que o agente lê, `.claude/skills/` no Claude Code e `.agents/skills/` nos demais. Se o dono pedir outro lugar, obedeça e avise que dali a skill não dispara sem ser instalada.

### 1. Entender a intenção e o contexto

Leia primeiro o que o pedido aponta: a conversa, os arquivos citados, o trabalho repetido que motivou a ideia e as skills que já estão no `<destino>`. Depois responda a cinco perguntas:

1. **Tarefa.** O que a skill faz que o agente, sozinho, não faz bem? Se a resposta for «nada», diga isso ao dono antes de seguir.
2. **Disparo.** Em que pedidos reais ela entra, com que palavras, e em quais parecidos ela fica de fora? O agente a dispara sozinho, ou ela só roda chamada pelo nome?
3. **Entrada e saída.** De que material ela parte e o que entrega?
4. **Régua.** Como o dono reconhece um resultado bom?
5. **Ambiente.** Que runtime, rede ou credencial ela exige?

Se o pedido e o contexto não respondem a alguma delas, o pedido é vago: **interrogue o dono**. Faça uma pergunta por mensagem, cada uma com a resposta que você recomenda, e continue até não sobrar pergunta aberta. O que um arquivo ou uma documentação responde, procure você mesmo.

Se uma skill existente já cobre o mesmo disparo, proponha estendê-la em vez de criar outra.

**Terminou quando** as cinco perguntas têm resposta, dada pelo dono ou achada no contexto, e você mostrou essas respostas num resumo curto. Com um pedido claro, siga sem esperar confirmação.

### 2. Decidir a anatomia

Escolha o lugar de cada conteúdo pelo momento em que o agente precisa dele. Esta é a **divulgação progressiva**: a descrição está sempre no contexto, o `SKILL.md` entra inteiro quando a skill dispara, e o resto só entra quando alguém o abre.

| Conteúdo | Lugar |
| --- | --- |
| O que decide se a skill dispara | `description` |
| O que toda execução precisa: os passos e as decisões de cada um | corpo do `SKILL.md` |
| O que só alguns casos precisam: um guia por tecnologia, uma tabela longa, um caso raro | `references/`, um arquivo por condição de leitura |
| O que a skill copia, preenche ou lê como dado: modelo, esquema, imagem, exemplo pronto | `assets/` |
| O que precisa sair igual toda vez, ou que o agente reescreveria a cada execução | `scripts/` |

Decida também:

- **O nome.** É livre, sem prefixo obrigatório, e é o que se digita para chamar a skill.
- **Quem dispara.** `disable-model-invocation: true` só para a skill que se chama pelo nome, em geral porque tem efeito que o dono quer comandar; no Claude Code, nem o agente nem outra skill a alcançam. Nas demais, `false`.

**Terminou quando** há uma lista dos arquivos da skill e cada referência tem a condição em que será lida. Referência sem condição volta para o corpo do `SKILL.md`, ou sai. Diretório sem arquivo não se cria, e uma skill de puro texto não tem `scripts/`.

### 3. Escrever a partir do molde

No acervo, parta antes da branch de trabalho, a não ser que a sessão já esteja nela:

```bash
git fetch --prune origin
git switch -c <branch-local> origin/feature/improving-skills   # origin/main, se a branch de trabalho não existir
```

Leia `references/skill-standard.md` inteiro. Depois copie o molde:

```bash
mkdir -p <destino>/<nome-da-skill>
cp <raiz-desta-skill>/assets/skill-template.md <destino>/<nome-da-skill>/SKILL.md
```

Troque cada `<espaço a preencher>` pelo conteúdo decidido nos passos 1 e 2, mantenha as constantes do frontmatter como estão, repita ou apague passos, exemplos e itens conforme o caso, e escreva os arquivos de apoio. Sem nenhum arquivo de apoio, `Resources` diz isso numa frase.

Rode todo comando que você escrever na skill, porque um exemplo que falha ensina errado. Se o projeto não tem o caso que o comando pede, monte-o num diretório temporário.

**Terminou quando** a busca abaixo só mostra o que é sintaxe da própria skill, e você conferiu o resultado contra cada regra do padrão. No acervo, confira aqui as regras de revisão, porque as outras o gate cobra. Fora dele, confira todas e entregue ao dono o caminho da skill e um pedido que a dispara.

```bash
grep -nE '<[^>]+>' <destino>/<nome-da-skill>/SKILL.md
```

### 4. Rodar o gate (só no acervo)

Da raiz do repositório:

```bash
scripts/check-skills.sh
```

Cada vermelho diz o problema e o conserto; `scripts/check-skills.sh --list` imprime as regras em vigor. O gate acha a skill nova sozinho, sem lista para editar. Se você mexeu no molde ou no próprio gate, rode também `scripts/check-skills.proof.sh`.

**Terminou quando** o gate sai verde. Ele não julga conteúdo: não sabe se a descrição dispara, se um comando funciona ou se o texto é claro. Isso é o passo 5.

### 5. Experimentar numa instalação descartável (só no acervo)

Instale a skill a partir do clone local, num diretório temporário e sem `-g`, e compare com a origem:

```bash
repo="$(git rev-parse --show-toplevel)"
trial="$(mktemp -d)"
cd "$trial"
npx --yes skills add "$repo" --list
npx --yes skills add "$repo" --skill <nome-da-skill> -a claude-code -y
diff -r "$repo/skills/<nome-da-skill>" .claude/skills/<nome-da-skill>
```

A listagem mostra a skill nova, e o `diff` não imprime nada: o que falta ali também faltará a quem instalar. Em outro agente, troque `claude-code` pelo nome dele (`codex`, `github-copilot`); a skill chega em `.agents/skills/`.

Depois use a skill como o dono usaria. Abra uma sessão nova do agente dentro de `$trial` e faça um dos pedidos reais do passo 1, sem explicar a skill. Se não puder abrir outra sessão, entregue a um subagente só o pedido e o caminho do `SKILL.md` instalado. Corrija no repositório o que falhar, repita o passo 4 e reinstale.

**Terminou quando** a sessão nova dispara a skill (ou a aceita pelo nome), segue os passos sem ajuda e entrega o que a régua do passo 1 pede. Apague `$trial`.

### 6. Entregar (só no acervo)

O push para a branch de trabalho, `feature/improving-skills`, é a entrega: o servidor roda o mesmo gate, abre o PR e o mergeia por squash na `main`. Empurre só trabalho terminado, e deixe o PR com o servidor.

Da raiz do repositório:

```bash
git add skills/<nome-da-skill>
git commit   # em português, dizendo o porquê; se o trabalho veio de um ticket, com uma linha «Closes #<n>» no corpo
git push origin HEAD:feature/improving-skills
```

- **Push recusado:** outra sessão empurrou antes. Rode `git fetch --prune origin`, depois `git rebase origin/feature/improving-skills`, ou `git rebase origin/main` se a branch de trabalho acabou de ser entregue e já não existe no remoto. Repita o gate e empurre de novo.
- **PR em conflito com a `main`:** rode `git merge origin/main` na sua branch, resolva, repita o gate e empurre.
- **Gate vermelho no servidor:** corrija e empurre outro commit.

Nunca use force-push: ele apaga o commit de outra sessão.

**Terminou quando** a skill está na `main`: depois de `git fetch --prune origin`, o comando `git ls-tree --name-only origin/main skills/` a lista. Sem permissão de push, pare aqui e diga ao dono em que branch local está o commit.

### 7. Alinhar a cópia global (só no acervo, depois do merge)

O dono usa as skills em todos os projetos a partir de uma instalação global, e ela não se atualiza sozinha. Na máquina dele, de qualquer diretório:

```bash
npx skills add ThiagoPanini/skills -g -a claude-code -a codex -a github-copilot --skill '*' -y
```

A fonte é a `main` no GitHub, e não a pasta local, para que nenhum trabalho pela metade chegue a outro projeto. A telemetria do comando fica ligada: é ela que mantém o acervo listado no skills.sh. Se a entrega renomeou ou removeu uma skill, tire a antiga com `npx skills remove -g <nome-antigo> -y`.

**Terminou quando** `npx skills list -g` mostra a skill nova. Se você não está na máquina do dono, diga a ele que falta rodar o comando.

## Examples

### Example 1 - Pedido vago, no acervo

Pedido: «quero uma skill para revisar SQL».

O contexto não diz qual SQL nem o que é uma boa revisão, então a skill interroga o dono, uma pergunta por vez: «Ela revisa migrações, consultas de relatório ou os dois? Recomendo só migrações, porque é onde o repositório que você citou já teve incidente.» Com as respostas, a anatomia fica assim:

```text
review-migrations/
  SKILL.md                    os passos da revisão, que toda execução usa
  references/postgres.md      leia quando o banco for PostgreSQL
  references/mysql.md         leia quando o banco for MySQL
  assets/review-report.md     o modelo do relatório que ela preenche
```

Não há `scripts/`, porque a revisão é leitura e julgamento. A skill passa no gate, é experimentada com uma migração real, vai para a `main` pelo push e chega à cópia global.

### Example 2 - Pedido claro, em outro projeto

Pedido: «crie uma skill que gera as notas de versão deste projeto a partir dos commits desde a última tag, no formato do `CHANGELOG.md`; ela mostra o texto e eu decido a versão e gravo; o agente pode disparar sozinho».

As cinco perguntas já têm resposta no pedido e no `CHANGELOG.md`, então a skill mostra o resumo e segue sem interrogar. Como o projeto não tem o gate, ela escreve em `.claude/skills/release-notes/`, confere todas as regras do padrão à mão e termina no passo 3, com o caminho da skill e um pedido para testá-la.

## Best Practices

- **Escreva para um agente que não viu esta conversa.** Ele recebe a pasta da skill e mais nada: diga o que cada termo próprio significa e de onde cada comando roda.
- **Trate a `description` como gatilho.** Comece pelo que a skill faz, com as palavras que o dono usa ao pedir, e liste uma situação de uso por caso. Descrição que só apresenta a skill não a dispara.
- **Feche cada passo com uma condição que se possa verificar.** «Entenda o problema» deixa o agente parar cedo; «as cinco perguntas têm resposta» não.
- **Dê o porquê junto da regra.** É ele que decide o caso de fronteira que a regra não previu.
- **Corte a frase que não muda o que o agente faria.** O corpo inteiro ocupa contexto em toda execução, e a frase óbvia tira atenção da que importa.
- **Escreva cada fato num lugar só.** O que um `--help` ou um arquivo de configuração já diz, aponte em vez de copiar.
- **Fale do presente.** Ticket, versão anterior e decisão descartada ficam no commit; na skill, viram ruído para quem só quer usá-la.

## Resources

- `references/skill-standard.md`: o padrão, em regras numeradas. Leia inteiro no passo 3, antes de escrever, ou sozinho quando for só mudar uma skill que já existe.
- `assets/skill-template.md`: o molde do `SKILL.md`. Copie no passo 3; ele traz as constantes do frontmatter e as seções na ordem.
