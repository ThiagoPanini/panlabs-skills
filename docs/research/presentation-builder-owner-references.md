# As quatro referências do dono: o que funciona e o que é portável para um slide 16:9

## Resumo

- As quatro são o mesmo esqueleto: fundo quase preto (`#000` a `#111`), superfície um degrau acima, borda hairline, texto branco com dois degraus de cinza, cor cromática quase ausente, sombra ausente, um enunciado e um visual por seção.
- Tipo medido no breakpoint de desktop: display de 68 a 96 px, corpo de 14 a 20 px, tracking negativo em todo título, peso de título nunca acima de 500. Três são sem serifa de ponta a ponta.
- **Refined contraria duas restrições do dono**: o título é serifado (Halant) e o acento é verde-claro (`#cae8bd`), com 35 usos de gradiente. A ficha dela na A1 não tem seção medida.
- O que já nasce em formato de slide: o painel emoldurado do Audion com diagrama no centro e números nos cantos, os cards 2×2 com ícone de linha do Deadwater, os cards numerados e o mosaico do MCKP, e o enunciado em dois tons das três.
- O que só vive na página que rola: sequência presa ao scroll, partículas em WebGL, dezenas de vídeos em loop, revelação por hover, ticker.
- O degrau de cinza «apagado» tem contraste de 1,7 a 3,0:1: é textura de tela, e é o ponto mais arriscado de levar a um projetor.
- **Nenhuma das quatro tem gráfico de dados.** As referências respondem a card, diagrama, número e ícone; não respondem a como um gráfico se desenha nessa linguagem.

## Como foi medido

- **Visto no site**: HTML e CSS baixados por `curl` em 2026-11-27 de https://refined.framer.website/ (CSS inline do Framer), https://mckp.live/ (`/_astro/index.B6vbBtAX.css` e duas folhas vizinhas), https://www.deadwater.fr/ (`/_astro/pages.CmDsZ1xA.css`) e https://www.audion.ai/ (duas folhas em `cdn.prod.website-files.com/6964f878e35105c88ec544ac/css/`). Os valores são declarações contadas no CSS.
- **Visto na ficha**: tokens por seção e capturas em https://www.a1.gallery/website/mckp, https://www.a1.gallery/website/deadwater e https://www.a1.gallery/website/audion. Em https://www.a1.gallery/website/refined só há a captura da home. A captura do MCKP é anterior à home atual (o texto do hero mudou); os tokens coincidem com o CSS de hoje.
- **Inferido**: o papel de uma cor quando o CSS não o nomeia, e toda leitura de «por que funciona». Nenhum navegador foi aberto: o que depende de JavaScript em execução foi lido pelo código e pelas capturas, não visto em movimento.

## Paleta medida

| Papel | Refined | MCKP | Deadwater | Audion |
| --- | --- | --- | --- | --- |
| Fundo | `#000000`; `#0d0d0d` sob `prefers-color-scheme: dark` | `#000000` no hero, `#101010` na página | `#111111` | `#000000`, `#0a0a0a` no hero |
| Superfície | `#141414` / `#171717` | `#121212`, `#161616` | `#000000` (moldura de mídia) | `#1d1d21`, `#1d1d1d` |
| Superfície 2 | `#1c1c1c` | `#181818` | — | `#282828` |
| Texto primário | `#ffffff` | `#ffffff` | `#cfcfcf`, ênfase em `#ffffff` | `#ffffff`, `#fffcf0` |
| Texto secundário | branco 50% (`#ffffff80`, fallback `#858588`), branco 75% | `#b8b8b8` | `#cfcfcf` | branco 64% (`#ffffffa3`) |
| Texto apagado | — | `#3b3b3b`; rótulos `#818181`, `#525252` | `#616161` | — |
| Borda | branco 5%, 8% e 10% | `#252525` | `#323232`; branco 10% na pílula | `#1d1d21`, 1 px |
| Acento | **`#cae8bd` verde-claro** (botão, glow); link `#2b7fff` | `#2f00ff` só em `::selection`; violeta `#7863ff` na página de preços (A1) | nenhum | oliva `#87816c`, salmão `#cf836a`, verde-petróleo `#051c1a` |
| Lado claro | — | botão branco, cards `#dbdbdb` | `.light-zone` `#f6f6f6` (no CSS, fora da home) | seções inteiras em `#ffffff` e `#fafafa`, texto `#101010` |
| Gradiente (usos no CSS) | 35 | 18 | 0 | 3 |

