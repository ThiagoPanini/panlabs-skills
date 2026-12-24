# Os 46 slides aprovados, por modelo

São os slides do gabarito, o deck aprovado que apresenta esta skill, portados para o kit. Cada arquivo é uma `<section class="slide">` pronta para copiar e adaptar, e o número no nome é a posição do slide no deck. Escolha o modelo pelo índice abaixo, em texto, e abra a fonte dele; se faltar a aparência, abra só a folha que traz o número escolhido, nunca todas: são nove slides por folha, na ordem, do 01 ao 09 na [folha 1](sheet-1.png), do 10 ao 18 na [folha 2](sheet-2.png), do 19 ao 27 na [folha 3](sheet-3.png), do 28 ao 36 na [folha 4](sheet-4.png), do 37 ao 45 na [folha 5](sheet-5.png) e o 46 na [folha 6](sheet-6.png).

Copie o casco, o arranjo e as classes, e troque o conteúdo. O porte foi feito por máquina e deixou a geometria em `style` inline: ajuste-a ao seu conteúdo. Onde o [catálogo](../KIT.md) tem a classe da peça (`.zone`, `.decision`, `.fill`, `.row`, `.card`), a classe do catálogo vence a geometria inline do exemplo: só ela carrega a reação ao mouse, e o exemplo mostra o desenho, não a marcação. Cor e fonte vêm dos tokens. Doze exemplos ainda carregam cor literal, quase toda a tinta em `rgba`, a maior parte nas ilustrações em arame (07, 09) e nas pranchas da vitrine (25, 39): isso não se copia.

## Slides sem título

- [01-cover.html](01-cover.html): capa, com título gigante, a promessa embaixo e a data no cabeçalho.
- [08-statement.html](08-statement.html): afirmação em dois tons, com rodapé de duas colunas.
- [26-quote.html](26-quote.html): citação.
- [11-transition-accent.html](11-transition-accent.html): transição em fundo laranja. [20-transition-white.html](20-transition-white.html): transição em fundo branco.
- [46-closing.html](46-closing.html): encerramento, com a promessa da capa de volta e o pedido à plateia em três colunas.

## Texto, número e lista

- [02-agenda.html](02-agenda.html): agenda, em quatro linhas com numeral, nome e descrição.
- [04-icon-cards.html](04-icon-cards.html): grade de cards com ícone, um no acento.
- [16-numbers-gap.html](16-numbers-gap.html): números lado a lado, a peça de lacuna e um bloco de nota em mono.
- [27-number-strip.html](27-number-strip.html): faixa de quatro números.
- [28-table.html](28-table.html): tabela.
- [18-comparison.html](18-comparison.html): comparação lado a lado, com a coluna que importa em superfície.
- [30-case-rows.html](30-case-rows.html): linhas de caso, com miniatura, nome e dois números.
- [44-summary-panels.html](44-summary-panels.html): resumo em painéis de número.
- [12-request-list.html](12-request-list.html): pedido em mono ao lado de uma lista. [29-code.html](29-code.html): código com uma linha em destaque.

## Figura e lista

- [07-wireframe-icon-list.html](07-wireframe-icon-list.html): duas colunas, uma ilustração em arame e uma lista com ícone.
- [09-figure-numbered-legend.html](09-figure-numbered-legend.html): figura com legenda numerada.
- [19-screen-frame-list.html](19-screen-frame-list.html): moldura de tela ao lado de uma lista.
- [05-intersection-list.html](05-intersection-list.html): interseção de três círculos ao lado de uma lista.

## Diagramas

- [15-decision-flow.html](15-decision-flow.html): fluxo com decisão, irregular, com `.diagram` e `.wires`.
- [17-cycle-numbers.html](17-cycle-numbers.html): ciclo, ao lado de uma coluna de números.
- [21-hub-satellites.html](21-hub-satellites.html): centro e satélites.
- [41-architecture.html](41-architecture.html): arquitetura em três zonas.
- [13-swimlanes.html](13-swimlanes.html): raias.
- [14-hierarchy.html](14-hierarchy.html): hierarquia, com uma mensagem e quatro partes.
- [22-layers.html](22-layers.html): camadas.
- [40-funnel.html](40-funnel.html): funil.
- [42-matrix.html](42-matrix.html): matriz 2 × 2.
- [45-timeline.html](45-timeline.html): linha do tempo.

## Gráficos

Nestes o gráfico já está declarado, do jeito que o [CHARTS.md](../../../references/CHARTS.md) ensina: copie o casco, a posição e a forma da declaração, e troque o dado.

- [03-chart-area.html](03-chart-area.html): área com o último ponto em destaque. [38-chart-line.html](38-chart-line.html): linha longa com anotação.
- [32-chart-bars.html](32-chart-bars.html): barras com linha de referência. [33-chart-columns-list.html](33-chart-columns-list.html): colunas, ao lado de uma lista curta.
- [06-chart-range.html](06-chart-range.html): faixas. [35-chart-slope.html](35-chart-slope.html): inclinação. [36-chart-waterfall.html](36-chart-waterfall.html): cascata.
- [43-chart-series-numbers.html](43-chart-series-numbers.html): várias séries num painel, ao lado de números. O botão «Repetir» do painel não faz nada no kit: não o copie.
- [10-big-number-bars.html](10-big-number-bars.html): barras ao lado de um número gigante; o número é do slide, e o destaque das barras sai branco (`accent: false`) porque o acento já foi gasto nele. [34-chart-diverging.html](34-chart-diverging.html): divergente. [37-chart-share.html](37-chart-share.html): participação, com as listas do slide alinhadas sob cada parte.

## Pranchas da vitrine

Mostram o próprio kit e raramente servem a outro assunto: [23-showcase-type.html](23-showcase-type.html) (tipografia), [24-showcase-icons.html](24-showcase-icons.html) (ícones), [25-showcase-gallery.html](25-showcase-gallery.html) (galeria de miniaturas), [31-showcase-charts.html](31-showcase-charts.html) (formas de gráfico) e [39-showcase-diagrams.html](39-showcase-diagrams.html) (diagramas).
