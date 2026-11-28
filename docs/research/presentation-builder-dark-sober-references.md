# Repertório escuro e sóbrio além das quatro referências

Pergunta: além de `refined`, `mckp`, `deadwater` e `audion`, que sites, decks e sistemas de design escuros e sóbrios merecem entrar no repertório, e que padrões se repetem entre eles?

## Resumo

- Entram no repertório onze sites medidos no A1 Gallery, cinco decks ou ferramentas de deck e quatro sistemas de design. Os mais fortes são Linear, Dovetail, Prime Intellect, Factory e Arta Labs: fundo quase preto, sem serifa, sem sombra, um acento ou nenhum.
- O que se repete é estrutura, não paleta: fio de 1 px no lugar de sombra, superfície um degrau mais clara que o fundo, três ou quatro cinzas de texto, rótulo pequeno em mono caixa-alta e uma figura de contorno por célula.
- Saíram onze padrões de composição: sete portam direto para 16:9, três com ajuste e um (o bento) só serve a slide de recapitulação.
- Deck real escuro, de pouco texto e publicado em página é raro: o da Tesla é branco no miolo, o do Anthony Fu é escuro mas verde e com brilho, e os keynotes (Apple, Vercel, Linear, Dovetail) só existem em vídeo.
- Dribbble e Behance renderam quase nada: a busca recusa `curl`, e o único perfil «dark» aberto mostra template claro em mockup.
- Dos sistemas de design leva-se regra, não cor: escala com papel fixo por degrau (Radix, Geist), camada que clareia um degrau (Carbon) e tema gerado de três variáveis (Linear).
- Portabilidade: a razão título/corpo e a estrutura portam; o tamanho absoluto (corpo de 15 a 16 px) e o fio de 1 px não portam sem prova em 1920×1080.

## Como foi feito, e o que isso limita

- A1 Gallery: vizinhos `ranked` dos quatro slugs (10 cada); `browse_websites` por estilo (`dark+minimal+lines` 6 fichas, `dark+bento` 11, `dark+diagram` 5, `dark+outline+sans-serif` 9; `dark+boxy+sans-serif` e `dark+monochrome+grid` vazias); `search_sections` por aparência; `get_website` nas fichas mais promissoras.
- «Visto» é captura ou página rasterizada olhada nesta sessão. «Medido» é valor da ficha do A1 ou do código-fonte do tema. «Inferência» é leitura minha, sem medição.
- Decks em PDF: baixados por `curl` e rasterizados localmente, sem navegador. Vídeo não foi aberto.
- A captura do A1 é de um viewport só, e várias fichas medem poucas seções (Linear 1, Prime Intellect 2): o número descreve a seção, não o site.

## Lista curada

### Sites (fichas do A1)

