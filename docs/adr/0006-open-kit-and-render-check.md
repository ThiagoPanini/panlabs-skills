# Kit aberto na `panlabs-presentation-builder`, e a garantia vem do render

O modelo escreve HTML comum sobre um kit visual aberto, e o montador junta tudo num arquivo único sem validar vocabulário nem recusar marcação. A alternativa é um dialeto fechado, com um compilador que recusa o que está fora do catálogo. Ela garante o deck por construção, mas poda a composição: o deck que o dono aprovou como referência tem centenas de estilos distintos, slide a slide, e nenhum catálogo os alcança sem virar HTML de novo.

A garantia fica para depois da montagem, e tem duas partes. A checagem de render mede o deck no navegador, com duas saídas: a reprovação impede a entrega do slide, e o indício só aponta um lugar para a skill julgar. Medida de composição, como letra pequena ou área mal ocupada, fica entre os indícios. A auto-revisão, em que a skill olha e lê o próprio deck, cobre o que a medida não vê.

O gráfico é a exceção fechada: o modelo declara dado, forma e destaque, e o código desenha, porque coordenada digitada à mão sai errada sem que o olho perceba.

## Consequências

- Um deck quebrado é possível, e uma sessão que pule a auto-revisão o entrega.
- Sem navegador na máquina, o deck sai com o aviso de que não foi renderizado nem revisto.
- Vale reabrir se decks forem reprovados em sequência pelo mesmo tipo de defeito depois de passarem na checagem e na auto-revisão.
