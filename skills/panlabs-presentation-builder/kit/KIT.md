# O kit

O kit é aberto: você escreve HTML comum e compõe a área de conteúdo como o assunto pedir. O que ele dá são os tokens, o casco do slide, os papéis de texto e as peças que se repetem. Nada recusa marcação; quem protege o deck é a foto de cada slide e o seu olho nela.

Este catálogo diz o que cada classe faz e não repete marcação. O slide pronto de cada modelo está no [índice dos exemplos](examples/INDEX.md), e o gráfico declarado, no [guia de gráficos](../CHARTS.md). Toda classe e todo atributo do CSS do kit estão nomeados aqui.

## As regras do slide

1. **Título em uma linha**, frase curta, até 44 caracteres. **Subtítulo em uma linha**, até 95 caracteres. Os dois no alto.
2. **O conteúdo começa logo abaixo do subtítulo e ocupa a área útil inteira**: 1152 px de largura por 448 px de altura (417 px quando há linha de fonte). Nunca um bloco pequeno colado no pé com um vazio em cima. Desenhe grande; se sobrar altura, centralize, nunca alinhe embaixo.
3. **Pouco texto.** O slide é carregado pela figura: gráfico, diagrama, número, card. Rótulo curto, nenhuma frase longa dentro da figura. Os slides aprovados têm 60 palavras em média.
4. **Fundo chapado.** Sem gradiente, sem verde, sem serifa, sem sombra, sem emoji, sem itálico. Peso máximo 600.
5. **O acento aparece uma vez por slide**, no ponto que importa. O resto é branco e cinza.
6. **Cor e fonte vêm dos tokens**, nunca como literal. `style="…"` continua permitido para a geometria do que é único.
7. **O repertório das fontes é recortado**: letras latinas com acento do português, dígitos, pontuação comum e `× · – — « » ↑ ↓ − ° ± % …`. Não existem `→ ← ≠ ≤ ≥ ✓ ✗`: seta é desenho (`.to`, `.wires`).

## Tokens

`--bg` fundo · `--ink` tinta · `--mute` texto de apoio, rótulo e eixo · `--data-2` segundo tom · `--dim` tom apagado do gráfico · `--accent` acento · `--on-accent` texto sobre o acento · `--rule`, `--rule-weak`, `--rule-strong` fios · `--surface` superfície de card · `--surface-up` um degrau acima (linha destacada, hover) · `--bar` marca de dado neutra · `--accent-up`, `--bar-up` o acento e a marca um degrau acima (hover) · `--missing-edge`, `--missing-hatch` a borda e a hachura da lacuna · `--sans`, `--mono` fontes · `--ease` a curva do movimento.

## O casco

- **Slide** `<section class="slide">`: 1280 × 720, nunca redimensionado. `.on-accent` (fundo laranja) e `.on-white` (fundo branco) são os dois fundos de exceção, para transição e encerramento; eles redefinem os tokens, e toda peça acompanha.
- **Faixa de cabeçalho** `.head`: o montador a escreve a partir de `data-head`, com o contador à direita; `data-head-right` troca o contador por outro texto, e `data-head="none"` tira a faixa. Num deck com partes, a faixa leva a parte (`02 · A skill`). Num deck sem partes, leva o nome do deck em todo slide, e na capa `data-head-right` leva a data.
- **Título** `.title` e **subtítulo** `.subtitle`, uma linha cada. **Área de conteúdo** `.body`; num slide sem título (capa, afirmação, citação, transição, encerramento), `.body.bare`, sem a margem de cima. **Linha de fonte** `.source`, sob a área, em mono. **Fala** `<aside class="notes">`: nunca aparece no slide, e o palco a mostra a quem apresenta.
- **Capa**: `.body.bare.center` com o título em `.t-cover`, e um pé de duas pontas (`display:flex;justify-content:space-between`). A capa enche a largura pelas duas coisas, e o deck de prova saiu com a metade direita vazia porque não fez nenhuma. Medido a 196 px, a letra média da capa tem uns 90 px, e uma linha de 10 a 12 caracteres ocupa de 900 a 1100 dos 1152 px: «Um pedido, / um deck.» dá 902 e 722 px, e «Fora da / janela.», do deck de prova, 605 e 513, a metade. Quebre o título em linhas dessa medida e confira na foto que a mais longa passa de 900 px; um título que não chega lá pede outra redação, não outro tamanho de letra. No pé, a promessa vai à esquerda (`.p-24 .mute`, até 560 px) e a lista das partes à direita, em mono; sem partes, a promessa sozinha pode ir até 760 px e o pé direito fica vazio, sem outra linha em mono no lugar da lista; a largura vem do título. Modelo: [01-cover.html](examples/01-cover.html).

