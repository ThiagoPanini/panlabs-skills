# skills

O vocabulário deste repositório: um acervo de agent skills e o que o verifica e o entrega. Specs, tickets, commits e documentos usam estes termos.

## O acervo

**Acervo**:
O conjunto das skills sob `skills/`.

**Skill**:
Um diretório do acervo com um `SKILL.md` e, quando precisa, os três diretórios base: referências, assets e scripts.

**Padrão de skill**:
O frontmatter, as seções e o layout de diretórios que toda skill do acervo segue.

**Molde**:
O arquivo-modelo de `SKILL.md`, que se copia para começar uma skill. Mora na skill de criação.
_Evitar_: template

**Skill de criação**:
A skill que guarda o molde e o padrão e conduz a criação de uma skill nova: a `panlabs-skill-builder`.

## O harness

**Harness**:
Tudo no repositório que não é skill e existe para verificar e entregar skills: o gate, os autotestes, a esteira e os documentos.
_Evitar_: arnês

**Gate**:
O comando único que julga o repositório. Verde quer dizer pronto para entregar.
_Evitar_: portão de estrutura

**Família**:
Um grupo de regras do gate sobre o mesmo assunto.

**Autoteste**:
O teste do próprio harness, seja de uma checagem do gate ou da entrega: planta o defeito e exige vermelho. No código, _proof_.
_Evitar_: prova

## A entrega

**Esteira**:
O workflow que roda o gate em todo push e, na branch de trabalho, entrega.
_Evitar_: CI, pipeline

**Branch de trabalho**:
`feature/improving-skills`, a única para onde se empurra trabalho terminado.

**Entrega**:
O push para a branch de trabalho, que a esteira leva até a `main`.
_Evitar_: release, publicação

**Cópia global**:
As skills do acervo instaladas nos diretórios globais da máquina do dono, a partir da `main`.
