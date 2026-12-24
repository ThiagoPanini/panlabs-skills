# Gráficos

Gráfico nunca é digitado. Na fonte do deck você declara **dado, forma e destaque** num JSON dentro de um `<figure class="chart">`, e o montador chama o `charts.py`, que desenha o SVG: escala, posição de rótulo e colisão de texto são dele. Na declaração não entra coordenada, tamanho de fonte nem cor.

```html
<figure class="chart"><script type="application/json">
{"form": "columns", "width": 720, "height": 400, "unit": "mil", "highlight": "com subagente", "data": [["sem subagente", 142], ["com subagente", 217]]}
</script></figure>
```

O SVG sai estático dentro do arquivo único, sem biblioteca de gráfico. Cada marca de dado carrega as três linhas da tooltip do palco: o rótulo em `data-tip-label`, o valor em `data-tip` e a linha de contexto em `data-tip-context`, uma conta sobre o dado da própria declaração, nunca um fato novo. Qual conta, o campo `context` escolhe.

Declaração que não dá para desenhar (forma que não existe, destaque que não casa com nenhum rótulo, campo obrigatório faltando) não para a montagem: sai um `warning:` que diz o que trocar, e o lugar do gráfico fica marcado no slide, no tamanho declarado. Campo que a forma não lê também vira aviso, seja um que nenhuma forma lê, como `color` ou `x0`, seja um que é de outra forma, como `sides` num `bars`, seja uma chave de linha de `data` que a forma não usa, como `data[0].color`: o gráfico sai desenhado e o campo é ignorado.

Para conferir uma declaração sozinha, da pasta da skill: `python3 scripts/charts.py --check < spec.json` imprime o SVG e audita o desenho pela largura estimada (texto fora da caixa, texto encostado em outro). Declaração que não dá para desenhar sai com código 2 e uma linha dizendo o que trocar, e isso vale para um tipo errado (`decimals` fora de um inteiro de 0 a 10, `x` que não é lista, `NaN` ou `Infinity` num valor, `null` numa forma que não o aceita), que nunca vira traceback. Sai com código 1 quando o desenho saiu mas a auditoria tem o que dizer: texto fora da caixa, o que o desenhador deixou de escrever e o campo que a forma ignora, as mesmas frases que o montador avisa.

## Cor e destaque

- A cor vem só dos tokens do kit. Num slide `on-accent` ou `on-white` o gráfico acompanha o fundo: o destaque, as marcas neutras, os fios e os rótulos mudam com ele.
- Uma série, ou uma categoria, leva o acento; o resto sai em branco e cinza.
- Quando o acento do slide já foi gasto fora do gráfico, num número grande ao lado, por exemplo, declare `"accent": false`, e o destaque sai branco.
- Rótulo direto, sem legenda. Título e fonte do dado são do slide, não do gráfico.

## Campos comuns

