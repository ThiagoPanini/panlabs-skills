# Inventário do kit visual, fora os gráficos

Pergunta: o que um kit visual completo para apresentação em HTML precisa conter, fora os gráficos, e o que disso cabe embutido num arquivo único offline. Coleta em 2026-11-27. **Visto** é o que a fonte diz ou o que medi; **Inferido** é leitura minha; «Sugestão» aparece uma vez por tema e não decide nada.

## Resumo

- Os catálogos pesquisados se organizam por quatro eixos que não se cruzam: arquétipo de slide (Slidev, Spectacle), efeito narrativo (Beautiful.ai), relação que a figura exprime (SmartArt, Duarte) e gramática de diagrama (Mermaid). O reveal.js não tem catálogo.
- O núcleo que se repete nos catálogos de slide é pequeno: capa, divisor, afirmação, número grande, citação, duas colunas, lista, imagem cheia, encerramento. O que passa disso é figura: diagrama, grade ou gráfico.
- Para diagrama de caixas, o SmartArt dá oito relações e uma regra de leitura (seta é progressão, linha é ligação, nada é coleção). «Antes e depois» não é peça nomeada em catálogo nenhum.
- As referências do dono, medidas pelo A1 Gallery: superfície quase preta, borda fina no lugar de sombra, raio de 4 a 8 px, gradiente raro, número de 3 a 4,8 vezes o corpo.
- Ícones: Lucide (ISC), Tabler (MIT) e Phosphor (MIT) são as famílias de linha grandes e permissivas. Medi 76 ícones Lucide: 33 kB crus, 15 kB como sprite `<symbol>` inline. Peso não é o problema.
- O que não cabe embutido é motor de layout em runtime: `mermaid.min.js` tem 5,6 MB e o ELK 1,6 MB. O resto do inventário é CSS e SVG inline.
- Licença com pegadinha: Remix Icon passou a licença própria em janeiro de 2026 (o npm ainda diz Apache-2.0), Font Awesome Free exige atribuição, e logo de marca é assunto de marca registrada.

## Achados

### 1. Como os catálogos se organizam

**Visto.** Cada linha é o que a própria ferramenta lista.

| Fonte | Eixo do catálogo | Tamanho | O que entra |
| --- | --- | --- | --- |
| Slidev [1][2] | arquétipo de slide, lista plana alfabética | 19 layouts | `cover`, `intro`, `section`, `statement`, `fact`, `quote`, `two-cols`, `two-cols-header`, `image*`, `iframe*`, `center`, `full`, `end`, `default`, `none` |
| Spectacle [3][4] | arquétipo (`SlideLayout.*`), à parte dos primitivos | 14 layouts | Full, Center, TwoColumn, List, Section, Statement, BigFact, Quote, Code, MultiCodeLayout, HorizontalImage, VerticalImage, ThreeUpImage, FullBleedImage |
| Beautiful.ai [5][6] | efeito narrativo | «300+» anunciados; 61 nomes na biblioteca pública | Impact, Structural, Essential, Comparison, Diagrams & Timeline, People, Product & Customer, Data & Chart |
| SmartArt [7] | relação que a figura exprime | 8 tipos | List, Process, Cycle, Hierarchy, Relationship, Matrix, Pyramid, Picture |
| Duarte Diagrammer [8] | relação entre informações | 5 categorias, «over 4,000» diagramas | Flow, Network, Stack, Segment, Join |
| Mermaid [9] | gramática do diagrama | 33 tipos | Flowchart, Swimlanes, Sequence, State, C4, Timeline, Block, Architecture, Kanban, Quadrant, Venn… |
| Gamma [10] | bloco → Layouts | não publicado | timeline, columns, gallery |
| reveal.js [11] | sem catálogo | 4 helpers | `r-stack`, `r-fit-text`, `r-stretch`, `r-frame` |
| Tremor [12] | tipo de peça de painel | 14 de UI, 11 visualizações | Card, Callout, Badge, Divider, Table; Bar List, Category Bar, Progress Bar, Tracker |