## Papéis de texto

- Inter, por tamanho: `.t-cover` 196 (capa) · `.t-part` 232 (transição) · `.t-close` 112 (encerramento) · `.t-statement` 92 (afirmação) · `.t-quote` 84 (citação) · `.t-num-xl` 208 (número de palco; aceita `font-size` de 150 a 208) · `.t-num` 64 (número em card) · `.t-40` `.t-34` `.t-26` `.t-24` (títulos de bloco, peso 600) · `.t-22` `.t-20` (rótulo de caixa, peso 500) · `.t-18` · `.lead` 32 · `.p-24` `.p-22` `.p-20` `.p-17` (texto corrido).
- **Número grande com mais de dois dígitos** continua em `.t-num-xl`, e o tamanho sai da largura da coluna. Medido a 208 px: um dígito tem uns 113 px, o «1» bem menos («167» dá 267 px, «469» dá 336), e o ponto de milhar e o «%» também ocupam («1.234» dá 450, «98%» 399); a 150 px tudo encolhe para 72% («469» dá 242, «1.234» 324). Numa `.figures` de três colunas cada número tem uns 296 px, e numa de quatro, uns 200. Três dígitos cabem a 208 numa coluna de 340 px ou mais, e a 150 numa faixa de três; quatro ou mais não cabem em coluna de faixa nem a 150: dê ao número uma coluna larga, como o slide 10 faz, ou escreva-o abreviado («12,5 mil», «125k»), na grafia que a prosa do deck usa.
- Cor: `.mute`, `.tone-2`, `.accent`. Numa afirmação em dois tons, a segunda frase leva `.tone-2`. `.nowrap` impede a quebra de linha.
- Paper Mono só em rótulo e metadado, de 12 a 15 px: `.label` (13), `.label-caps` (13, caixa alta), `.meta` (14), `.kicker` (15, caixa alta), `.tag` (etiqueta no acento). `.mono` é só a face, para um rótulo de tamanho próprio, como o de uma ligação de diagrama.

## Peças

- **Área de conteúdo**: `.body` é só a área. Diga o arranjo: `.center` (uma figura, centrada na altura), `.spread` (blocos separados até as bordas), `.row` (colunas lado a lado, vão de 48 px) ou `.grid` com `.cols-2`, `.cols-3`, `.cols-4` (as linhas dividem a altura).
- **Arranjo miúdo**: `.stack` empilha os filhos em coluna; `.gap-8`, `.gap-16`, `.gap-24`, `.gap-48` dão o vão entre eles; `.fill` ocupa o que sobra da linha ou da coluna.
- **Card** `.card`: superfície, fio e raio 8, conteúdo preso em cima e embaixo. `.card.is-accent` é o card no acento, um por slide. **Painel** `.panel`: a superfície e o fio do card sem o arranjo dele, para a moldura que você arranja por dentro.
- **Linhas com fio** `.rows`: cada filho é uma linha com fio em cima, e elas dividem a altura. `.is-key` destaca uma linha; `.rows.open` tira o fio de baixo da última. Serve a agenda, lista, tabela e comparação.
- **Faixa de números** `.figures`: colunas com fio vertical entre elas.
- **Rodapé de colunas** `.foot`: duas ou três colunas com fio em cima, para fechar um slide sem título.
- **Código** `.code`, com `.ln` (número da linha) e `.hl` (linha em destaque).
- **Ícone**: `<i data-icon="search" data-size="40"></i>`, com nomes do Lucide. O montador o troca por um `<svg class="icon">`; um nome que o conjunto não tem vira aviso e fica marcado no slide. Vai ao lado do texto, sem moldura. `.dot` é o disco numerado de 28 px, com o número em mono, para numerar ao lado do texto.
- **Lacuna** `.missing`, com a etiqueta `.missing-tag`: o fato de que o deck precisa e que nada deu, marcado no lugar onde ele estaria. Caixa tracejada com hachura e a etiqueta «Lacuna» em mono, nunca no acento. Serve a qualquer bloco e toma o lugar e o tamanho dele: dentro da coluna de um número, com a altura do número (135 px para um `.t-num-xl` de 150); no lugar da `figure` de um gráfico, com o `width` e o `height` da declaração e `flex:none`; como um card da grade; numa célula de tabela, com a largura da coluna. Vale também para o que não é número: a amostra não informada, o recorte que não fecha. Sob a etiqueta, uma linha curta pode dizer o que falta; tudo o que vai dentro sai numa placa do fundo, e a hachura não passa sob a letra. O exemplo 16 a desenha em geometria inline, de antes da classe: no deck, use a classe.

