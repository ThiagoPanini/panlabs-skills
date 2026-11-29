# O kit

O kit é aberto: você escreve HTML comum e compõe a área de conteúdo como o assunto pedir. O que ele dá são os tokens, o casco do slide, os papéis de texto e as peças que se repetem. Nada recusa marcação; quem protege o deck é a foto de cada slide e o seu olho nela.

## As regras do slide

1. **Título em uma linha**, frase curta, até 44 caracteres. **Subtítulo em uma linha**, até 95 caracteres. Os dois no alto.
2. **O conteúdo começa logo abaixo do subtítulo e ocupa a área útil inteira**: 1152 px de largura por 448 px de altura (417 px quando há linha de fonte). Nunca um bloco pequeno colado no pé com um vazio em cima. Desenhe grande; se sobrar altura, centralize, nunca alinhe embaixo.
3. **Pouco texto.** O slide é carregado pela figura: gráfico, diagrama, número, card. Rótulo curto, nenhuma frase longa dentro da figura. Os slides aprovados têm 60 palavras em média.
4. **Fundo chapado.** Sem gradiente, sem verde, sem serifa, sem sombra, sem emoji, sem itálico. Peso máximo 600.
5. **O acento aparece uma vez por slide**, no ponto que importa. O resto é branco e cinza.
6. **Cor e fonte vêm dos tokens**, nunca como literal. `style="…"` continua permitido para a geometria do que é único.
7. **O repertório das fontes é recortado**: letras latinas com acento do português, dígitos, pontuação comum e `× · – — « » ↑ ↓ − ° ± % …`. Não existem `→ ← ≠ ≤ ≥ ✓ ✗`: seta é desenho (`.to`, `.wires`).

## Tokens

`--bg` fundo · `--ink` tinta · `--mute` texto de apoio, rótulo e eixo · `--data-2` segundo tom · `--accent` acento · `--on-accent` texto sobre o acento · `--rule`, `--rule-weak`, `--rule-strong` fios · `--surface` superfície de card · `--surface-up` um degrau acima (linha destacada, hover) · `--bar` marca de dado neutra · `--accent-up`, `--bar-up` o acento e a marca um degrau acima (hover) · `--sans`, `--mono` fontes.

## Papéis de texto

- Inter, por tamanho: `.t-cover` 196 (capa) · `.t-part` 232 (transição) · `.t-close` 112 (encerramento) · `.t-statement` 92 (afirmação) · `.t-quote` 84 (citação) · `.t-num-xl` 208 (número de palco; aceita `font-size` de 150 a 208) · `.t-num` 64 (número em card) · `.t-40` `.t-34` `.t-26` `.t-24` (títulos de bloco, peso 600) · `.t-22` `.t-20` (rótulo de caixa, peso 500) · `.t-18` · `.lead` 32 · `.p-24` `.p-22` `.p-20` `.p-17` (texto corrido).
- Cor: `.mute`, `.tone-2`, `.accent`. Numa afirmação em dois tons, a segunda frase leva `.tone-2`.
- Paper Mono só em rótulo e metadado, de 12 a 15 px: `.label` (13), `.label-caps` (13, caixa alta), `.meta` (14), `.kicker` (15, caixa alta), `.tag` (etiqueta no acento).

## Peças

- **Área de conteúdo**: `.body` é só a área. Diga o arranjo: `.center` (uma figura, centrada na altura), `.spread` (blocos separados até as bordas), `.row` (colunas lado a lado, vão de 48 px) ou `.grid` com `.cols-2`, `.cols-3`, `.cols-4` (as linhas dividem a altura).
- **Card** `.card`: superfície, fio e raio 8, conteúdo preso em cima e embaixo. `.card.is-accent` é o card no acento, um por slide.
- **Linhas com fio** `.rows`: cada filho é uma linha com fio em cima, e elas dividem a altura. `.is-key` destaca uma linha. Serve a agenda, lista, tabela e comparação.
- **Faixa de números** `.figures`: colunas com fio vertical entre elas.
- **Rodapé de colunas** `.foot`: duas ou três colunas com fio em cima, para fechar um slide sem título.
- **Código** `.code`, com `.ln` (número da linha) e `.hl` (linha em destaque).
- **Ícone**: `<i data-icon="search" data-size="40"></i>`, com nomes do Lucide. O montador desenha; um nome que o conjunto não tem vira aviso e fica marcado no slide. Vai ao lado do texto, sem moldura.
- **Nó** `.node`: a caixa de um diagrama. `.is-accent`, `.is-ghost` (tracejado) e `.decision` (losango). `<small>` dentro dele é a segunda linha.
- **Diagrama regular** `.flow`: cadeia de `.node` com `<i class="to"></i>` entre eles (o montador desenha a seta); `.flow.down` é vertical. Linha do tempo, camadas, raias, funil e matriz se montam com flex ou grid.
- **Diagrama irregular** `.diagram`: fluxo com decisão, ciclo, centro e satélites, arquitetura. Um hospedeiro de tamanho fixo (`style="width:1152px;height:400px"`), cada `.node` com `left`, `top`, `width` e `height` em px, e **um** `<svg class="wires">` por cima, nas coordenadas do hospedeiro, com um `<path>` por ligação. `class="to"` põe a ponta de seta; `.is-accent` e `.dashed` existem. Rótulo de ligação é um `.label` posicionado. `.zone` é o contorno tracejado de um agrupamento. Faça a conta: a ligação sai da borda de um nó e chega à borda do outro, e não atravessa nó nem texto.
- **Gráfico**: nunca digite coordenada, tamanho de fonte nem cor. Declare dado, forma e destaque, e o montador desenha o SVG nas cores do fundo do slide. As nove formas, os campos de cada uma e os limites conhecidos estão em [CHARTS.md](../CHARTS.md). Declaração que não dá para desenhar vira aviso, e o lugar dele fica marcado no tamanho que a declaração pede.

