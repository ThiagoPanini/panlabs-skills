# O padrão de skill mora na skill de criação

O padrão escrito e o molde ficam dentro da `panlabs-skill-builder`, e em nenhum outro lugar: as instruções de agente e a documentação apontam para lá. Quem cria uma skill em outro projeto recebe só a pasta da skill de criação, então o padrão tem de ir com ela. Uma segunda cópia em `docs/` seria mais fácil de achar aqui e envelheceria sozinha.

O gate fica fora dela, em `scripts/`, porque é ferramenta deste repositório. Para que as duas metades não se afastem, um autoteste preenche o molde e exige verde do gate. A redação exata das regras cobradas é a que `scripts/check-skills.sh --list` imprime.