- **Visto.** O Beautiful.ai descreve a categoria pelo efeito na plateia: Impact é «Create ‘wow’ moments that make an impact», Comparison é «Help your audience choose, believe, and buy», Diagrams and Timeline é «Clarify complex ideas with confidence» [5].
- **Visto.** A regra de leitura do SmartArt: «Layouts that contain arrows imply flow or progression in a certain direction. Layouts that contain connecting lines instead of arrows imply connections, but not necessarily flow or progression»; sem linha nem seta, coleção sem relação forte. A página pede texto limitado aos pontos-chave e avisa que alguns layouts têm número fixo de formas [7].
- **Visto.** No Gamma, trocar de layout reaproveita o conteúdo [10]. No Spectacle, `Quote` exige `attribution` e `BigFact` separa o fato de `factInformation` [3]: o arquétipo carrega o contrato de conteúdo.
- **Visto.** O C4 pede, em qualquer notação: título com tipo e escopo, legenda, tipo explícito e descrição curta em cada elemento, e toda linha unidirecional e rotulada [13].
- **Inferido.** São dois catálogos, não um: o de slides por arquétipo ou efeito, o de figuras por relação. Nenhuma fonte cruza os dois eixos.
- «Sugestão» (catálogo): duas prateleiras, slides por função narrativa e figuras por relação expressa, com a regra seta/linha/nada escrita como regra do kit.

### 2. O que as referências do dono usam

**Visto**, medido pelo A1 Gallery sobre as páginas vivas [14]; os percentuais são a fatia das seções medidas de cada site. O esqueleto de títulos eu li por `curl` [16].

| Site | Fundo e superfície | Raio | Sombra | Borda | Gradiente | Esqueleto |
| --- | --- | --- | --- | --- | --- | --- |
| mckp.live | #000000, #101010 | 8 px | 0% | 33% | 17% | hero, contadores («11 mockups, 69 presets and counting»), grade de miniaturas, changelog, FAQ, CTA |
| deadwater.fr | #111111, texto #cfcfcf e #616161 | 6 px | 0% | 20% | 0% | hero, lista de projetos, grade de 4 cards, serviços em 3 grupos, distinções |
| audion.ai | #0a0a0a, #1d1d21 | 4–5 px | 7% | 57% | 14% | hero, «$100M+», 4 passos (Predict, Produce, Activate, Measure), casos com número, CTA |
| refined.framer.website | sem seções no A1 | — | — | — | — | Projects, Solutions, depoimentos, Pricing, FAQ, CTA |

- **Visto** (capturas). Audion monta a **linha de caso**, numa seção de fundo claro: etiqueta de categoria com borda, imagem, nome com selo «New», número grande (+28pts, x2, 78%) com a legenda ao lado, filete e uma frase de contexto. Deadwater monta **grade 2x2 de cards só com borda fina**, figura geométrica de linha no topo, título, corpo ancorado no pé; e uma **lista em duas colunas** (categoria à esquerda, itens à direita) sem caixa, sob um título em duas vozes, frase clara seguida de frase apagada.
- **Visto.** Em cinco seções «stats» de sites escuros [15] há quatro formas de número: dentro de uma figura (Cache: 0.1% num disco aceso numa grade de discos), faixa de quatro números (Debut Studio, 72 px sobre 16 px), três células de borda fina (Profound, 48 sobre 16) e lista vertical com número à esquerda e título e frase à direita, filete entre linhas (Alphamark, 86 sobre 18). Nenhuma das cinco usa sombra ou gradiente.
- **Visto.** Em «how-it-works» [15]: lista numerada com bolinha (Krea), colunas «01 ALIGN, 02 DIAGNOSE» (Modern Practice) e acordeão em que o passo ativo fica claro e os outros apagados, ao lado de uma figura (Digital Metal). Em «features», o bento do Framer usa células de tamanhos diferentes, cada uma com miniatura de interface e rótulo com seta.
- **Visto.** O A1 marca Refined com «Serif» e «Light green» (embora liste só Geist e Inter), mckp com Instrument Serif e Audion com «Green» [14]. **Inferido:** as referências valem pela estrutura; trazem pontos que as restrições do dono excluem.

### 3. Inventário candidato: componentes de slide

**Inferido** na síntese e na função, quando a fonte não a declara; a coluna da direita é **visto**.

