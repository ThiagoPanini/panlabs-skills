# O que denuncia uma apresentação feita por IA, e o que evita cada sinal

Laudo de pesquisa, 2026-11-27. As chaves entre colchetes apontam para a lista de fontes no fim. Citações em inglês estão como a fonte as escreveu. «Consenso» quer dizer três ou mais fontes independentes com exemplo; «inferência» marca o que é meu e não da fonte.

## Resumo

- As fontes dão a mesma causa para todos os sinais: sem direção, o modelo escolhe a opção mais comum do treino em cada decisão (fonte, cor, layout, frase), e o conjunto dessas escolhas é o que se reconhece [Anth] [Cer] [Stig].
- No visual, têm consenso: gradiente roxo-azul, card dentro de card, grade de cards idênticos, emoji no lugar de ícone, barra colorida ao lado ou embaixo do título, números em formato de dashboard e fonte Inter. Com duas fontes: neon com brilho sobre fundo escuro e rótulo em caixa alta acima do título.
- O alvo do dono fica perto da zona mais reconhecida. Um prompt que pede só «dark mode» devolve fundo escuro, excesso de cards, Inter, título em gradiente e três colunas [Cer]. O catálogo mais completo diz para manter o escuro e tirar o brilho [Imp]. As restrições dele (sem serifada, sem gradiente, sem verde) já eliminam por construção a serifada itálica, o texto em gradiente, o halo radial e a paleta creme.
- No texto, o consenso mais forte nos dois idiomas é o contraste pronto («não é X, é Y»), a tríade, a atribuição vaga e o vocabulário de ênfase. O travessão deixou de ser sinal confiável em 2026 [Econ] [Wiki].
- Proibir um sinal desloca o default para o vizinho, e quatro fontes registram isso [Anth] [Li] [Wiki] [Imp].
- Quase todo sinal visual se mede no HTML e no CSS, sem navegador. A captura acrescenta cor e densidade, e a comparação entre slides acrescenta ritmo. Fica com o humano julgar se o destaque corresponde ao que importa e se o visual pertence ao conteúdo.
- A evidência em português é fraca: não achei estudo de corpus em português, e as listas são observação de autor ou tradução do inglês.

## A causa, e o que acontece quando se proíbe

O que as fontes mostram: a Anthropic chama o fenômeno de "distributional convergence" e nomeia os defaults, "Inter fonts, purple gradients on white backgrounds, and minimal animations" [Anth]. A Cerebras o atribui a um treino "heavily biased towards SaaS products, dashboards, component libraries, and startup landing pages" [Cer]. Stigzelius diz que a IA "optimizes for the average" [Stig].

O deslocamento aparece em quatro fontes. O prompt da Anthropic contra Inter observa que o modelo passa a convergir em Space Grotesk [Anth]. Dan Li escreve que o remendo no prompt "just pushes the AI from its first choice (which used to be dark-colored pages with bright green accents) to its next choice (beige backgrounds with bright accents)" [Li]. O Impeccable abre o catálogo com "AI slop changes with the era and the model" e mostra três gerações em abas datadas de 2022, 2025 e 2026: gradiente roxo com vidro e neon, layout editorial bege, e neobrutalismo [Imp]. A Wikipedia registra, com «citation needed», que suprimir o travessão empobreceu a pontuação, e pede: "Please do not merely treat these signs as the problems to be fixed; that could just make detection harder." [Wiki]

Inferência: uma lista de proibições entregue ao modelo tende a produzir a geração seguinte do mesmo problema. O que as fontes recomendam no lugar é escolha positiva e fixa: template codificado [Li] e tokens de design decididos antes do código [Cer].

## Sinais visuais