| Referência | O que se aproveita | Por quê | Ressalva |
| --- | --- | --- | --- |
| Linear — https://linear.app/homepage — ficha https://www.a1.gallery/website/linear-2026 | Frase em dois tons; três pranchas `FIG 0.2/0.3/0.4` com ilustração isométrica só de linha; quatro cinzas de texto | É o caso mais limpo de hierarquia por luminância, sem acento nenhum (visto e medido) | Só 1 seção medida |
| Dovetail — https://dovetail.com/ — ficha https://www.a1.gallery/website/dovetail-2025 | Herói com quatro caixas rotuladas ligadas por fio; card com gráfico; fileira de números; seção numerada (`Analyze 02`) | A ficha mais medida (30 seções): sombra em 0%, borda em 60%, gradiente em 3%, um acento azul | Ícones de terceiros coloridos dentro das caixas |
| Prime Intellect — https://www.primeintellect.ai/ — ficha https://www.a1.gallery/website/prime-intellect | Grade de células com fio de 1 px, rótulo `FIG.1`, gráfico de linha branca com um número destacado, legenda `01` + `1.1/1.2/1.3` | É slide de dado quase pronto: uma figura, um rótulo, três linhas de legenda (visto) | Herói é fotografia de floresta, verde; a ficha acusa gradiente nas 2 seções medidas |
| Factory — https://factory.com/ — ficha https://www.a1.gallery/website/factory | Sobrelinha `● VISION`; título + diagrama de pontos com poucos pontos no acento; painel de borda tracejada com legenda nos cantos | Mostra o acento reduzido a um ponto e a meia dúzia de marcas (visto) | A home vista é escura; 3 das 4 seções medidas (preço, logos, depoimento) são claras |
| Arta Labs — https://www.artalabs.com/ — ficha https://www.a1.gallery/website/arta-labs-2026 | Diagrama de linha fina branca com rótulos em chip branco de texto preto | Zero borda, sombra e gradiente medidos; duas cores só | Corpo pequeno (28/16 px) |
| Twohands — https://www.twohands.studio/ — ficha https://www.a1.gallery/website/twohands | Margem com `[01]` e nome da seção; fileira de três cards com ícone no topo e título embaixo | Aparece na vizinhança de `mckp` e de `deadwater` | Faixa decorativa de pixels verdes; uma seção clara |
| Vasa — ficha https://www.a1.gallery/website/vasa | Três cards de borda fina, figura geométrica de contorno e um único disco cheio | Ilustração feita de um matiz só (visto em miniatura) | Fundo marrom `#261917`, não neutro; a ficha acusa gradiente |
| Hyperiux Vault — https://vault.hyperiux.com — ficha https://www.a1.gallery/website/hyperiux-vault | Card com filete laranja no topo, ícone de contorno, título e corpo ancorado embaixo | Vizinho de `mckp`; card sem caixa cheia nem sombra (visto em miniatura) | A ficha acusa gradiente e blur na seção |
| Debut Studio — ficha https://www.a1.gallery/website/debut-studio | Quatro números em linha, legenda de uma palavra | Razão número/legenda de 4,5 sem nenhum efeito (medido) | Só a seção de números foi vista |
| Composio — ficha https://www.a1.gallery/website/composio | Grade de células de borda de 1 px com superfície `#1e1e1e` | Estrutura de grade à mostra, sem raio (medido) | Ilustrações multicoloridas e tipo pixelado: só a grade se aproveita |
| Torch — ficha https://www.a1.gallery/website/torch | Título de duas linhas, um gráfico só num painel, três legendas com ícone | É a composição de slide «título + um gráfico + três notas» pronta (visto) | É template, e a ficha tem a etiqueta Gradients |

### Decks e ferramentas de deck

| Referência | O que se aproveita | Por quê | Ressalva |
| --- | --- | --- | --- |
| Apple, evento de setembro de 2025, slides-resumo — quadros em https://www.macstories.net/news/apples-september-2025-event-all-the-small-things-bento-box-version/ | Slide 16:9 ladrilhado por 14 a 17 cards de vão variado, um fato por card, um card-herói central | É o único padrão do conjunto que já nasce slide (visto em 4 quadros, 2 escuros) | Fonte secundária; fotografia em quase todo card; texto em degradê em alguns |
| Anthony Fu, «Yak Shaving», Vue Fes Japan 2024 — https://talks.antfu.me/2024-10-19/pdf | Frase única centrada; título + diagrama de nós; Venn de contorno; slide de definição (palavra, fonética, glosa) | Deck HTML (Slidev) de 16 slides, publicado pelo autor, quase todo carregado por figura (visto inteiro) | Brilho radial verde-azulado e caixas multicoloridas: só a composição |
| Tesla, «Q1 2026 Update» — https://assets-ir.tesla.com/tesla-contents/IR/TSLA-Q1-2026-Update.pdf | Capa preta com título pequeno em dois cinzas; sumário centrado de duas colunas; divisória de duas palavras em caixa-alta espaçada | Capa e divisória sem ornamento nenhum (visto, 15 de 31 páginas) | O miolo é branco, de tabela e parágrafo |
| Slidev, tema padrão — https://github.com/slidevjs/themes/blob/main/packages/theme-default/styles/layouts.css | Parágrafo sob o `h1` a 50% de opacidade; `h6` como rótulo em caixa-alta espaçada a 40% | É a sobrelinha e o subtítulo apagado já codificados num tema de deck (medido na fonte) | Só a folha de layout lida |
| iA Presenter — https://ia.net/presenter | «Regular paragraphs work as speaker notes. They're only visible to you»: título vai ao slide, parágrafo vai à nota | Regra de fonte que produz pouco texto por construção | Página de produto; tema não foi visto |