| Peça | Função narrativa | Onde existe |
| --- | --- | --- |
| Capa | abre e nomeia o assunto | `cover`, `intro` [1]; Title [6] |
| Agenda | promete o percurso | Agenda [6]; `Toc` [2] |
| Divisor de seção | marca a virada de capítulo | `section` [1]; Section [3]; Section Break [6] |
| Afirmação | a tese: uma frase é o slide | `statement` [1]; Statement [3]; Headline [6] |
| Número grande | a prova num número, com legenda | `fact` [1]; BigFact [3]; Big Number [6]; Audion |
| Faixa de números (3 ou 4) | escala por acúmulo | Debut Studio, Profound [15] |
| Linhas de número com explicação | cada número com o seu porquê | Alphamark [15] |
| Citação | a voz de terceiro que dá crédito | `quote` [1]; Quote [3]; Quotation [6] |
| Duas colunas | par texto e figura, ou contraste | `two-cols`, `two-cols-header` [1]; TwoColumn [3] |
| Comparação lado a lado | ajuda a escolher | Comparison, SWOT [6] |
| Grade de cards com ícone | itens paralelos, sem ordem | Deadwater; Icon Slide [6]; List [7] |
| Bento (células desiguais) | itens paralelos em que um manda | Framer, Customer.io [15] |
| Lista categoria → itens | inventário sem caixa | Deadwater |
| Lista numerada de passos | sequência curta | List [3]; Number List [6]; Krea [15] |
| Linha de caso | evidência: quem, quanto, em que contexto | Audion |
| Imagem cheia, imagem com texto, grade de fotos, moldura de tela | mostra a coisa, ou o produto como prova | `image*` [1]; FullBleedImage, ThreeUpImage [3]; Photo Grid, Desktop, Laptop [6]; mckp |
| Grade de logos, pessoas | prova social, quem assina | Logo Grid, Team [6] |
| Tabela | detalhe consultável | Table [4][6][12] |
| Código | o trecho exato, em deck técnico | Code, MultiCodeLayout [3] |
| Destaque (callout) | a ressalva ou o «portanto» | Callout [12]; `r-frame` [11] |
| Encerramento | o próximo passo | `end` [1]; Contact [6] |

- **Visto.** Átomos presentes nas capturas e nas ferramentas: rótulo de seção em caixa alta («HOW IT WORKS»), etiqueta com borda («QSR / Retail»), selo («New»), filete, índice numérico («01»), título em duas vozes, número do slide e total (`SlideCurrentNo`, `SlidesTotal` [2]), barra de progresso e notas do apresentador (`Progress`, `Notes` [4]).
- «Sugestão» (componentes): prototipar primeiro o núcleo comum aos catálogos mais as quatro peças vistas nas referências (linha de caso, linhas de número, grade de cards de borda fina, lista categoria → itens); pessoas, logos e moldura de tela esperam um deck real pedir.

### 4. Inventário candidato: diagramas de caixas

**Inferido** na síntese; **visto** na coluna da direita.

| Peça | Relação que exprime | Onde existe |
| --- | --- | --- |
| Fluxo linear | passos numa direção | Process [7]; Process Diagram, Sequence [6]; Flow [8] |
| Fluxo com decisão | caminho com escolha | Process («create a flow chart»), Hierarchy («decision tree») [7]; Flowchart [9] |
| Ciclo | processo contínuo | Cycle [7]; Cycle, Arrow Cycle [6] |
| Funil | perda ou filtro por etapa | Funnel, Horizontal Funnel [6] |
| Hierarquia, árvore | quem contém ou comanda quem | Hierarchy [7]; Org Chart [6]; Mindmaps [9] |
| Camadas | o que se apoia em quê | Stack [8]; Pyramid [7]; Block [9] |
| Arquitetura (zonas, nós, conexões rotuladas) | o que fala com o quê | C4: contexto, container, componente [13]; Architecture [9] |
| Centro e satélites | um núcleo e o que orbita | Hub and Spoke [6]; Network [8] |
| Rede | ligações sem direção | Relationship [7]; Connection Diagrams [6] |
| Matriz 2x2 | posição em dois eixos | Matrix [7]; Quadrant, SWOT [6] |
| Interseção | o que é comum | Venn [6][9]; Join [8] |
| Raias | quem faz o quê ao longo do tempo | Swimlanes [9]; Journey Map [6] |
| Linha do tempo, roadmap | ordem no tempo | Timeline, Roadmap [6]; Timeline [9] |
| Antes e depois | a transformação | sem peça nomeada; o mais próximo é Comparison [6] e Counterbalance Arrows, de «two opposing ideas» em duas formas fixas [7] |