```html
<div class="missing" style="height:135px"><span class="missing-tag">Lacuna</span></div>
<div class="missing"><span class="missing-tag">Lacuna</span><span class="p-20">O gasto total não foi medido</span></div>
```

- **Nó** `.node`: a caixa de um diagrama. `.is-accent`, `.is-ghost` (tracejado) e `.decision` (losango). `<small>` dentro dele é a segunda linha. **Quanto texto cabe no losango**, medido com a Inter a 19 px e peso 600, em losangos de proporção 5 × 3 e com um décimo de folga até a borda: a linha tem a largura do losango menos 128 px (o `padding` de 64 de cada lado), e cabem 27 caracteres em três linhas num de 240 × 144; 27 em três no de 280 × 168 do exemplo 15, que usa 25; 36 em duas num de 320 × 192; 63 em três num de 360 × 216; 56 em duas num de 400 × 240. Uma linha a mais encosta na borda: encurte a pergunta ou alargue o losango.
- **Diagrama regular** `.flow`: cadeia de `.node` com `<i class="arrow"></i>` entre eles (o montador desenha a seta); `.flow.down` é vertical. Linha do tempo, camadas, raias, funil e matriz se montam com flex ou grid.
- **Diagrama irregular** `.diagram`: fluxo com decisão, ciclo, centro e satélites, arquitetura. Um hospedeiro de tamanho fixo (`style="width:1152px;height:400px"`), cada `.node` com `left`, `top`, `width` e `height` em px, e **um** `<svg class="wires">` por cima, nas coordenadas do hospedeiro, com um `<path>` por ligação. `class="arrowhead"` põe a ponta de seta; `.is-accent` e `.dashed` existem. `.node`, `.zone` e `.label` ficam absolutos sozinhos dentro do hospedeiro; `.placed` torna absoluto qualquer outro bloco, como um número solto. Modelo de centro e satélites: [21-hub-satellites.html](examples/21-hub-satellites.html). Rótulo de ligação é um `.label` posicionado.
- **Zona** `.zone`: o contorno tracejado de um agrupamento, com `left`, `top`, `width` e `height`. O nome dela é um `.label-caps.placed` dentro do canto de cima, 20 px à direita e 15 px abaixo da borda da zona, com `line-height:16px`; o primeiro nó da zona começa abaixo do nome. Modelo: [41-architecture.html](examples/41-architecture.html).
- **Ligação**: sai da borda de um nó e chega à borda do outro, sem atravessar nó nem texto. A ponta de seta avança 3 px além do fim do traço (o marcador tem 4 de comprimento e a referência no meio, e o traço de 1,5 px o escala): termine o `<path>` 4 px antes da borda de destino, e a ponta encosta nela sem entrar, como em [15-decision-flow.html](examples/15-decision-flow.html).
- **Gráfico**: nunca digite coordenada, tamanho de fonte nem cor. Declare dado, forma e destaque, e o montador desenha o SVG nas cores do fundo do slide. As nove formas, os campos de cada uma e os limites conhecidos estão em [CHARTS.md](../CHARTS.md). Declaração que não dá para desenhar vira aviso, e o lugar dele fica marcado no tamanho que a declaração pede. **Gráfico ao lado de lista** pede caixa de tamanho fixo: a `figure` leva `style="flex:none;align-self:center"`, e o `width` da declaração, somado ao vão e à lista, cabe nos 1152 px. Medido numa `.body.row`: sem isso a caixa estica até os 448 px da área, e o desenho, que tem a altura da declaração, fica preso no alto dela, desalinhado da lista. A lista leva `.fill`, para quebrar a linha em vez de passar da borda. Modelo: [33-chart-columns-list.html](examples/33-chart-columns-list.html).

```html
<figure class="chart"><script type="application/json">
{ "form": "bars", "width": 1152, "height": 400, … }
</script></figure>
```

## Passos