- `form`: uma das nove formas abaixo.
- `width`, `height`: a caixa, em px. O padrão é 1152 × 400, a altura que cabe sob o subtítulo com a linha de fonte e uma folga, e não a área útil inteira, que tem 448 px (417 com linha de fonte, como diz `assets/kit/KIT.md`): num slide sem linha de fonte declare até 448, e com ela até 417 (`spark`: 320 × 80). O gráfico ocupa a caixa toda, e o tipo encolhe sozinho em caixa pequena.
- `highlight`: o rótulo da categoria, ou o nome da série, que leva o acento. Tem de ser igual a um rótulo do dado. Uma lista destaca mais de um: o primeiro leva o acento, os outros ficam em branco, o resto em cinza.
- `accent`: `false` quando o acento do slide já foi gasto fora do gráfico. O destaque passa a ser branco.
- `unit`: a unidade, escrita uma vez. `"%"`, `"×"` e `"°"` colam no número, `"R$"` vem antes (numa faixa, antes dos dois números: «R$ 95 a R$ 300»), o resto vem depois com espaço (`"kB"`, `"h"`). Um multiplicador (`"k"`, `"M"`, `"B"`) não é unidade: declarado em `unit`, cola no número como o `suffix` («46k», não «46 k»).
- `suffix`: o sufixo que cola no número, sem espaço, antes da unidade: `125` com `"suffix": "k"` sai «125k», e com `"unit": "R$"` sai «R$ 125k». O valor do dado continua escrito sem o sufixo.
- `decimals`: casas decimais, um inteiro de 0 a 10; outro valor recusa o gráfico. Sem ele valem as do valor escrito com mais casas (`17.0` conta uma), até seis; um valor que nem seis casas distinguem de zero é recusado, e a saída é uma unidade menor ou o `decimals`.
- `about`: o que o gráfico mede, em poucas palavras. Não é desenhado: entra no `aria-label`, junto com o dado.
- `context`: a conta que a tooltip mostra sob o valor, sempre sobre o dado da declaração. `"total"` é a parte do total («40% do total»), e só vale quando as marcas são as partes de um todo: taxas, preços, anos e estoques não somam nada, e a conta daria um número que o dado nunca teve, então a declaração o pede, `"mean"` a diferença para a média das marcas do mesmo grupo («37,5 mil acima da média»), `"change"` a diferença para o valor de antes («+5 sobre 2024»), `"reference"` a diferença para a primeira referência declarada («58 kB abaixo de um deck inteiro») e `"span"` a amplitude de uma faixa. Cada forma aceita algumas e tem a sua padrão, a primeira da lista: `bars`, média, total ou referência; `columns`, média ou total (a linha de referência é do `bars`, do `line` e do `slope`: num `columns` o campo `reference` é ignorado e avisado); `share`, total (média quando a unidade é `%`) ou média; `waterfall`, total ou média, e o total da cascata diz de quantas parcelas é a soma; `diverging`, a parte da linha («5,3% de 19»); `line`, média, mudança ou referência; `spark`, média ou mudança; `slope`, mudança («+2,8 desde» a primeira coluna) ou média; `range`, a amplitude. Outro valor vira aviso, com as que a forma aceita.
- Uma linha de `data` é `["rótulo", valor]` ou `{"label": "rótulo", "value": valor}`. A forma longa é a que aceita `note` e `text`.
- Valor que falta: só `line` e `spark` aceitam `null` em `values`, e desenham o buraco (ver abaixo). Qualquer outra forma recusa o `null` («null is not valid in bars»): tire a linha. `NaN` e `Infinity` não valem em forma nenhuma, e o JSON que o Python escreve com eles tem de trocar o valor por um número ou por `null`.

Tudo o que o desenhador escreve sozinho sai no idioma do deck, o do `<title lang>`: o número (1.234,5 em português, 1,234.5 em inglês), o conector da faixa («a», «to»), a linha de contexto da tooltip («do total», «of total») e o rótulo acessível («Gráfico de barras», «Bar chart»), e português é o `lang` que começa por `pt`, inglês é qualquer outro, como na lista de teclas do palco. O que o autor escreve (rótulo, `about`, `text`, nota) fica como está. A diferença entre duas porcentagens sai em pontos percentuais («+3,4 p.p.», em inglês «+3.4 pp»), e o nome de coluna que entra numa frase da tooltip («até janeiro a outubro de 2026») vai com inicial minúscula em português, salvo palavra solta ou nome com outra maiúscula. Não escreva `→ ← ≠ ≤ ≥` num rótulo: as fontes embutidas não têm esses sinais.

Uma grafia de unidade por deck: o gráfico escreve o número como a prosa do deck o escreve. Se o texto diz «125k», o gráfico declara `"suffix": "k"`; se diz «125 mil», declara `"unit": "mil"`. Nunca as duas no mesmo deck.

Nenhum tamanho do desenhador desce abaixo de 12 px: caixa pequena desce até ele e para, e o aperto de muitas categorias numa caixa estreita também. O rótulo que não cabe a 12 é cortado com reticências ou suprimido, e a saída é uma caixa maior, ou menos categorias. Um nome cortado mantém três letras ao menos, e dois nomes que só diferem no fim são cortados no meio, para continuarem distintos; numa caixa em que as colunas de `columns` ou de `waterfall` não comportam três letras do nome, o desenhador recusa o gráfico (o montador avisa «chart not drawn») e a saída é a mesma: caixa mais larga, `bars` no lugar ou menos categorias.