```html
<figure class="chart"><script type="application/json">
{ "form": "bars", "width": 1152, "height": 400, … }
</script></figure>
```

## Passos

- **O passo é exceção.** Entra onde o slide desenha uma sequência que a fala percorre: um fluxo, um mecanismo em etapas, um antes e depois. Nunca em capa, citação, número grande, lista ou grade de cards. No máximo três avanços por slide, e no máximo um slide em cada quatro com passos; a checagem aponta o que passar disso.
- **Cada bloco diz em que passo entra:** `data-step="1"`, `data-step="2"`, `data-step="3"`. O que não tem `data-step` está no passo zero, o slide como chega. O passo zero traz sempre o título e parte do conteúdo: o slide nunca chega vazio, e a checagem reprova o slide com passos que abre sem o título à vista.
- **Três entradas, escolhidas no bloco por `data-step-in`.** Surge, a padrão, sem atributo: o bloco espera escondido, 10 px abaixo do lugar, e sobe para ele. `data-step-in="acende"`: o bloco espera no slide como fantasma, a 22% e sem cor, e acende na vez dele; serve quando a plateia precisa ver o desenho inteiro antes de a fala percorrê-lo. `data-step-in="foco"`: o bloco entra como o Surge e se apaga a 38% quando um passo seguinte chega, de modo que só o que está sendo dito fica aceso; marque todos os blocos da sequência com `foco`. O passo leva 360 ms na curva do kit.
- **Duas granularidades, que são só a forma de dividir os números.** Um passo por fala: os blocos que a mesma frase apresenta dividem o número (o nó, a seta que chega nele e o rótulo dele, todos em `data-step="2"`); é o ponto de partida quando o pedido não diz. Um passo por caixa: cada bloco ganha o seu número, e o slide pede um avanço por bloco; use quando a fala para em cada caixa.
- **O acento chega no último passo.** O bloco em `is-accent` é a conclusão da sequência; posto antes, ele responde à pergunta antes de a fala fazê-la.
- **O palco conduz.** Avançar revela o passo seguinte e voltar desfaz um; um ponto por avanço, ao lado do contador, mostra quantos passos o slide tem e em qual está. Quem chega ao slide vindo do seguinte o vê inteiro. O modo parado (`?still`), a visão geral e a impressão mostram tudo aceso, sem os pontos, e com movimento reduzido o passo troca sem transição. Um card ou nó com passo continua reagindo ao mouse.

## Reação ao mouse

- **Quatro peças reagem, sozinhas:** card, nó de diagrama, linha de `.rows` e marca de gráfico. Sob o mouse a peça sobe um degrau: o bloco vai para `--surface-up`, o bloco de acento para `--accent-up` (`#F98F6C`), a marca para o tom de cima do que a pinta. A borda não muda e os vizinhos não se apagam. Não é decisão por slide: não escreva hover, nem regra que mexa nele.
- **A tooltip do gráfico** mostra rótulo, valor e uma linha de contexto, presa à marca sob o mouse, e lê da marca `data-tip-label`, `data-tip` e `data-tip-context`. A linha de contexto só faz conta sobre o dado do próprio slide, como a razão para o total ou a diferença para a média; nunca traz fato novo.
- **Nenhum fato de que o argumento depende mora no hover.** Quem apresenta com passador não tem mouse: num dispositivo sem ponteiro que paire nada reage, o cursor parado some depois de 2,5 s e leva o destaque junto, e com movimento reduzido no sistema o destaque troca sem transição.