- **Inferido.** Peças internas que todo diagrama acima reutiliza: nó (tipo, nome, descrição curta), zona com rótulo, conector, ponta de seta, rótulo do conector, legenda, título, índice de passo e o estado «um nó aceso, os outros apagados» do acordeão da Digital Metal. A lista sai do que o C4 exige [13] somado à regra do SmartArt [7].
- **Inferido.** Funil, pictograma («Pictograph» [6], o disco de 0.1% da Cache) e barra de progresso (Tremor [12]) ficam na fronteira com a pesquisa de dados.
- «Sugestão» (diagramas): tratar «antes e depois» como composição de duas figuras iguais com um nó trocado, e levar ao protótipo seis relações primeiro: fluxo, ciclo, hierarquia, camadas, arquitetura e matriz 2x2.

### 5. Sistema de ícones

**Visto.** Versão, licença e contagem vêm do registro do npm e da listagem do jsDelivr [17]; o tamanho é o do SVG cru, sem minificar.

| Família | Licença | Ícones | Mediana por SVG |
| --- | --- | --- | --- |
| Lucide 1.82.0 | ISC [18] | 2.437 | 466 B |
| Tabler 3.53.0 | MIT [20] | 5.509 outline, 1.054 filled | 540 B |
| Phosphor 2.1.1 | MIT [21] | 1.512 em cada um de 6 pesos | 458 B (regular) |
| Heroicons 2.2.0 | MIT | 324 (outline 24) | 434 B |
| Material Symbols (svg-400) 0.49.0 | Apache-2.0 | 7.890 outlined | 436 B |
| Remix Icon 4.9.1 | Remix Icon License v1.0 [22] | 3.229 | 467 B |
| Font Awesome Free 7.3.1 | CC BY 4.0 nos SVG [23] | 2.883 | 802 B |
| Simple Icons 16.38.1 | CC0 no projeto [24] | 3.472 marcas | 889 B |

- **Visto** (medi). Um subconjunto de 76 ícones Lucide de uso em apresentação (setas, tendência, estado, pessoas, servidor, nuvem, camadas) soma 33.181 B em arquivos crus e 14.773 B reescrito como `<symbol id viewBox>`, com os atributos comuns fora de cada ícone. O sprite completo do Lucide tem 606 kB, o do Tabler outline 2.034 kB, e a fonte de ícones do Lucide 318 kB [17].
- **Visto.** Lucide e Tabler são traço de 2 px em grade 24, com `stroke="currentColor"` e `stroke-width` no SVG raiz [19][20]; Phosphor é contorno preenchido em viewBox 256, e o peso (thin, light, regular, bold, fill, duotone) é outro arquivo. **Inferido:** família de traço dá espessura ajustável por tema sem trocar de arquivo.
- **Visto.** `<use href="#id">` duplica um elemento do mesmo documento; `width` e `height` só valem se o alvo for `<svg>` ou `<symbol>` com `viewBox`; `data:` no `href` do `<use>` está descontinuado; os nós clonados ficam num DOM não exposto e não herdam CSS garantidamente [25]. **Inferido:** o sprite fica inline no HTML, não num data URI.
- **Visto.** ISC e MIT pedem que o aviso de copyright e de permissão acompanhe as cópias [18][20][21]; os SVG do Lucide já trazem `<!-- @license lucide-static v1.82.0 - ISC -->`. A licença do Remix proíbe revender os ícones como pacote, criar biblioteca concorrente e usar ícone como logo, e cita apresentação entre os usos permitidos [22]. O Simple Icons avisa que o CC0 do projeto não se estende a cada marca [24].
- **Visto.** A Deadwater não usa pictograma literal nos cards: usa figuras geométricas de linha (círculos concêntricos, círculos sobrepostos) [14].
- «Sugestão» (ícones): uma única família de traço em subconjunto inline, com o aviso de licença num comentário, comparada em protótipo com marcas geométricas abstratas no estilo da Deadwater.

### 6. O que é viável num arquivo único offline