Quando um texto não cabe, o desenhador encolhe, corta com reticências ou suprime o rótulo secundário, nessa ordem, e o valor suprimido continua na tooltip. Rótulo curto é o que evita os três. O que o desenhador deixa de escrever, ou prende por fio, não fica calado: o montador avisa, uma frase por tipo de perda, `slide N: chart drawn, but …`, e nomeia entre aspas o que saiu e a saída (a parte que não cabe e fica só na tooltip, o número ou o nome de uma linha, o nome de uma série da `line` que não acha lugar livre dentro do gráfico, o valor de um ponto, a nota sob o nome, que nunca desce de 12 px e sai inteira, com o aviso, quando as linhas ficam apertadas, e o número do `share` que não cabe sobre a parte e vai preso a ela por um fio). Na checagem de render, a régua `chart-labels` aponta, como indício, o que a foto deixa ver: nome ou valor que não está pintado, valor do outro lado da barra ou longe dela, dois textos colados e vão entre barras.

## Limites conhecidos

- **Caixa mínima.** Abaixo de 380 × 230 px o gráfico desenha, mas não lê no palco.
- **`share` com mais de cinco partes pede `bars`.** Com muitas partes os rótulos não cabem sobre as pequenas e são ligados por um fio quase horizontal.
- **`columns` e `line` põem as categorias em passo igual.** Anos ou meses com intervalos desiguais (2012, 2019, 2022, 2024, 2025) saem a distâncias iguais, e sete anos ocupam o mesmo espaço que um; o montador avisa, e a saída é `bars`, que lê como lista e não como escala, ou dizer no título que os intervalos diferem.
- **`line` não tem eixo y com escala.** Uma série longa sem `references` e sem `highlight` fica sem número nenhum na tela.
- **`null` no começo ou no fim de uma série.** A linha começa ou termina onde há valor, e o nome de uma série que termina em `null` fica na ponta direita da caixa, longe do fim da linha.
- **`line` com muitas séries.** Os nomes vão para a ponta direita, ligados por um fio, e um nome longo é cortado, porque a coluna de nomes não passa de 24% da largura.
- **`spark` não cresce.** O número é limitado a 44 px; numa caixa grande sobra espaço.
- **Nome longo em caixa pequena.** Em 560 × 300 um nome de quatro palavras é cortado no `slope` e no `diverging`. O desenho não quebra, mas o rótulo perde sentido: encurte-o.
- **`slope` com pontos juntos.** Os rótulos se afastam na vertical, sem fio de ligação; a ordem de cima para baixo é mantida.

## `bars` — barras horizontais

Para comparar categorias, principalmente com nome longo ou mais de seis linhas.

- `data`: as linhas, na ordem em que aparecem. Valor negativo vai para a esquerda do zero. As linhas não ganham vão nem rótulo de grupo: uma ordem que não é a do valor lê como aleatória, e a soma que o subtítulo cita fica invisível, então ordene por valor ou faça um gráfico por grupo.
- `max`: o topo da escala, de `bars` e de `columns`. Sem ele a escala vai de zero ao maior valor, e uma barra de 47% ocupa a caixa toda; para uma parte de um todo, ou uma taxa que tem teto, declare `"max": 100`. Um valor acima do `max` faz o desenhador recusar o gráfico, e a saída é subir o `max` ou tirá-lo.
- `reference`: `{"value": 109, "label": "um deck inteiro"}` desenha a linha tracejada de referência, com o rótulo no alto.
- Nome longo ou caixa estreita: o nome sobe para cima da barra e o valor vai para a direita, sozinho. O vão da barra ao nome seguinte é o dobro do vão do nome à própria barra; se as barras só coubessem mais finas que 6 px, os nomes ficam ao lado das barras.
- Com `reference`, o valor que a linha cortaria salta para depois dela só se o salto for curto; senão fica junto da barra e a linha é interrompida atrás dele.
- Poucas linhas numa caixa alta: as barras engrossam até 44 px (56 com o nome ao lado) e, passado disso, as linhas deixam de se afastar, e o bloco fica centrado na caixa; o vão entre duas barras não passa de uma espessura e meia.

```json
{"form": "bars", "unit": "kB", "highlight": "SVG próprio da skill", "data": [["SVG próprio da skill", 0], ["uPlot", 51], ["Chart.js", 213], ["Highcharts", 280], ["ECharts", 1122], ["Plotly", 4821]], "reference": {"value": 109, "label": "um deck inteiro"}}
```

## `columns` — colunas