| Sinal | Exemplo que a fonte mostra | Força | Contramedida | Onde se mede |
|---|---|---|---|---|
| Gradiente roxo-azul e paleta «de IA» | "Purple gradients and bright cyan on dark backgrounds are familiar AI defaults" [Imp]; "Hero section with gradient text" [Cer]; hero roxo-azul [Hum] [Anth] | Consenso; a origem no `bg-indigo-500` do Tailwind é anedota [Wat] | Um fundo e um ou dois acentos escolhidos de propósito [Li] | HTML: `gradient`, `background-clip: text`, matiz dos tokens. Captura: histograma de matiz |
| Neon e brilho sobre escuro | "aurora borealis glow thing" e acento de alto croma [Hum]; "Dark mode with glowing accents", "A bright halo on a dark page is a familiar AI background effect" [Imp] | Duas fontes | "Keep the dark theme if it suits the product, and reduce the glow" [Imp] | HTML: `box-shadow` colorido de blur largo, `radial-gradient`, `filter: blur`. Captura: croma do acento |
| Card em tudo, card dentro de card | "everything goes in a card" [Hum]; "so it adds more cards" [Cer]; "Nested cards" [Imp] | Consenso | "use spacing, typography, and dividers instead of nesting containers" [Imp] | HTML: profundidade de contêiner com fundo ou borda |
| Grade de cards idênticos, três colunas | "Repeated icon, heading, and text cards give every point the same weight" [Imp]; "Feature section with three columns" [Cer]; "perfectly symmetrical sections" [LaC] | Consenso | Agrupar ideias afins e variar o layout quando o conteúdo pede [Imp] | HTML: três ou mais irmãos de mesma estrutura (inferência; o Impeccable deixa com o humano) |
| Ícone em quadrado arredondado acima do título | "An icon in a rounded square above a heading is a familiar AI feature-card pattern" [Imp] | Uma fonte | Ícone ao lado do título, sem moldura [Imp] | HTML |
| Emoji como ícone | emoji como "the go-to icon" [Hum]; emoji abrindo título e item [Wiki]; ✅ a 167× e 🚀 a 26× a taxa humana [Pan]; "three symmetrical emojis" [LaC] | Consenso | Conjunto de ícones de verdade [Hum] | HTML: codepoints |
| Barra, aba ou linha de acento | "accent lines under titles", "a hallmark of AI-generated slides" [Pptx]; "a tiny colored bar on top or on the side" [Li]; "rainbow side tab" [Hum]; "Side-tab accent border" [Imp] | Consenso, quatro fontes | Espaço em branco ou cor de fundo no lugar da linha [Pptx] | HTML: `border-left` grosso e colorido; filete junto ao título |
| Rótulo acima do título, pill, número de seção | "an all-caps mini-label (“TRAINING COST,” “DATA”)" [Li]; "Label above a heading", "Badge above the main headline", "Tiny numbered section labels" [Imp] | Duas fontes | Tirar o rótulo, ou levar a palavra útil para o título [Imp] | HTML: texto pequeno em caixa alta antes do título |
| Dado em formato de dashboard | "a row of oversized stat tiles", "six numbers with equal weight" [Li]; "A huge number with a small label and supporting stats" [Imp]; "everything look like an AI SaaS dashboard" [Cer] | Consenso | Um ponto por slide, com dado real em um gráfico [Li] | HTML: contagem de blocos número-rótulo de peso igual |
| Fonte default | Inter, Roboto, Arial, system fonts [Anth]; "Inter and Geist" [Imp]; "Inter font" [Cer] | Consenso | Uma família e um peso fixos por nível de texto [Li] | HTML: `font-family` |
| Serifada itálica no título, fundo creme | "Seventy years, *five waves*"; "warm cream canvas with muted red accents" [Li]; "Italic serif display headline", "Cream / beige palette" [Imp] | Duas fontes | Já excluído pelas restrições do dono | HTML |
| Bolinha de status | "Status dots" [Hum]; "Pulsing status dot" [Imp] | Duas fontes | Rótulo de texto [Hum] | HTML |
| Ilustração de formas genéricas | "A scene built from generic circles and blocks can look like placeholder art" [Imp] | Uma fonte | "Choose imagery that says something specific about the product" [Imp] | Parcial no HTML; o resto é humano |
| Peso igual para tudo | "Flat type hierarchy", "Monotonous spacing" [Imp]; "No composition sense" [Cer] | Duas fontes | Diferença clara de tamanho e peso; itens afins próximos, grupos distantes [Imp] | HTML: razão entre tamanhos de fonte, variância dos espaços. O acerto do destaque é humano |