- **Visto** (medi em [17]). `mermaid@12.4.0/dist/mermaid.min.js` tem 5.622 kB (MIT); `elkjs@0.12.2/lib/elk.bundled.js` tem 1.611 kB (EPL-2.0 OR GPL-3.0-or-later); `leader-line` 98 kB; `roughjs` 27 kB. Para escala, o reveal.js inteiro tem 116 kB de JS e 53 kB de CSS.
- **Inferido.** A seção 3 é texto em grade CSS; a seção 4 é caixa com conector em SVG inline. Nenhuma peça exige biblioteca em runtime; quem exigiria é o layout automático de grafo.
- **Inferido, não medido.** O peso de um deck offline vem de imagem embutida (foto, moldura de tela, logo), não de componente nem de ícone.
- «Sugestão» (offline): posição de nó e de conector calculada na geração do arquivo, sem motor de layout embutido.

### Fontes

- [1] https://sli.dev/builtin/layouts · [2] https://sli.dev/builtin/components
- [3] https://raw.githubusercontent.com/FormidableLabs/spectacle/main/docs/react-slide-layouts.md · [4] https://nearform.com/open-source/spectacle/docs/api-reference
- [5] https://www.beautiful.ai/smart-slides · [6] https://www.beautiful.ai/slide-templates
- [7] https://support.microsoft.com/en-us/topic/7da91a18-238f-4755-96e7-8454c5102fc3
- [8] https://www.duarte.com/blog/duarte-diagrammer-thousands-of-free-diagrams-at-your-fingertips/
- [9] https://mermaid.js.org/intro/ · [10] https://help.gamma.app/en/articles/11029130-what-s-the-fastest-way-to-transform-content-and-layouts · [11] https://revealjs.com/layout/ · [12] https://www.tremor.so/docs/getting-started/installation
- [13] https://c4model.com/ · https://c4model.com/diagrams/notation
- [14] https://www.a1.gallery/website/mckp · https://www.a1.gallery/website/deadwater · https://www.a1.gallery/website/audion · https://www.a1.gallery/website/refined
- [15] https://www.a1.gallery/website/cache · /debut-studio · /profound · /alphamark · /deel · /krea · /modern-practice · /digital-metal · /framer-2025 · /customerio-2026
- [16] https://refined.framer.website/ · https://mckp.live/ · https://www.deadwater.fr/ · https://www.audion.ai/
- [17] `https://registry.npmjs.org/<pacote>/latest` e `https://data.jsdelivr.com/v1/packages/npm/<pacote>@<versão>?structure=flat`, em 2026-11-27
- [18] https://raw.githubusercontent.com/lucide-icons/lucide/main/LICENSE · [19] https://lucide.dev/contribute/icon-design-guide
- [20] https://raw.githubusercontent.com/tabler/tabler-icons/main/LICENSE · https://raw.githubusercontent.com/tabler/tabler-icons/main/README.md
- [21] https://raw.githubusercontent.com/phosphor-icons/core/main/LICENSE · [22] https://raw.githubusercontent.com/Remix-Design/RemixIcon/master/License
- [23] https://raw.githubusercontent.com/FortAwesome/Font-Awesome/7.x/LICENSE.txt · [24] https://raw.githubusercontent.com/simple-icons/simple-icons/develop/DISCLAIMER.md
- [25] https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/use

## O que ficou sem resposta

- **Quais peças os decks reais do dono pedem.** O inventário sai de catálogos alheios; não medi a frequência de cada peça no material dele. É a lacuna que mais pesa.
- **Nada foi renderizado.** Não testei `currentColor` atravessando `<use>` (a página do MDN não trata disso), nem a legibilidade de ícone de grade 24 em tamanho de projeção, nem como desenhar conector sem motor de layout.
- **A lista do Beautiful.ai pode estar incompleta.** Os 61 nomes vieram de leitura automática da página, contra «300+» anunciados; a central de suporte devolveu 403.
- **Layouts de Keynote, PowerPoint e Google Slides.** As páginas da Apple que li não listam os nomes; não cito de memória.
- **Subconjuntos do Duarte Diagrammer e layouts do Gamma** não estão nas páginas lidas; o Tailwind Plus exigiu login.
- **As amostras do A1 são pequenas** (quatro ou cinco seções por busca): exemplo, não estatística.
- **Logos de marca e de tecnologia** para diagrama de arquitetura não foram pesquisados: a licença é por marca.
- **Fronteira com a pesquisa de dados.** Número com variação, barra de progresso, pictograma e funil podem pertencer a ela.
