# archive

`panlabs-presentation-builder-old/` é a `panlabs-presentation-builder` que o recomeço aposentou: a do dialeto restrito de HTML e do compilador. Ela saiu de `skills/` com `git mv`, então `git log --follow` de qualquer arquivo dela mostra o histórico anterior. A suíte que a testava, `workbench/panlabs-presentation-builder/`, não veio junto: foi apagada, e mora só no histórico.

Fica aqui só para consulta. Nada no repositório aponta para cá, nem o portão mede o que está aqui: ele só descobre skill sob `skills/`. A skill nova nasce do zero e nunca cita estes arquivos; o que ela precisar daqui é copiado para dentro dela.

O porquê está no [ADR 0002](../docs/adr/0002-kit-aberto-no-lugar-do-dialeto-a-garantia-vai-para-o-render.md).