As contramedidas atribuídas a [Hum] são o inverso do conselho satírico do artigo, que não escreve correções. Com uma fonte só, a skill `pptx` da Anthropic acrescenta: corpo de texto centralizado, azul por default e slide só de texto, "avoid plain title + bullets" [Pptx].

### Composição e ritmo do deck

- **Mesmo layout slide após slide.** "The same hero, metrics, and feature grid repeat with different colors. The layout barely responds to the content." [Imp]; "an overly orderly structure" [LaC]; o guia da Gamma, fornecedor que não consegui abrir, é citado pela busca dizendo o mesmo [Gam]. Consenso, com uma pista.
- **Título que rotula em vez de afirmar.** "topic-label titles" contra "full-sentence action titles", e títulos que lidos em sequência não formam argumento [Stig]. Uma fonte.
- **Slide superlotado e slides redundantes.** "AI overfills slides"; "three slides that essentially say the same thing in slightly different words" [Stig]. Uma fonte.
- **Número redondo sem fonte.** "dashboard-style slides invite the AI to fill tiles with plausible round numbers" [Li]; a IA "can fabricate statistics" [Stig]. Duas fontes.

## Sinais de texto, em inglês e em português

| Sinal | Inglês | Português | Força | Contramedida | Medição |
|---|---|---|---|---|---|
| Contraste pronto | "It's not X, it's Y"; "Not a bug. Not a feature. A fundamental design flaw." [Wiki] [Trop] | «Não é sobre X, é sobre Y» [Can]; «é mais do que um X, é um Y» [Tab]; «não só X, mas também Y» [Pan] | Consenso nos dois idiomas; "The single most commonly identified AI writing tell" [Trop]; 3× a taxa humana [Pan]; confirmado em [FCB] | Afirmar direto o que a coisa é [Tab] | Regex; o Impeccable dispara com 3 por arquivo [Bot] |
| Tríade | "adjective, adjective, adjective" [Wiki] | «passado, presente e futuro» [Pan] | Consenso [FCB]; 19 contra 5 por 10 mil palavras [Pan]; humanos também usam | Listar os itens que existem (inferência) | Regex, com falso positivo |
| Vocabulário de ênfase | delve, crucial, pivotal, showcase, underscore, tapestry, landscape, robust, testament [Wiki]; "delves" a 28× o esperado [Kob]; "tapestry" em 23% das saídas do GPT-4o [Rei] | «crucial», «fundamental», «mergulhar», «insight» [Sab]; «No mundo acelerado de hoje» [Pan] | Consenso em inglês, com dois estudos; opinião e tradução em português | Palavra concreta do assunto (inferência) | Lista |
| Gerúndio de fecho | "…, highlighting the image" [Wiki]; oração de particípio presente a 5,3× no GPT-4o [Rei] | «…, garantindo…», «…, reforçando…» (inferência: decalque, sem fonte em português) | Estudo e guia em inglês | Dizer a consequência em frase própria (inferência) | Regex: vírgula seguida de gerúndio |
| Inflação de importância | "stands as a testament", "marking a pivotal moment" [Wiki] | «Um marco importante para o setor»; «Isso importa.» [Tab] | Duas fontes | Escrever o efeito concreto [Tab] | Lista |
| Atribuição vaga | "Experts argue", "Industry reports" [Wiki] [Trop] | «Especialistas apontam», «estudos indicam» [Tab] | Consenso | Nomear fonte, data e link [Tab] | Lista; presença de fonte citada |
| Anúncio e passagem | "Here's the thing", "Let's dive in", "The result? Devastating.", "It's worth noting" [Trop] | «Vale ressaltar que», «É importante notar que» [Sab]; «Olhando adiante» [Tab] | Consenso | Cortar a frase [Tab] | Lista |
| Aforismo e fragmento | "He published this. Openly. In a book." [Trop]; "the motivational aphorism" [LaC] | parágrafo que fecha com frase de efeito [Tab]; frases muito curtas [Can] | Consenso | Afirmação específica e verificada [LaC] | Parcial: sequência de frases de até três palavras |
| Promocional | "seamless", "supercharge", "world-class" [Trop] [Imp]; "in today's fast-paced world" [Stig] | «inovador», «transformador», «disruptivo», «poderoso» [Sab] | Consenso; [Wiki] já o trata como histórico em prosa (2023–2025) | Fato verificável no lugar do adjetivo [Tab] | Lista de cerca de 30 frases [Bot] |
| Formatação | title case, negrito em excesso, bullet com rótulo em negrito, seta → [Wiki] [Trop]; negrito a 43× e → a 48× [Pan] | iniciais maiúsculas; vírgula de Oxford («maçãs, bananas, e laranjas») [Sab] | Consenso | Caixa de frase, negrito raro (inferência) | HTML |
| Travessão | "Overuse of em dashes (2022–September 2026)", hoje histórico [Wiki]; "only Claude uses more em-dashes than human writers" [Econ] | Pontuação tradicional do português [Pov] | Sinal em queda | Nem banir nem forçar [Pil] | Contagem, de pouco valor |
| Ritmo uniforme | Frases longas de tamanho parecido [FCB]; menos vírgula, ponto e vírgula e parêntese; "'and' is their most overused word" [Econ] | Parágrafos de mesmo tamanho [Tab] | Duas fontes | Alternar frase curta e longa [Pil] | Desvio do comprimento; pouco aplicável a slide (inferência) |

