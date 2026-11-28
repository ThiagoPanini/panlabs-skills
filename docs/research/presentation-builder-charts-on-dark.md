# Gráficos e visualização de dados num deck escuro de pouco texto

Laudo de pesquisa, 2026-11-27. Convenção: **[visto]** é o que li na fonte citada ou medi nesta máquina; **[inferido]** é conclusão minha a partir do visto; **Sugestão** é opinião, no máximo uma por tema, e não é decisão.

## Resumo

- As referências organizam o repertório pela pergunta: nove famílias no Financial Times, cinco comparações em Zelazny. A skill cobre hoje três (magnitude, mudança no tempo, parte do todo), com série única e sem valor negativo; ficam de fora antes e depois, desvio, decomposição, distribuição e relação.
- As práticas de palco convergem em cinco pontos nas fontes lidas: título que afirma, uma ideia lida em três segundos, rótulo direto no lugar da legenda, uma série em cor contra o resto em cinza, e tetos baixos de quantidade (quatro linhas, cinco fatias).
- Em fundo escuro, as fontes pedem fundo dessaturado e muito escuro (cinza quase preto, não preto puro), cor de dado mais clara que a do tema claro, e escala sequencial em que o tom mais claro é o maior valor.
- Tirar o verde ajuda mais do que restringe: ele é o principal risco de daltonismo nas fontes, e azul com laranja é o par mais seguro. O risco que sobra é o par de mesma luminância: o acento e o azul do tema atual têm 1,35:1 entre si.
- Sem gradiente, a escala sequencial se faz em degraus de claridade de um matiz só; o Carbon proíbe textualmente trocar a paleta sequencial por gradiente.
- Há três caminhos técnicos: SVG próprio no build (zero byte de runtime, o de hoje), biblioteca no build emitindo SVG, e biblioteca embutida no deck (de 51 kB a 4,8 MB minificados, contra um deck compilado de cerca de 109 kB).
- Licença tira duas candidatas do caminho sem atrito: ApexCharts (gratuita só abaixo de US$ 2 milhões de receita) e Highcharts (paga para uso comercial). As outras medidas são MIT, ISC, BSD-3-Clause ou Apache-2.0.

## 1. Repertório de formas pela pergunta que o dado responde