Fontes: variáveis `--token-*` no `body` de https://refined.framer.website/; `:root{--color-*}` em https://mckp.live/_astro/index.B6vbBtAX.css; `--color-gray*` e `--color-border` em https://www.deadwater.fr/_astro/pages.CmDsZ1xA.css; `--greyscale--*` e `--primary--*` nas folhas de https://www.audion.ai/.

- **Gradiente nunca é superfície decorativa em três delas.** No MCKP é fade do vídeo para o fundo e shimmer de carga; no Audion, vinheta radial preta sobre imagem; no Deadwater não existe. Só Refined usa gradiente e brilho como acabamento (`radial-gradient` de `#151515` a `#000`, `backdrop-filter: blur(10px)` em 30 lugares, camada de grão a 10%).
- **A cor vem do conteúdo, não da interface.** A tela do mockup no MCKP, o showreel no Deadwater, os ícones de aplicativo no Audion. O vermelho e o azul que a A1 lista para Deadwater saem do vídeo.
- **O Audion alterna escuro e branco**: na A1, hero `#0a0a0a`, mural de logos `#ffffff`, features `#000000`, CTA `#ffffff`. É a única que não é escura de ponta a ponta.
- **Contraste calculado (WCAG) do degrau apagado**: `#3b3b3b` dá 1,87:1 em `#000` e 1,70:1 em `#101010`; `#616161` dá 3,05:1 em `#111`. O secundário passa folgado: `#b8b8b8` 9,6:1, branco 50% 5,3:1, branco 64% 8,3:1, `#cfcfcf` 12,1:1. Borda e superfície ficam entre 1,1:1 e 1,5:1 contra o fundo.

## Tipografia medida

| | Display | Texto | Rótulo | Pesos |
| --- | --- | --- | --- | --- |
| Refined | **Halant, serifada**: 96 / 80 / 48 px por breakpoint, tracking −0,05em, entrelinha 0,9 | Geist 28, 20, 16, 14 px; −0,04 a −0,02em; entrelinha 1,3 a 1,5 | Geist 14 px peso 500 no chip | 400, 500 |
| MCKP | Inter: h1 70 px, −3 px, entrelinha 1; título de seção 80 px, −4,2 px; h2 38 px, −1,52 px, 42 px | Inter 16/24 e 14/22 | **DM Mono 12/24** na numeração | 400, 500, 600 |
| Deadwater | **Humane**, condensada em caixa alta: 184 px ou `12.78cqi`; 120 px ou `8.33cqi`; título de projeto 80 px; entrelinha 70% e 90% | Inter variável: 46, 40, 32, 24, 16, 14 px; entrelinha 1,2 a 1,6 | Inter 14 a 16 px | 200, 300, 400; display 500 |
| Audion | Booton: h1 68, h2 48, h3 34, h4 20 px; −3 px e −2 px; entrelinha 100% | Booton 28, 18, 14, 12 px; entrelinha 120% | Booton 14 px em pílula de borda 1 px | **só 500** |

Fontes: presets `.framer-styles-preset-*` de https://refined.framer.website/; `--text-*` de MCKP e Deadwater nas folhas citadas acima; `--_sizes---*` e `@font-face` de https://www.audion.ai/.

