# A distribuição é do `npx skills`, sem manifesto nem versão

As skills são instaladas pelo `npx skills`, que lê a `main` e acha cada uma pelo seu `SKILL.md`. O repositório não tem manifesto de plugin, marketplace, instalador próprio, tag, changelog nem release: a `main` é a entrega. Esse caminho serve a qualquer agente, enquanto um plugin serviria a um fornecedor só, e um instalador próprio seria código a manter para um acervo de um dono.

A `panlabs-aws-diagrams` ainda traz um instalador anterior a esta decisão, o `skills/panlabs-aws-diagrams/scripts/tools/install.sh`: ele não é usado para instalar, e a saída dele fica para o trabalho daquela skill.

## Consequências

- Quem instala recebe a `main` do dia.
- O `metadata.version` de cada skill marca a evolução dela, a critério do dono, e não serve para instalar uma versão anterior.
- Tudo o que está na pasta de uma skill é entregue. Por isso o padrão pede que ferramenta de mantenedor fique fora dela.