[visto] O Visual Vocabulary do Financial Times agrupa as formas em nove categorias, pelo padrão que o dado mostra: Deviation, Correlation, Ranking, Distribution, Change over Time, Part-to-whole, Magnitude, Flow e Spatial (https://github.com/Financial-Times/chart-doctor/blob/main/visual-vocabulary/README.md). O chart guide do storytelling with data lista 21 formas, entre elas bullet graph, slopegraph, waterfall, square area e unit chart (https://www.storytellingwithdata.com/chart-guide). A tabela cruza as duas listas com o que a skill desenha hoje, lido em `skills/panlabs-presentation-builder/SKILL.md`, linha 183.

| Pergunta que o dado responde | Formas nas referências | Na skill hoje |
| --- | --- | --- |
| Quanto é? (um ou dois números) | simple text; sparkline | `sparkline` |
| Quem é maior, e em que ordem? | ordered bar, ordered column, lollipop, paired bar | `bars-h`, `bars-v` |
| Como mudou no tempo? | line, column, area | `line`, `area`, `bars-v` |
| O que mudou entre dois momentos? | slope (slopegraph) | não |
| Como o todo se divide? | proportional stacked bar, pie, donut, treemap, gridplot | `share` |
| Quanto ficou acima ou abaixo de uma referência? | diverging bar, surplus/deficit filled line, bullet graph | não |
| De que parcelas o total é feito? | waterfall | não |
| Como os valores se espalham? | histogram, boxplot, dot strip plot | não |
| Duas medidas andam juntas? | scatterplot, bubble | não |
| Para onde vai o volume? | sankey | não |

- [visto] O FT põe duas ressalvas no próprio vocabulário: em Part-to-whole, se só o tamanho dos componentes importa, um gráfico de magnitude pode servir melhor; e Spatial só quando a localização importa mais do que qualquer outra coisa.
- [visto] Zelazny organiza por cinco comparações (component, item, time series, frequency distribution, correlation), e a mensagem vem antes da comparação. Conheço só pelo sumário do livro, lido por trecho de busca: https://www.oreilly.com/library/view/the-say-it/9780071474702/ch02.html
- [visto] Com um ou dois números, «showing the numbers themselves can be much more powerful than burying them in a table or graph» (Knaflic): https://www.storytellingwithdata.com/blog/2012/06/power-of-simple-text
- [visto] Tufte define a sparkline como «small intense, simple, word-sized graphic with typographic resolution», com cor contida e um ponto colorido amarrado a um número: https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/
- [visto] Na skill, a série é única, `<li mark>` destaca um ponto, valor negativo reprova e a proporção tem de somar cem.
- [visto] O vocabulário do FT é «Copyright © The Financial Times Limited, all rights reserved»: referência de classificação, não material a reproduzir.
- [inferido] As lacunas que decorrem da tabela: comparação de várias séries no mesmo eixo, dois momentos lado a lado, valor negativo contra uma referência e decomposição de um total. Sankey fica na fronteira com a pesquisa de diagramas.

**Sugestão (repertório).** Levar ao protótipo primeiro as formas que respondem perguntas de argumento: slope para antes e depois, diverging bar para desvio, linha com várias séries e uma destacada, e waterfall. Distribuição e relação ficam para uma segunda leva: pedem mais leitura do que o palco dá.

## 2. Práticas que fazem o gráfico ler no palco

- **Título é a afirmação.** [visto] «Give the main statement first and the precise data explanation later» (Lisa Charlotte Muth, Datawrapper, 2022-09-28, https://www.datawrapper.de/blog/text-in-data-visualizations). A Government Analysis Function britânica pede dois títulos, um de manchete e um subtítulo estatístico formal (2022-05-19, https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/).
- **Uma ideia, três segundos.** [visto] O Glance Test da Duarte pergunta se a plateia entende o ponto do slide em três segundos ou menos, e pede um único ponto por slide: https://www.duarte.com/resources/slide-glance-test/
- **Rótulo direto, sem legenda.** [visto] «Place the words that explain your chart elements as close to those elements as possible», tirando a chave de cor (Muth, mesma URL de 2022-09-28). A Analysis Function manda evitar legenda «unless necessary» e rotular a linha no próprio gráfico ou no fim dela, à direita. Okabe e Ito pedem o mesmo por causa do daltonismo: https://jfly.uni-koeln.de/color/
- **Uma série em cor, o resto em cinza.** [visto] «Gray is a storytelling tool»: acinzentar tudo e devolver cor só ao que interessa; para tirar ênfase, versão menos saturada do mesmo matiz, porque matiz novo sinaliza outra categoria (Muth, 2023-07-24, https://www.datawrapper.de/blog/emphasize-with-color-in-data-visualizations). A Analysis Function chama isso de focus chart e o restringe ao caso em que a história é sobre uma série contra um grupo. O storytelling with data acrescenta pintar a palavra-chave do texto com a cor da marca: https://www.storytellingwithdata.com/blog/apply-color-thoughtfully-in-your-graphs
- **Tetos de quantidade.** [visto] Na Analysis Function: no máximo quatro linhas, quatro barras por grupo e quatro categorias por pilha; pizza só com cinco categorias ou menos, que somem um todo e tenham uma dominante; cerca de dez linhas de grade no máximo.
- **Anotação curta e colada no dado.** [visto] «Use annotations if they will help to tell the story», concisas, perto do ponto e sem excesso (Analysis Function). Muth pede só dois níveis de hierarquia de texto: o maior e de mais contraste para o que importa, pequeno e cinza para fonte e nota.
- **Eixo e número.** [visto] Barra nunca quebra o eixo numérico; linha pode, com a quebra marcada (Analysis Function). Não girar rótulo de eixo, e trocar coluna por barra se o rótulo for longo; unidade junto do rótulo; sem precisão desnecessária (Muth, 2022-09-28).
- **Sem enfeite.** [visto] A Analysis Function manda evitar fundo sombreado, borda, textura, sombra, 3D e marcador desnecessário na linha.
- **Construção em passos.** [visto] Ao vivo, Knaflic começa por «a blank graph» e depois mostra «only the data that is relevant to the specific point I am making»; a versão que circula é outra, anotada: https://www.storytellingwithdata.com/blog/2014/06/leveraging-animation-what-you-present. O resto de movimento pertence à outra pesquisa.
- [inferido] Em fundo escuro o texto pequeno é o que perde primeiro. Piepenbrock, Mayr e Buchner mediram revisão de texto melhor em polaridade positiva, escuro sobre claro (Ergonomics, 2014, lido só pelo resumo: https://informahealthcare.com/doi/abs/10.1080/00140139.2014.948496). O estudo é de leitura em monitor, não de palco: a consequência «menos rótulos, e maiores» é minha.

**Sugestão (práticas).** Decidir olhando: desenhar a mesma série de dois jeitos no protótipo, com legenda e todas as séries coloridas, e com rótulo direto e uma série em acento sobre cinza.

## 3. Cor em fundo escuro, sem verde e sem gradiente

- **Fundo.** [visto] «Your background color should be desaturated, and either very bright or very dark»; quem começa usa preto puro, quem tem prática suaviza para cinza muito escuro (Muth, 2022-06-30, https://www.datawrapper.de/blog/background-color-of-data-visualizations). O Material Design recomenda #121212 e diz que cor saturada produz vibração óptica contra fundo escuro (lido por trecho de busca): https://m2.material.io/design/color/dark-theme. O tema `panlabs` atual usa `--surface: #141414`.
- **Fundo em sites reais.** [visto] No A1 Gallery, seções escuras com dado mediram #0b0c14 (Better Stack), #16120f (Overmind), #100e11 (Primora) e #000000 (Basedash): https://www.a1.gallery/website/better-stack e as páginas irmãs `overmind`, `primora` e `basedash`.
- **Cor de dado.** [visto] O modo escuro da Datawrapper preserva o contraste de cada elemento contra o fundo: a cor escura no claro vira clara no escuro (2022-01-26, https://www.datawrapper.de/blog/dark-mode-for-embedded-visualizations). O Carbon da IBM tem uma paleta categórica por tema: a clara abre com Purple 70 #6929c4 e Cyan 50 #1192e8; a escura, com Purple 60 #8a3ffc e Cyan 40 #33b1ff, sempre um degrau mais claro (https://raw.githubusercontent.com/carbon-design-system/carbon-website/main/src/data/data-visualization/palettes.js).
- **Sequencial e gradiente.** [visto] «In dark themes, the lightest color denotes the largest values»; «Never use a gradient in place of a sequential palette»; gradiente só numa visualização de categoria única, e múltiplos gradientes são desencorajados (https://carbondesignsystem.com/data-visualization/color-palettes/).
- **Sem verde.** [visto] «you can neither combine green with orange/red nor with blue of the same lightness»; azul é o matiz mais seguro, e azul com laranja ou vermelho é a combinação mais segura; «You can use any colors you like as long as they vary by lightness» (Muth, 2020-06-23, https://www.datawrapper.de/blog/colorblindness-part2). Okabe e Ito acrescentam «Avoid using red characters on dark background» e que linha mais grossa e símbolo maior ajudam a distinguir cor (https://jfly.uni-koeln.de/color/).
- **Contraste mínimo.** [visto] A WCAG 2.1, critério 1.4.11, pede 3:1 das partes do gráfico necessárias ao entendimento contra a cor adjacente; se rótulo e valor já estão escritos, a marca fica dispensada (https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast.html).

[visto] Contraste calculado nesta máquina pela fórmula da WCAG (https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio), contra o `--surface: #141414` do tema atual:

| Cor | Hex | Contraste |
| --- | --- | --- |
| `--ink` (tema atual) | #F4F6FA | 17,03 |
| `--content-1`, azul (tema atual) | #93BBFF | 9,47 |
| `--ink-muted` (tema atual) | #A0A2A6 | 7,21 |
| `--accent`, laranja (tema atual) | #F77C55 | 6,99 |
| Carbon Purple 30 | #d4bbff | 10,84 |
| Carbon Magenta 40 | #ff7eb6 | 7,82 |
| Carbon Blue 50 | #4589ff | 5,51 |
| Carbon Purple 60 | #8a3ffc | 3,68 |
| Cinza de contexto | #737373 | 3,89 |
| Cinza de contexto | #595959 | 2,63 |

- [visto] O `--accent` e o `--content-1` atuais têm 1,35:1 entre si: separam-se só por matiz, e em escala de cinza viram a mesma cor. O `--content-2` atual é verde (#75D78D).
- [inferido] Sem verde e sem teal sobram cinco famílias de matiz (azul e ciano, roxo, magenta, laranja e vermelho, amarelo), onze das catorze cores da sequência escura do Carbon: mais do que um deck de uma série em destaque precisa.
- [inferido] O cinza de contexto tem uma tensão: quanto mais escuro, mais o acento salta e menos o contexto se lê. #737373 passa os 3:1 contra o fundo; #595959 não passa.
- [inferido] Sem verde, «bom» e «ruim» não podem depender do par verde e vermelho; o Carbon usa verde como cor de sucesso nos alertas.

**Sugestão (cor).** Um acento para o que o slide afirma, cinzas para o contexto e, quando houver segunda série, um matiz frio de luminância diferente da do acento, conferido em escala de cinza. Sequencial em três a cinco degraus de claridade de um matiz, do escuro para o claro.

## 4. Opções técnicas para um HTML de arquivo único, offline

[visto] Medido em 2026-11-27: arquivo minificado baixado do jsDelivr, `wc -c` e `gzip -9`; versão e licença do registro npm (`https://registry.npmjs.org/<pacote>/latest`). O gzip só vale se o deck for servido comprimido; aberto do disco, pesa o minificado.

| Biblioteca (versão) | Licença | Minificado (bytes) | gzip (bytes) | Desenha em |
| --- | --- | --- | --- | --- |
| uplot 1.6.32 | MIT | 51.081 | 21.993 | canvas |
| chartist 2.4.0 | MIT OR WTFPL | 78.310 + 13.988 de CSS | 27.510 | SVG |
| frappe-charts 2.3.0 | MIT | 103.932 + 5.778 de CSS | 27.771 | SVG |
| @observablehq/plot 0.6.19 + d3 7.9.2 | ISC | 211.860 + 280.622 | 69.440 + 92.080 | SVG |
| chart.js 4.6.2 | MIT | 212.619 | 71.869 | canvas |
| highcharts 13.1.1 | proprietária | 280.199 | 102.049 | SVG |
| echarts 6.1.0, build simple | Apache-2.0 | 500.315 | 168.849 | canvas ou SVG |
| vega 6.4.0 + vega-lite 6.5.0 + vega-embed 7.4.0 | BSD-3-Clause | 840.335 | 282.452 | canvas ou SVG |
| apexcharts 8.9.2 | dual, com teto de receita | 980.132 | 282.341 | SVG |
| echarts 6.1.0, completo | Apache-2.0 | 1.121.883 | 367.902 | canvas ou SVG |
| plotly.js-basic-dist-min 4.3.1 | MIT | 1.193.750 | 399.464 | SVG |
| plotly.js-dist-min 4.3.1 | MIT | 4.821.291 | 1.480.648 | SVG e WebGL |
| charts.css 1.2.0 | MIT | 60.113 (só CSS) | 5.831 | tabela HTML |

[visto] Linha de base: `compiler/charts.py` tem 629 linhas e 27.819 bytes de Python para as seis formas e não põe byte de runtime no deck; um deck compilado pela skill em 2026-09-06 pesa 109.259 bytes (`tmp/panlabs-presentation-builder/handoff-v2-grilling-2026-09-06/renders/current-skill/example.html`, não recompilado agora).

**Caminho A: SVG próprio, gerado no build (o de hoje).**
- [visto] O cabeçalho de `compiler/charts.py` registra o que ele compra: nenhuma cor atravessa o arquivo (a marca leva classe, o tema pinta), uma unidade do viewBox é um pixel a 1600x900, e `overlong()` recusa rótulo que não cabe antes de desenhar.
- [inferido] O custo: cada forma nova é código e prova próprios; SVG não mede texto, o que hoje se contorna com fonte mono; não há desvio automático de colisão de rótulos; animação seria CSS escrito à mão.

**Caminho B: biblioteca no build, emitindo SVG estático.**
- [visto] ECharts renderiza SVG em string sem dependência desde a 5.3.0 (`echarts.init(null, null, {renderer: 'svg', ssr: true, width, height})` e `renderToSVGString()`); perde tooltip e troca de dado, mantém animação inicial em CSS, e há um runtime opcional de menos de 4 KB para hidratar: https://echarts.apache.org/handbook/en/how-to/cross-platform/server/
- [visto] Vega tem `view.toSVG()`, que resolve para uma string SVG (https://raw.githubusercontent.com/vega/vega/main/docs/docs/api/view.md); o vl-convert (BSD-3-Clause, com pacote Python) embute Vega e Vega-Lite e converte «do not require a browser or Node.js» (https://raw.githubusercontent.com/vega/vl-convert/main/README.md).
- [visto] Observable Plot devolve SVG ou `figure` HTML, renderiza no servidor com JSDOM e serializa por `outerHTML`; o bundle UMD exige o d3 carregado antes (https://raw.githubusercontent.com/observablehq/plot/main/docs/getting-started.md). O Chartist 2 também renderiza em servidor, com um `server.min.js` de 11.328 bytes (https://cdn.jsdelivr.net/npm/chartist@2.4.0/README.md).
- [visto] No Python: matplotlib exporta SVG com `svg.fonttype: path` por padrão, texto convertido em contorno (https://raw.githubusercontent.com/matplotlib/matplotlib/main/lib/matplotlib/mpl-data/matplotlibrc); pygal é LGPLv3+ (https://pypi.org/pypi/pygal/json).
- [inferido, não testado] Ganha-se repertório largo sem runtime. Perde-se o controle que o caminho A tem: a biblioteca escreve cor e fonte dentro do SVG, o texto é medido sem a fonte do deck, entra uma dependência (Node ou pacote Python) num compilador que hoje é só `compiler/*.py`, e o desenho padrão da biblioteca é reconhecível.

**Caminho C: biblioteca embutida no deck, desenhando ao abrir.**
- [visto] As de canvas custam nitidez e acesso: o renderer SVG não borra ao ampliar (https://echarts.apache.org/handbook/en/best-practices/canvas-vs-svg/), e o conteúdo do canvas do Chart.js «will not be accessible to screen readers» sem ARIA (https://www.chartjs.org/docs/latest/general/accessibility.html). O uPlot declara «No transitions or animations» e foco em série temporal (https://cdn.jsdelivr.net/npm/uplot@1.6.32/README.md).
- [visto] Frappe Charts é SVG sem dependência, com bar, horizontal bar, line, mixed axis, donut, pie, percentage e heatmap (https://cdn.jsdelivr.net/npm/frappe-charts@2.3.0/README.md).
- [visto] Licença: ApexCharts é gratuita só para organização abaixo de US$ 2 milhões de receita anual (https://cdn.jsdelivr.net/npm/apexcharts@8.9.2/LICENSE.md); Highcharts exige licença paga para uso comercial (https://shop.highcharts.com/license).
- [inferido] Ganha-se animação de entrada, tooltip e disposição automática de rótulo. Perde-se peso em todo deck (o Chartist, a menor das SVG, quase dobra os 109 kB; o ECharts completo acrescenta dez vezes esse peso), o gráfico passa a depender de JavaScript para existir, e a cor passa a ser configurada em JavaScript, fora dos tokens do tema.

**Sugestão (técnica).** Manter o SVG próprio no build como padrão. Se o repertório decidido passar do que compensa escrever à mão, prototipar antes um caminho B (ECharts em SSR ou vl-convert), que entrega SVG sem navegador e sem runtime obrigatório.

## O que ficou sem resposta

- Não achei fonte primária que quantifique tamanho mínimo de letra e espessura de traço para gráfico projetado em fundo escuro. O estudo de polaridade é de leitura em monitor.
- A página do Material Design não abriu por fetch: a citação veio por trecho de busca. Os livros de Zelazny e de Knaflic não foram lidos, só sumário e blog.
- Não testei se o SVG das bibliotecas do caminho B aceita cor por classe e token, nem como elas medem texto sem a fonte do deck: exigiria renderizar, vedado nesta rodada.
- A paleta sem verde não passou por simulador de daltonismo; só o contraste de luminância foi calculado. Os hexadecimais de Okabe e Ito estão numa figura que não li.
- O peso do deck compilado é de um render de setembro; a proporção contra as bibliotecas pode ter mudado.
- O A1 Gallery devolveu poucas seções com gráfico em duas buscas; a amostra de fundos é ilustrativa.
- Animação de gráfico ficou de fora além de dois registros: a construção em passos e a animação inicial em CSS do ECharts em SSR.
- A skill `dataviz` instalada neste ambiente não foi consultada.