### Sistemas de design

| Referência | O que se aproveita | Fonte |
| --- | --- | --- |
| Radix Colors | Doze degraus com papel fixo: 1 fundo do app, 2 fundo sutil, 3–5 fundo de elemento, 6 separador, 7–8 borda, 9–10 sólido, 11 texto de baixo contraste, 12 texto de alto contraste; no escuro, fundo no degrau 1 ou 2 | https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale |
| Vercel Geist | Dez degraus: 100–300 fundo de componente, 400–600 borda, 700–800 fundo de alto contraste, 900 texto secundário, 1000 texto primário; «Background 2 should be used sparingly» | https://vercel.com/geist/colors |
| IBM Carbon | Tema Gray 100 com fundo `#161616`; «In the dark themes, layers become one step lighter with each added layer»; «Additional colors are used sparingly and purposefully»; em gráfico escuro, «the lightest color denotes the largest values»; «Gradients should not be used to represent any meaningful progression or divergence» | https://carbondesignsystem.com/elements/color/overview/ e https://carbondesignsystem.com/data-visualization/color-palettes/ |
| Linear, texto do redesenho | Tema inteiro gerado de três variáveis, «base color, accent color, and contrast», em LCH, no lugar de 98; Inter Display no título, Inter no resto; menos azul no cromo | https://linear.app/now/how-we-redesigned-the-linear-ui |

## Números medidos, lado a lado

| Referência | Fundo | Superfície | Texto, do mais forte ao mais fraco | Acento | Título/corpo px | Razão | Raio px |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Linear | `#08090a` | `#18191a` (ficha `linear-for-startups`) | `#f7f8f8`, `#d0d6e0`, `#8a8f98`, `#62666d` | nenhum | 48/15 | 3,2 | 4 |
| Dovetail | `#0a0a0a` | `#141414` | `#ffffff`, `#a7a7a7` | `#0044ff` | 64/16 | 3,6 a 4 | 8 |
| Prime Intellect | `#0e0e0e` | — | `#ffffff` | nenhum | 36/17 | 1,9 | — |
| Factory | `#020202` | — | `#eeeeee` | `#ee6018` | 36/14 | 2,6 | 4,5 |
| Arta Labs | `#080808` | — | `#ffffff` | nenhum | 28/16 | 1,8 | — |
| Twohands | `#131314` | `#1e1e1f` | `#ffffff` | nenhum | 48/16 | 3 | 12 |
| Hyperiux Vault | `#111111` | — | `#ffffff`, `#939393` | laranja (visto) | 64/15 | 4,27 | — |
| Debut Studio | `#0a0a0a` | — | `#f7f7f7` | nenhum | 72/16 | 4,5 | — |
| Composio | `#0f0f0f` | `#1e1e1e` | `#ffffff` | várias | 24/16 | 1,5 | 0 |
| Vasa | `#261917` | `#946862` | `#bf9a91` | o próprio matiz | 80/18 | 4,44 | 100 |
| Torch | `#101211` | — | `#ffffff`, `#dbdbdb` | `#ffc44d` | 56/16 | 3,5 | 12 |
| reveal.js `black` | `#191919` | — | `#ffffff` | `#42affa` | 105/42 | 2,5 | — |

Leitura da tabela (inferência sobre valores medidos):