O que os estudos dizem do inglês: o vocabulário em excesso de 2024 nos resumos do PubMed é "almost entirely of style words", e dessas 379 palavras 66% são verbos e 14% adjetivos [Kob]. Modelos ajustados por instrução usam nominalização a 1,5–2× a taxa humana [Rei]. O Economist ainda acha sufixo latino em excesso em 2026, e a cobertura nota que a diferença diminui a cada versão [Econ] [FCB].

O que há em português: Sabbatini (UFPE, 2024) lista de observação própria e avisa que algumas listas exageram, porque as palavras são do vocabulário comum [Sab]. O Canaltech traz exemplos nativos [Can]. TabNews e Pangram trazem exemplos traduzidos de medição feita em inglês [Tab] [Pan]. Sabbatini aponta três marcas de caixa e pontuação, todas medíveis, que leio como decalque do inglês (inferência): uso frequente de iniciais maiúsculas, vírgula de Oxford na enumeração e ponto final dentro da citação [Sab].

## O que uma máquina mede

| Camada | O que dá para medir | Precedente |
|---|---|---|
| HTML e CSS, estático | Gradiente; texto em gradiente; sombra de brilho; borda lateral de acento; aninhamento de card; família de fonte; emoji; rótulo em caixa alta; blocos número-rótulo; matiz e croma dos tokens de cor | O Impeccable tem 62 regras determinísticas, sem LLM; as marcadas «Source» rodam sobre arquivo, "no browser needed" [Imp] |
| Texto extraído | Contraste pronto, tríade, listas de vocabulário e de frase promocional, atribuição vaga, title case, negrito, travessão, palavras por slide | Taxas por 10 mil palavras [Pan]; lista de 900 palavras em excesso [Kob]; listas da Wikipedia [Wiki]; regras de copy do Impeccable [Bot] |
| Captura do slide | Distribuição de matiz, área ocupada por texto, simetria, contraste, estouro e sobreposição de texto | O Impeccable reserva ao navegador estouro, oclusão e comprimento de linha [Imp]; o AIM calcula 17 métricas sobre a interface, "from visual clutter to visual learnability" [AIM] |
| Deck inteiro | Layouts distintos sobre total de slides; maior sequência do mesmo layout; títulos repetidos | Não achei instrumento pronto: inferência |
| Só humano | Se o destaque corresponde à importância; se o visual serviria a qualquer tema; se a figura mostra o mecanismo real | O Impeccable deixa seis padrões como «Design review», entre eles grade de cards idênticos e glassmorphism [Imp] |