Para duas a seis categorias de nome curto. Com até três, o valor de cada coluna vira o número grande.

- `data`: as colunas. Valor negativo desce do eixo. O rótulo é uma categoria: anos ou meses com intervalos desiguais saem em passo igual (ver Limites conhecidos). `max` fixa o topo da escala, como em `bars`.

```json
{"form": "columns", "width": 780, "height": 404, "highlight": "slide de afirmação e prova", "data": [["slide comum, com tópicos", 41.5], ["slide de afirmação e prova", 21.2]]}
```

## `line` — linha, área e várias séries

Para evolução. Até oito pontos, cada ponto ganha o valor escrito e o destaque ganha o número grande; acima disso só o destaque é escrito. Os valores ficam todos do mesmo lado dos pontos, acima ou, se acima não couber, abaixo; só quando nenhum lado serve o desenhador reserva uma linha de espaço sob o menor valor e refaz a conta.

- `values`: uma série. `series`: várias, cada uma `{"name": "…", "values": […]}`; `"reference": true` numa série a desenha tracejada. Um ponto que falta é `null`: a linha se interrompe ali (e a área, sob ela), nenhum ponto é desenhado, e a tooltip do lugar diz «sem dado». A média e a mudança da tooltip contam só os pontos que têm valor, e a mudança de um ponto depois do buraco é sobre o último que tem valor. A série precisa de dois números ao menos, e destacar um ponto que falta é recusado.
- `x`: o rótulo de cada ponto, uma categoria e não uma escala: os pontos ficam em passo igual, qualquer que seja o intervalo entre os anos ou os meses escritos. `ticks: false` esconde esses rótulos sem tirar o nome dos pontos.
- `area`: `true` preenche sob a linha.
- `highlight`: com uma série, o rótulo de `x` do ponto em destaque; com várias, o nome da série. `highlight_point` marca um ponto da série em destaque, pelo rótulo de `x`, e só vale com várias séries (com uma, o `highlight` já nomeia o ponto). `highlight_label` troca o texto escrito ao lado do ponto, e só vale com uma série. Cada um fora do seu caso sai no aviso de campo ignorado.
- `references`: `[{"value": 41.5, "label": "slide comum, no estudo"}]`, linhas horizontais tracejadas; o valor é escrito depois do rótulo.
- `groups`: `[{"label": "01 · o problema", "count": 8}, …]` divide o eixo em trechos, no lugar dos rótulos de `x`; os `count` somam o número de pontos.
- `axes`: `{"x": "tempo", "y": "fim"}` nomeia os eixos.
- `from_zero`: `false` aproxima a escala do dado. O padrão começa no zero.

```json
{"form": "line", "unit": "%", "area": true, "x": ["2023", "2024", "2025", "2026"], "values": [18, 23, 34, 44], "highlight": "2026"}
```

```json
{"form": "line", "width": 380, "height": 230, "unit": "%", "x": ["0%", "20%", "40%", "60%", "80%", "100%"], "series": [{"name": "curva do kit", "values": [0, 75, 93, 99, 100, 100]}, {"name": "linear", "values": [0, 20, 40, 60, 80, 100], "reference": true}], "highlight": "curva do kit", "highlight_point": "20%", "axes": {"x": "tempo", "y": "fim"}, "ticks": false}
```

## `share` — participação

Para as partes de um todo, até cinco. Acima disso use `bars`.

- `data`: as partes, na ordem da barra. O número grande é o valor, e o percentual é calculado; com `unit: "%"` o valor já é o percentual, sobre 100: se a soma fica abaixo de 100 (com um ponto de folga para o arredondamento), o que falta vira uma parte sem nome, a mais apagada, com o número e a tooltip «Restante» («Rest» num deck em inglês); acima de 100 o desenhador recusa o gráfico, porque as partes de um todo não passam dele, e respostas que se sobrepõem, como numa pesquisa de múltipla escolha, pedem `bars`. Dois números grandes vizinhos ficam a meio corpo um do outro, no mínimo; para isso o texto encolhe, a menor parte sem destaque perde o nome e o percentual e fica só com o número, ligado à parte por um fio, e o número desce até 20 px; só então a menor parte sai do slide, e o valor dela fica na tooltip.

```json
{"form": "share", "height": 268, "accent": false, "highlight": "modelos de slide", "data": [["modelos de slide", 21], ["diagramas", 14], ["gráficos", 10]]}
```