- **A A1 lista «Instrument Serif» no MCKP, mas ela não é tipografia do site**: o CSS só declara Inter e DM Mono. A serifa está dentro da tela de um mockup.
- **Inter aparece em três das quatro** (MCKP, Deadwater, e como padrão do Framer em Refined). O que as separa do genérico não é a família, é o tratamento: tracking de −0,04 a −0,06em, peso de 200 a 500, e uma segunda voz (Humane condensada, DM Mono na numeração). Isso é inferência.
- **Razão display:corpo de 4 a 5 vezes** em Refined, MCKP e Audion. Deadwater foge: 184 px contra 16 px, razão 11,5.
- **Negrito não carrega hierarquia em nenhuma.** Quem carrega é tamanho e degrau de cinza. Refined, MCKP e Deadwater põem dois degraus na mesma declaração: uma frase em branco, a vizinha em cinza (visto nas capturas da A1).
- **Licença**: MCKP serve Inter e DM Mono pelo Google Fonts (`fonts.googleapis.com/css2?family=DM+Mono&family=Inter`). O arquivo de fonte do Audion chama-se `Booton-TRIAL-Medium.otf`; Booton é comercial, da Displaay (https://displaay.net/typeface/booton). Sobre Humane, de Rajesh Rajput, as fontes divergem entre uso pessoal e comercial (https://www.cufonfonts.com/font/humane, https://pimpmytype.com/font/humane).

## Site a site: grade, componentes, imagem, movimento

### Refined — https://refined.framer.website/

- **Grade.** Coluna única de `max-width: 840px`; 120 px entre seções; gaps de 8 a 24 px; card com padding 24 px. Raio 16 px no card, 80 px em pílula e botão.
- **Componentes.** Navegação em pílula de vidro só com ícones; fila de chips em ticker; par de botões-pílula; cabeçalho de seção «Título ⁽ⁿ⁾ ——— See all» (contagem sobrescrita, linha hairline, link); card de projeto com imagem cheia, logo sobreposto e selo no canto; lista numerada «01.» a «04.»; depoimentos com avatar; dois planos de preço; FAQ em acordeão.
- **Imagem.** Retrato low-key quase em silhueta que se dissolve no preto; imagem em `object-fit: cover` dentro do card; grão por cima (PNG de 128 px repetido, opacidade 0,1).
- **Movimento.** Entrada do runtime do Framer; título quebrado em um `<span>` por palavra com `blur(10px)` indo a zero (inferido do markup). Nenhum `@keyframes` no CSS.

### MCKP — https://mckp.live/

- **Grade.** `--content-max-width: 1200px`, margem de 40 px, **9 colunas**: o h2 ocupa as colunas 2 a 5, o aparte as 7 e 8. Seção com 120 a 160 px no topo e 80 px embaixo. Entre cards o gap é **2 ou 4 px**: mosaico, não ilhas. Raio 6, 8 e 12 px; card com padding 32 px, proporção 4:3.
- **Componentes.** Hero centrado (título, uma frase de `max-width: 494px`, um botão branco, a mídia logo abaixo); trio de cards numerados (`01` em mono, título, uma linha); título de seção de uma palavra com ponto final («Studio.») a 80 px, número mono em cima e frase de 38 px em dois tons ao lado; grade de 4 colunas com rótulo dentro do card; quatro cards com uma demo animada e legenda de duas linhas.
- **Imagem.** Render 3D de produto sobre preto puro, em vídeo que termina em fade para o fundo.
- **Movimento.** 81 `<video>` em `muted loop`, 80 com `preload="none"`; 22 `@keyframes`; entrada por `opacity` e `transform` em 0,9 s, `cubic-bezier(.16,1,.3,1)`; hover em 0,2 s. As demos são desenhadas em unidade própria, `--u: calc(100cqw / 600)`: tudo escala com o container.

### Deadwater — https://www.deadwater.fr/

- **Grade.** **12 colunas**: rótulo da seção em 2 colunas à esquerda, conteúdo da coluna 4 em diante, ocupando 8. Seção com 80 px em cima e embaixo; gap e margem de 24 px. Raio 6 e 4 px. Mídia em 16:9. A A1 mede container de 896 px no texto e 1352 px no display.
- **Componentes.** Wordmark condensado na largura da tela, com selo em pílula e frase de 32 px peso 300 ao lado; **lista de projetos como tipografia** (nome em Humane 80 px em `#616161`, tipo e ano em colunas alinhadas a 14 px); declaração de 40 px peso 300 em dois tons; grade 2×2 de cards de borda hairline com **ícone de linha geométrico** no topo, título, e corpo ancorado no pé com vazio no meio; lista em duas colunas (categoria, itens); logos em `mix-blend-lighten`.
- **Imagem.** Captura e vídeo de site em moldura preta de raio 6 px; retratos em fundo escuro.
- **Movimento.** 20 vídeos em loop; a prévia de cada projeto aparece no **hover**; transições de 0,6 s em `cubic-bezier(.165,.84,.44,1)`. Zero `@keyframes`. O display em `12.78cqi` dá 184 px a 1440 px de largura, igual à variante fixa de `11.5rem`: desenho-base em 1440 px.

### Audion — https://www.audion.ai/

- **Grade.** Container de até 1392 px; escala de padding de 8 a 120 px; seção escura com 120 px em cima e embaixo. Raio 6 px, 3 e 4 px em célula e pílula, 44 px no botão. Borda de 1 px em 57% das seções e sombra em 7% (A1).
- **Componentes.** Hero de `height: 100vh`: marca central em partículas, título de 68 px no canto inferior esquerdo, frase alinhada à direita no canto oposto; mural de logos em células com gap de 2 px; **número-herói** («$100M+») com legenda de duas linhas; **painel escuro emoldurado com diagrama hub-and-spoke** (logo no centro, onze ícones em órbita, linhas tracejadas, título pequeno no canto superior e dois números gigantes nos cantos inferiores); **lista numerada** com «01» num círculo pontilhado, frase-lead de 34 px e quatro itens separados por hairline, o ativo em branco e os outros apagados; trio de estatísticas («x4», «+35%», «+28%»); na subpágina de casos, a **linha de caso**: imagem, nome com selo, número grande e rótulo na mesma linha de base, hairline, uma frase.
- **Imagem.** Na home escura não há fotografia: a imagem é gerada (partículas, padrão pontilhado em moiré no fundo dos painéis).
- **Movimento.** three.js (`THREE.Points`, `ShaderMaterial`) em dois `<canvas>`; GSAP com ScrollTrigger; Lenis; duas seções de `height: 400vh` e `500vh` com `position: sticky`, em que a lista e o diagrama avançam com o scroll.

## O que as quatro têm em comum

- **Fundo quase preto e profundidade por tom**: superfície a 1,2:1 do fundo e hairline. Sombra é exceção (A1 mede sombra em 0%, 0% e 7% das seções; Refined e MCKP usam `box-shadow` quase só como glow).
- **Interface acromática**, com acento em no máximo um lugar.
- **Três degraus de cinza no lugar de negrito e cor.**
- **Título apertado e leve**: tracking negativo, entrelinha de 0,7 a 1,0, peso até 500.
- **Raio pequeno no card (4 a 16 px), pílula no botão e no chip.**
- **Espaço em dois regimes**: 2 a 24 px dentro do bloco, 80 a 160 px entre blocos.
- **Numeração como marcador** em três: «01» mono no MCKP, «01» em círculo no Audion, «01.» em Refined. Deadwater usa o ano.
- **Movimento é a mídia** (vídeo, partícula), não enfeite do texto.

## O que cada uma tem de próprio

- **Refined**: serifa, acento verde-claro, vidro e grão; a mais ornamentada das quatro e a única de coluna estreita com card de imagem.
- **MCKP**: mosaico de cards com gap de 2 px, vídeo 3D como herói, título de uma palavra com ponto final, grade de 9 colunas.
- **Deadwater**: display condensado gigante, texto em `#cfcfcf` e não em branco, pesos 200 e 300, zero gradiente, trilho de rótulo à esquerda, ícone de linha.
- **Audion**: alternância escuro e branco, diagrama e número como conteúdo, um peso só de fonte, composição ancorada nos cantos.

## O que cabe num slide 16:9 de arquivo único

- **A base de cor inteira**: fundo, superfície, hairline e os três degraus de texto são CSS puro.
- **O enunciado em dois tons**: título e subtítulo num bloco só, sem segunda caixa de texto.
- **Numeração mono como marcador de seção**, e o trilho de rótulo do Deadwater: viram o canto fixo do slide.
- **O painel do Audion**: visual no centro, título pequeno num canto, número gigante com legenda de duas linhas nos cantos de baixo. Já é um slide. O hero de `100vh` dele e o do Deadwater (`lg:h-screen`) são composições de uma tela só.
- **Card com ícone de linha em SVG inline, título e corpo ancorado no pé** (Deadwater), em 2×2 ou trio.
- **Mosaico de cards com gap de 2 a 4 px** (MCKP) e **mural de células** (Audion).
- **Número-herói com legenda** e **linha de caso** (número, rótulo, hairline, uma frase).
- **Lista com um item aceso e os outros apagados**: a sequência presa ao scroll do Audion vira avanço de slide, um item por passo.
- **Escala por unidade de container**: `cqi` no Deadwater e `--u: calc(100cqw / 600)` no MCKP fazem tudo crescer com a caixa, que é o que um palco 16:9 precisa.
- **Entrada curta em CSS** (`opacity` e `transform`, 0,6 a 0,9 s), disparada pela troca de slide.
- **Grão leve** de Refined, como PNG pequeno em data URI. Cabe; se é sóbrio o bastante é escolha do dono.

## O que só funciona na página que rola

- **Sequência presa ao scroll** (seções de 400 e 500vh, ScrollTrigger, Lenis).
- **Partículas em WebGL**: dependem de three.js carregado de CDN.
- **Vídeo em loop**: 81 no MCKP e 20 no Deadwater, todos servidos de fora. Num arquivo único offline sobra o quadro parado, e é o vídeo que carrega o hero do MCKP.
- **Revelação por hover**: a lista de projetos do Deadwater só mostra a imagem com o ponteiro em cima.
- **Ticker e carrossel**: precisam de tempo correndo.
- **O ritmo vertical**: 120 a 160 px de respiro acima de cada bloco e coluna de 496 a 896 px são generosidade de página longa. Num palco de 1440 × 810, os 240 px de padding vertical de uma seção do MCKP são 30% da altura.
- **Listas longas**: nove projetos, 69 presets.
- **Aparato de página**: navegação, preço, FAQ em acordeão, rodapé, botão de CTA.
- **Fonte de licença fechada**: Booton, e Humane enquanto a licença não for conferida.

## Sugestões (uma por tema)

- **Paleta. Sugestão**: montar o protótipo na interseção medida (fundo `#0a0a0a` a `#111`, superfície `#161616`, linha `#252525` a `#323232`, texto `#fff` e `#b8b8b8`) e mostrar o degrau apagado em dois valores, o medido e um mais claro, porque 1,7:1 é o número que menos sobrevive a um projetor.
- **Tipografia. Sugestão**: testar uma sem serifa de licença aberta com o tratamento medido (tracking −0,04 a −0,06em, peso até 500) e uma segunda voz só na numeração, antes de discutir família.
- **Movimento. Sugestão**: tratar o avanço de slide como o scroll das referências, um item aceso por passo.

## O que ficou sem resposta

- **Refined não tem medição na A1.** Tudo sobre ela vem do CSS; tamanho renderizado e espaçamento real por seção não foram conferidos em página viva.
- **O que o dono gosta em Refined**, já que serifa e verde estão vetados. Só ele responde.
- **Como um gráfico de dados se desenha nessa linguagem.** Nenhuma das quatro tem barra, linha ou eixo; o mais próximo é o diagrama do Audion.
- **Tamanho mínimo de corpo para projeção.** As quatro usam 14 a 16 px no desktop; se a base for 1440 px, como a do Deadwater, isso dá 19 a 21 px num palco de 1920 px. Se isso se lê do fundo de uma sala não sai das referências.
- **Como o degrau apagado e a hairline se comportam num projetor.** O contraste foi calculado, não visto.
- **Movimento real.** Curvas e durações vieram do CSS; partículas, sequência de scroll e entrada do Framer não foram vistas rodando.
- **Licença de Humane e de Booton para embutir em arquivo**, e a largura de captura da A1, que a ficha não declara.