Três limites, o primeiro e o terceiro das fontes e o segundo meu:

- As listas envelhecem. A Wikipedia já moveu para «históricos» o travessão, a linguagem promocional e o resumo de seção [Wiki], e o Impeccable escreve que um achado é "a reason to look closer", não um veredito [Imp].
- Inferência: taxa por 10 mil palavras não se transporta para um deck de poucas centenas de palavras. Em slide, a medida útil é contagem absoluta por deck, e uma ocorrência já pesa.
- As métricas do AIM vêm de modelos de percepção e atenção, não de um teste de «parece IA» [AIM].

## Quem percebe

- Quem usa LLM com frequência detecta texto de IA quase sem erro: o voto da maioria de cinco anotadores assim errou 1 de 300 artigos, apoiado em "AI vocabulary", formalidade, originalidade e clareza [Rus].
- Em slides, alunos "cannot reliably identify which slides are AI-generated" e associam baixa qualidade a origem em IA [Lei].
- Inferência: a impressão de «feito por IA» vem do acúmulo de sinais somado à baixa qualidade, e quem a tem com mais precisão é o público que usa IA todo dia.

## Sugestões, uma por tema

- **Visual — Sugestão:** fixar as escolhas no tema que o compilador embute (um acento, uma família, superfícies chapadas) em vez de entregar proibições ao modelo, porque as fontes do deslocamento mostram a proibição trocando um default por outro.
- **Composição — Sugestão:** medir repetição no nível do deck, que é o sinal de ritmo sem instrumento pronto.
- **Texto — Sugestão:** lista de bloqueio curta por idioma, com contagem absoluta por deck, começando pelos três padrões de consenso (contraste pronto, tríade, atribuição vaga).
- **Medição — Sugestão:** antes de escrever régua própria, rodar `npx impeccable detect` sobre um deck gerado hoje e ver quais das 62 regras disparam e quais não fazem sentido em slide.

## O que ficou sem resposta

- **Português.** Não achei estudo de corpus em português nem guia com exemplos nativos datados; a Wikipédia lusófona não tem página equivalente. O gerúndio de fecho em português é inferência minha.
- **Validação visual.** Nenhuma fonte testa os sinais visuais contra a percepção de um público. Os catálogos são observação de praticante, e o único estudo de percepção em slides achou que alunos não distinguem [Lei].
- **Gráfico e diagrama.** Não achei fonte sobre o que denuncia um gráfico ou um diagrama de caixas feito por IA, que é o centro do alvo. Só há o dashboard de números e a ilustração de formas genéricas.
- **Ícone.** Só o emoji e a moldura do ícone têm fonte. Nada sobre conjunto de ícones como sinal.
- **Transporte de web para slide.** [Hum], [Imp], [Anth] e [Cer] falam de página e de interface. Só [Li], [Pptx], [Stig] e [LaC] falam de slide.
- **Limiares do Impeccable.** Os números citados vêm de terceiro [Bot]; não li a regra no código.
- **Fontes que não abri.** O guia da Gamma e uma matéria da Fast Company sobre pitch decks devolveram 403. O Economist foi lido por [Econ] e [FCB], não no original. A lista das 17 métricas do AIM não veio na página.

## Fontes

