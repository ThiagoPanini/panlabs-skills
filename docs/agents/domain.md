# Documentos de domínio

Onde está o vocabulário e onde estão as decisões deste repositório, e como as skills de engenharia os usam. O contexto é único.

## Antes de explorar

- Leia o `GLOSSARY.md`, na raiz.
- Leia em `docs/adr/` os ADRs da área em que você vai mexer. O nome do arquivo diz o assunto.

## Fale a língua do glossário

Título de issue, spec, commit, documento: use o termo como o `GLOSSARY.md` o define, e não o que ele manda evitar. Se o conceito não está lá, ou o repositório não fala assim, ou falta um termo: nesse caso, acrescente-o pela `/domain-modeling`.

## Aponte o conflito com um ADR

Se o que você propõe contraria um ADR, diga isso às claras, em vez de passar por cima:

> _Contraria o ADR 0002 (nenhuma doutrina de teste), mas vale reabrir porque…_

## Escreva o ADR novo

Um arquivo por decisão, com o próximo número livre e o nome em inglês: `docs/adr/<NNNN>-<slug>.md`. Poucos parágrafos, com o que se decidiu e por quê, e uma seção à parte só quando há consequências ou comandos a guardar. Só vira ADR a decisão que é cara de desfazer, que surpreende quem chega e que teve alternativa de verdade.