- **O passo é exceção.** Entra onde o slide desenha uma sequência que a fala percorre: um fluxo, um mecanismo em etapas, um antes e depois. Nunca em capa, citação, número grande, lista ou grade de cards. No máximo três avanços por slide, e no máximo um slide em cada quatro com passos; a checagem aponta o que passar disso.
- **Cada bloco diz em que passo entra:** `data-step="1"`, `data-step="2"`, `data-step="3"`, em números inteiros de 1 em diante e em sequência, sem pular: o palco conta os avanços pelo maior número, e o buraco vira avanço que não mostra nada (o montador avisa o número que não é inteiro e o que falta). O que não tem `data-step` está no passo zero, o slide como chega. O passo zero traz sempre o título e parte do conteúdo: o slide nunca chega vazio, e a checagem reprova o slide com passos que abre sem o título inteiro à vista ou com o corpo vazio.
- **Três entradas, escolhidas no bloco por `data-step-in`.** Surge, a padrão, sem atributo: o bloco espera escondido, 10 px abaixo do lugar, e sobe para ele. Acende, `data-step-in="light"`: o bloco espera no slide como fantasma, a 22% e sem cor, e acende na vez dele; serve quando a plateia precisa ver o desenho inteiro antes de a fala percorrê-lo. Foco, `data-step-in="focus"`: o bloco entra como o Surge e se apaga a 38% quando um passo seguinte chega, de modo que só o que está sendo dito fica aceso; marque todos os blocos da sequência com `focus`. Os valores são esses dois, em inglês; o nome antigo, `acende` ou `foco`, vira aviso do montador, e o bloco sobe como o Surge. O passo leva 360 ms na curva do kit.
- **Duas granularidades, que são só a forma de dividir os números.** Um passo por fala: os blocos que a mesma frase apresenta dividem o número (o nó, a seta que chega nele e o rótulo dele, todos em `data-step="2"`); é o ponto de partida quando o pedido não diz. Um passo por caixa: cada bloco ganha o seu número, e o slide pede um avanço por bloco; use quando a fala para em cada caixa.
- **O acento chega no último passo.** O bloco em `is-accent` é a conclusão da sequência; posto antes, ele responde à pergunta antes de a fala fazê-la.
- **O palco conduz.** Avançar revela o passo seguinte e voltar desfaz um; um ponto por avanço, ao lado do contador, mostra quantos passos o slide tem e em qual está. Quem chega ao slide vindo do seguinte o vê inteiro. O modo parado (`?still`), a visão geral e a impressão mostram tudo aceso, sem os pontos, e com movimento reduzido o passo troca sem transição. Um card ou nó com passo continua reagindo ao mouse.

## Reação ao mouse

- **Quatro peças reagem, sozinhas:** card, nó de diagrama (o losango também), linha de `.rows` e marca de gráfico. Sob o mouse a peça sobe um degrau: o bloco vai para `--surface-up`, o losango de 10% para 14% de branco, o bloco de acento para `--accent-up` (`#F98F6C`), a marca para o tom de cima do que a pinta. A borda não muda e os vizinhos não se apagam. Não é decisão por slide: não escreva hover, nem regra que mexa nele.
- **A tooltip do gráfico** mostra rótulo, valor e uma linha de contexto, presa à marca sob o mouse, e lê da marca `data-tip-label`, `data-tip` e `data-tip-context`, que o desenhador escreve em toda marca. A linha de contexto só faz conta sobre o dado do próprio slide, como a razão para o total ou a diferença para a média; nunca traz fato novo. Qual conta, a declaração escolhe em `context`, e cada forma tem a sua padrão: [CHARTS.md](../CHARTS.md).
- **Nenhum fato de que o argumento depende mora no hover.** Quem apresenta com passador não tem mouse: num dispositivo sem ponteiro que paire nada reage, o cursor parado some depois de 2,5 s e leva o destaque junto, e com movimento reduzido no sistema o destaque troca sem transição.

## O que o palco escreve

O palco marca o próprio estado com classes que nenhum slide escreve nem estiliza: `.stage` (o palco), `.is-current` (o slide à vista), `.is-still` (o modo parado), `.is-overview` (a visão geral, com `.is-focus` no slide escolhido), `.is-idle` (o cursor parado), `.is-on` e `.is-said` (o bloco de passo aceso e o já dito), `.stage-beats` (os pontos de passo), `.stage-notes` (a fala, com `.note-count` no «NN / NN» que a encabeça), `.stage-help` (a lista de teclas) e `.stage-tip`, `.stage-tip-label`, `.stage-tip-value`, `.stage-tip-context` (a tooltip do gráfico).