- [Wiki] Wikipedia, «Signs of AI writing», lida em 2026-11-27: https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing
- [Econ] The Economist, «How to spot AI writing», 2026-07-30, pelo resumo de John Gruber: https://daringfireball.net/linked/2026/08/11/economist-ai-writing
- [FCB] Fast Company Brasil, 2026-08-07, sobre o mesmo estudo: https://fastcompanybrasil.com/ia/esqueca-o-travessao-esses-sinais-entregam-se-um-texto-foi-feito-por-ia/
- [Kob] Kobak e outros, Science Advances, 2025: https://arxiv.org/html/2406.07016v5
- [Rei] Reinhart e outros, PNAS, 2025: https://arxiv.org/html/2410.16107v2
- [Rus] Russell, Karpinska e Iyyer, ACL 2025: https://arxiv.org/abs/2501.15654
- [Lei] Leinonen, Zhang e Hellas, 2026: https://arxiv.org/abs/2605.13532
- [Pan] Pangram, detector comercial, corpus sem tamanho declarado: https://www.pangram.com/pt/signs-of-ai-writing
- [Trop] tropes.fyi, catálogo de 49 padrões com exemplo: https://tropes.fyi/
- [Can] Canaltech, 2026-04-04: https://canaltech.com.br/inteligencia-artificial/dicas-descobrir-se-texto-foi-escrito-por-ia/
- [Tab] TabNews, kalkazuorg, 2026: https://www.tabnews.com.br/kalkazuorg/como-reconhecer-texto-escrito-por-ia-vicios-do-opus-5-5
- [Sab] Marcelo Sabbatini, 2024-12-10: https://iaedpraxis101.substack.com/p/texto-chocho-como-identificar-a-escrita
- [Pov] O Povo, 2026-05-26: https://mais.opovo.com.br/reportagens-especiais/2026/05/26/o-travessao-nao-pertence-ao-chatgpt-nem-qualquer-outro-recurso-da-lingua-portuguesa.html
- [Pil] Pasquale Pillitteri, 2026-08-30: https://pasqualepillitteri.it/pt/news/13508/nao-parecer-ia-escrita-metodo
- [Hum] Jeff Humble, The Fountain Institute, 2026, com captura por sinal: https://pages.thefountaininstitute.com/posts/7-tells-that-a-ui-is-ai-generated
- [Imp] Impeccable, Paul Bakaus, catálogo de 68 padrões e detector: https://impeccable.style/slop e https://github.com/pbakaus/impeccable
- [Bot] Botmonster, leitura de terceiro das regras do Impeccable: https://botmonster.com/web-dev/impeccable-design-detector-rules-59-ai-design-tells/
- [Anth] Anthropic, 2025-11-12: https://www.claude.com/blog/improving-frontend-design-through-skills
- [Pptx] Anthropic, skill pública `pptx`: https://raw.githubusercontent.com/anthropics/skills/main/skills/pptx/SKILL.md
- [Cer] Cerebras, 2026-05-08: https://cerebras.ai/blog/generating-beautiful-uis
- [Li] Dan Li, Plus AI, fornecedor de ferramenta de slides, 2026-07-15: https://plusai.com/blog/how-to-make-ai-slides-that-dont-look-like-ai-slop
- [Stig] Mats Stigzelius, Slideworks, 2026-07-01: https://slideworks.io/resources/how-consulting-decks-differ-from-ai-generated-decks-and-how-to-use-ai-well
- [LaC] Maurizio La Cava, designer de apresentações, 2026: https://www.mlcpresentations.com/en/ai-is-killing-your-presentations-and-your-audience-notices-it-before-you-do/
- [Gam] Gamma, guia do fornecedor, não aberto: https://gamma.app/explore/content/guides/what-ai-makes-presentations-that-dont-look-ai-generated
- [Wat] Relato secundário do post de Adam Wathan, 2025-08-07: https://news.aibase.com/news/20365
- [AIM] Oulasvirta e outros, «Aalto Interface Metrics», UIST 2018: https://www.csc.kth.se/~weinkauf/publications/absoulasvirta18.html