- Fundo dos sites entre `#020202` e `#131314`, neutro em dez dos onze (a exceção é o marrom da Vasa); nenhum usa azul-marinho nem preto puro.
- Superfície de 10 a 16 pontos de canal acima do fundo (Dovetail +10, Twohands +11, Composio +15, Linear +16), a mesma lógica do «one step lighter» do Carbon.
- Texto secundário entre `#8a8f98` e `#a7a7a7`; `runway` e `huly` nem usam branco no corpo (`#cdd1d6`, `#95979e`).
- Acento: nenhum em 5 dos 11 sites, laranja em 2, azul em 1, âmbar em 1; os outros dois são o matiz único da Vasa e as ilustrações multicoloridas do Composio. Na seção do Dovetail em que o acento foi pesado, ele vale 0,01 da paleta.
- Duas famílias de escala: «técnica», com razão de 1,5 a 2,6 (Prime Intellect, Factory, Arta Labs, Composio), e «tipo grande», de 3 a 4,5 (os demais).
- Par tipográfico: sans com mono de rótulo em 5 dos 11 (Berkeley Mono, JetBrains Mono, Geist Mono, IBM Plex Mono); Geist em 4, Inter em 3, Switzer em 2.
- O reveal.js cai na faixa em quase tudo; o que o distingue é o título em caixa-alta a 105 px e o link azul-claro, não o fundo (https://github.com/hakimel/reveal.js/blob/master/css/theme/black.scss; caixa-alta na versão 5.1.0).

## Padrões recorrentes de composição, e a portabilidade para 16:9

1. **Prancha de figura.** Célula delimitada por fio, rótulo `FIG 0.2` em mono no canto, uma ilustração de contorno ou um gráfico no centro, legenda numerada embaixo. Visto em Linear (três colunas) e Prime Intellect (grade); variante de borda tracejada no Factory. Porta direto: um slide comporta de uma a três pranchas. Risco (inferência): o rótulo `FIG` vira tique se estiver em todo slide.
2. **Título à esquerda, figura à direita.** Dovetail (título + quatro caixas ligadas), Factory (título + diagrama de pontos), Anthony Fu (slides 7 e 9). Porta direto: é a divisão natural do 16:9, e nos três a figura leva a maior parte da largura (a olho).
3. **Frase em dois tons.** Primeira oração em branco, continuação em cinza (Linear); capa da Tesla com «Q1 2026» claro e «Update» apagado; título do Torch com duas palavras no acento. Porta direto: ênfase por luminância, sem negrito nem cor, no lugar do slide de tópicos.
4. **Fileira de números.** Três ou quatro números grandes em linha com legenda curta: Debut Studio (4), Dovetail (4, de «236% ROI» a «30 hours»), Modern Practice (3, em bloco cheio). Porta direto até quatro por slide; razão número/legenda medida entre 4 e 4,5.
5. **Diagrama de caixa e fio.** Caixas pequenas rotuladas em caixa-alta, ligadas por fio ortogonal sobre grade apagada (Dovetail); linha branca fina com rótulo em chip (Arta Labs); mapa de nós (Anthony Fu, slide 13). O A1 tem a etiqueta `Diagram`, com 5 fichas escuras. Porta com ajuste: o fio de 1 px precisa engrossar no slide projetado (inferência, a provar).
6. **Contorno com um único preenchimento.** Figura só de traço e um elemento cheio como ênfase: Vasa (círculos vazados, um disco cheio), Factory (pontos vazados, alguns laranja), Linear (isométrico só de linha). Porta direto, e cumpre «sem gradiente» por construção.
7. **Gráfico como herói.** Um gráfico só num painel um degrau mais claro, série principal em linha cheia no acento e série de comparação tracejada em neutro, eixo em mono caixa-alta, sem grade (Torch); linha branca com um número destacado (Prime Intellect); barras num card (Dovetail). Porta direto: série distinguida por estilo de traço mantém um acento só.
8. **Sobrelinha de seção.** Rótulo minúsculo em mono caixa-alta antes do título, com ponto, número ou colchete: `● VISION` (Factory), `[01]` + `Problem` (Twohands), `THE PLATFORM` (Dovetail), `h6` do Slidev. Porta com ajuste: no site o rótulo é minúsculo; no slide precisa de tamanho legível à distância.
9. **Card com filete.** Fileira de cards com filete de acento no topo, ícone de contorno, título e corpo ancorado embaixo (Hyperiux Vault; Twohands sem filete). Porta com cautela: «três cards com ícone» é a forma que mais lembra template (inferência); sustenta-se quando o card carrega figura ou número de verdade.
10. **Capa, sumário e divisória mudos.** Preto chapado, uma linha de texto pequeno, marca no canto (Tesla); slide de frase única (Anthony Fu, slides 12 e 14). Porta direto.
11. **Bento de resumo.** Slide ladrilhado por cards de vão variado, um fato por card, um card-herói (Apple); grade de cards com miniatura de interface (Clerk, visto em miniatura). Já é 16:9 na Apple, mas cada card ali se apoia em fotografia de produto; sem imagem tende a painel de dashboard (inferência). Serve a recapitulação.

Transversais: separação por fio e por degrau de cinza, nunca por sombra (0% medida em Dovetail, Twohands, Factory, Linear e Arta Labs); raio de 0 a 12 px em todos menos a Vasa; uma figura por célula.

## O que foi descartado, e por quê

- `petar-zeman`, `artiom-yakushev`, `kyler-phillips`, `paradigm`, `primora`, `armory` (Newsreader no par): serifa.
- `krists-darzins`, `cartesia-sonic-3`, `the-uncommon-founder`, `xbow`: verde como cor de marca.
- `hugo`, `graham-mcdonnell`, `bliex`, `linearity`: gradiente borrado.
- `echofi`, `chutes`, `windsurf`, `nopan`: gradiente e muitas cores.
- `clay-cup`, `dirt`, `bland-ai`: multicolorido, extravagante.
- `turno`, `digital-metal`: herói escuro e corpo branco (fundo medido `#ffffff`); não são escuros de nascença.
- `hobbes`, `byld`: desenho à mão; ruído e detalhe demais (só metadado).
- `modern-practice`: composição aproveitada no padrão 4, cor descartada (bloco `#76ff63`).
- `linie`, `soren`, `archform`: templates (o Torch é a exceção).
- Tesla, miolo: branco, de tabela e parágrafo denso.
- Anthony Fu, cor: brilho radial verde e caixas multicoloridas.
- Apple, bentos de Watch e AirPods: fundo claro e texto em degradê.
- «Nocturnal Slides» (https://dribbble.com/NocturnalSlides): de seis shots vistos, quatro são slide claro em mockup, um é degradê laranja, um é dashboard.
- reveal.js `black`: não fere restrição; fica como linha de base do genérico.

## Sugestões

- «Sugestão» (repertório): prototipar primeiro a partir de Linear, Dovetail e Prime Intellect, que juntos cobrem os padrões 1 a 8.
- «Sugestão» (cor): levar ao protótipo fundo neutro na faixa medida, superfície de 10 a 16 pontos acima e no máximo um acento; laranja e azul são os que o conjunto mostra sem verde.
- «Sugestão» (tipo): sans com mono de rótulo, escolhendo entre a escala «técnica» e a «tipo grande» em slide renderizado, não em site.
- «Sugestão» (composição): começar pelos padrões 1, 2, 5, 6 e 7, que carregam o slide por figura sem depender de fotografia.

## O que ficou sem resposta

- Keynotes em vídeo não foram abertos: o do Dovetail (anunciado no herói de https://dovetail.com/), os do Linear e da Vercel, e o da Apple além dos quatro quadros. «Um número por slide», sobre a Apple, veio só de resumo de busca; a página (https://www.inc.com/carmine-gallo/ho-present-like-an-apple-executive.html) devolveu 403.
- Behance devolveu 403 e a busca do Dribbble, 202 sem corpo: a fatia «Dribbble, Behance e afins» ficou coberta por um perfil só, e mal.
- O deck trimestral da Palantir não teve PDF localizado, e a página de tema escuro do Material Design (https://m2.material.io/design/color/dark-theme.html) veio sem corpo.
- Projeção: não foi medido se fio de 1 px, rótulo mono pequeno e cinza `#8a8f98` sobre `#08090a` sobrevivem a um telão; depende de protótipo.
- A ficha do A1 acusa `gradient: true` em seções que parecem chapadas na miniatura (Hyperiux Vault, Vasa, Torch, Prime Intellect); o que o medidor conta não foi investigado.
- Passaram no metadado e não foram abertas: `monolog`, `huddlekit`, `erick-velasco`, `matt-varughese`, `altius`, `studio-herrstrom`, `trionn`, `united-carriers`, `hypra`, `adnaut`.
- Licença para embutir fonte offline não foi verificada para nenhuma família citada.
- A ficha de `mckp` lista Instrument Serif ao lado de Inter e Chivo Mono: a restrição «sem serifa» cruza com uma das quatro referências, assunto da pesquisa que as disseca.
- Nenhuma referência mostra slide escuro de dado denso (tabela longa): o repertório não cobre esse caso.