## `slope` — inclinação

Para o antes e o depois de poucas séries, quando o que importa é quem subiu e quem desceu.

- `columns`: o nome dos dois momentos.
- `data`: `{"label": "…", "values": [antes, depois]}` ou `["rótulo", antes, depois]`.
- `reference`: `{"value": 4.5, "label": "mínimo para texto"}`, uma linha tracejada entre os dois momentos.

```json
{"form": "slope", "height": 396, "columns": ["Tema antigo · fundo #141414", "Paleta nova · fundo #0A0A0A"], "data": [{"label": "Tinta", "values": [17.0, 19.8]}, {"label": "Apoio", "values": [7.2, 6.1]}, {"label": "Acento", "values": [7.0, 7.5]}], "highlight": ["Acento", "Tinta"], "reference": {"value": 4.5, "label": "mínimo para texto"}}
```

## `waterfall` — cascata

Para mostrar de que parcelas um total é feito, ou o que levou de um valor a outro.

- `data`: as parcelas, em ordem. Parcela negativa desce.
- `total`: o nome da coluna de fechamento, somada pelo desenhador (padrão `"Total"`); `false` a tira.
- `start`: `{"label": "Receita", "value": 1200}`, uma coluna de partida antes das parcelas.

```json
{"form": "waterfall", "height": 396, "unit": "kB", "data": [["Fontes", 34.1], ["Tema", 17.7], ["Palco", 4.3], ["Slides", 53.2]], "total": "Total", "highlight": "Slides"}
```

## `diverging` — divergente

Para dois lados opostos por categoria: a favor e contra, ganho e perda.

- `sides`: o nome do lado esquerdo e o do direito.
- `data`: `{"label": "…", "note": "…", "values": [esquerda, direita]}`, os dois sem sinal; ou `{"label": "…", "value": -12}`, um número com sinal: a barra vai para o lado dele, e o número, quando negativo, fica na ponta esquerda da barra (o positivo fica na coluna da direita). `note` é a linha de apoio sob o nome.

```json
{"form": "diverging", "height": 404, "sides": ["contra", "a favor"], "data": [{"label": "Coerência", "note": "cortar o acessório", "values": [1, 18]}, {"label": "Sinalização", "note": "destacar o essencial", "values": [2, 26]}, {"label": "Redundância", "note": "não repetir a fala na tela", "values": [4, 8]}], "highlight": "Sinalização"}
```

## `range` — faixas

Para intervalos numa mesma escala: estimativas, mínimo e máximo, prazo.

- `data`: `{"label": "…", "from": 1, "to": 8}` para uma faixa, `{"label": "…", "value": 80}` para um ponto. `note` é a linha de apoio sob o nome, e `text` troca o que é escrito ao lado da marca (`"45 min a 2 h"`). Os valores ficam todos à direita das marcas, e a escala cede a largura que for preciso para a linha mais longa também caber ali.
- A linha em destaque ganha o número grande.

```json
{"form": "range", "unit": "h", "decimals": 0, "data": [{"label": "Com modelo pronto", "note": "Venngage", "from": 0.75, "to": 2, "text": "45 min a 2 h"}, {"label": "Do zero, por um designer", "note": "Venngage", "from": 1, "to": 8}, {"label": "Deck de 20 slides para uma hora de fala", "note": "Carmen Simon", "value": 80}], "highlight": "Deck de 20 slides para uma hora de fala"}
```

## `spark` — minigráfico

Para a forma de uma série ao lado de um número ou dentro de uma célula, sem eixo.

- `values`: a série; um ponto que falta é `null`, como na `line`, e o minigráfico se interrompe ali, com «sem dado» na tooltip. `x` é opcional e só nomeia os pontos na tooltip.
- `highlight`: `"last"` (padrão), `"first"`, `"max"`, `"min"` ou um rótulo de `x`. O ponto ganha o acento e o valor é escrito à direita. Os nomes são esses, em inglês; o nome em português (`"último"`, `"primeiro"`, `"máximo"`, `"mínimo"`) vira aviso que diz o novo, e o minigráfico não é desenhado até a troca.

```json
{"form": "spark", "width": 190, "height": 40, "values": [12, 15, 11, 17, 14, 19, 16, 21, 18, 24]}
```
