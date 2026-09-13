# O catálogo

**Este documento é gerado.** O registro que manda é [`compiler/catalog.py`](compiler/catalog.py): o compilador valida por ele, e o bloco abaixo sai dele. Editar este arquivo à mão não muda o que o compilador aceita — muda só o que você lê. `python3 compiler/catalog.py --check` reprova quando os dois discordam, e `--write` põe o registro de volta aqui.

**Um padrão define estrutura e slots, nunca uma medida.** Onde o texto senta, quão grande ele fica e quanto do palco ele ocupa é assunto do palco, não da fonte — um padrão que travasse uma altura seria um padrão quebrado no próximo projetor. Você escolhe o padrão e escreve o texto; a composição vem com ele.

**O orçamento é do slide, mobília inclusive.** O rótulo de uma capa e o kicker de uma pergunta são palavras que a plateia lê, e saem do mesmo teto que a manchete. Nada aqui conta o que você **fala** por cima do slide, que é onde mora tudo o que não coube.

**Os slots obrigatórios são o que mantém o palco cheio.** Todo padrão deste primeiro catálogo diz poucas palavras, e poucas palavras é exatamente o que deixa metade do telão apagado — o portão de render reprova o slide cujo conteúdo ocupa menos de 40% da altura do palco. Um slide de duas palavras sobrevive a esse piso tendo uma **âncora** e um **horizonte**: uma coisa pequena na borda de cima e uma coisa grande embaixo, com o palco entre as duas. É por isso que uma capa exige a linha de `meta` e uma pergunta-pivô exige o `kicker`; sem eles o padrão perde a capacidade de segurar o palco, faça o tema o que fizer.

**Um grupo é uma série, e é a primeira vez que este catálogo precisa de uma (#212).** `número gigante`, `tabela` e `linha do tempo` dizem mais de um fato por slide, e um slot dito uma vez não segura isso. Onde há um grupo, o slide carrega um `<ul>`, um `<ol>` ou um `<table>` — sem `class=` em nenhum dos dois, porque cada padrão tem no máximo um grupo e a própria tag já diz o que é. Um item é um `<li>` (ou uma `<tr>` de uma tabela), com os campos do grupo escritos exatamente como um slot: um `<p>` por campo, o nome do campo na `class=`.

**O que não cabe no slide vai para as notas, e o slide pode chegar em batidas (#215).** Um `<notes>` por seção guarda o que você fala por cima, fora do orçamento de palavras e fora do palco — ele viaja para um painel que só quem apresenta abre. E um slot marcado com o `step` pelado só aparece depois de um avanço, na ordem em que o padrão lê os slots: é uma escolha de ritmo, não de composição, e por isso o palco não se mexe quando a batida cai. O que o portão de render recusa é o palco em branco antes da primeira delas.

**Um ícone é o nome de um slot, nunca um atributo.** O slot de papel **ícone** carrega só o nome Lucide como texto — `<p class="item-1-icon">circle-check</p>` — porque a mesma regra de sempre vale aqui: um slot carrega `class=` e nada mais. O compilador confere o nome contra o conjunto vendorizado em [`themes/base/icons/`](themes/base/icons/) e escreve, na página construída, só os ícones que o deck de fato usa — nunca o conjunto inteiro. A licença do conjunto está ao lado, em [`themes/base/icons/LICENSE`](themes/base/icons/LICENSE).

**O gráfico é um grupo que o compilador desenha em vez de imprimir (#213).** Você escreve a tese, a unidade, a fonte datada e a série — rótulo e valor por ponto —, e a `<section>` ganha um `type=` a mais dizendo em que forma. O que chega à página é um SVG gerado, e a medição do [#94](https://github.com/ThiagoPanini/panlabs-skills/issues/94) é o motivo de ser assim: o mesmo gráfico de barras custou 30 linhas e 79 coordenadas escritas à mão contra duas linhas de dado por um gerador, e o eixo do gerador saiu melhor do que o da mão. **Nenhuma cor é escrita no SVG** — cada marca leva uma classe, e o tema pinta; é assim que o mesmo gráfico troca de identidade junto com o deck. **Um valor é um número puro**, dígitos com vírgula decimal: a unidade mora no slot `unit`, e o número é desenhado exatamente como foi escrito. **Rótulo tem largura máxima**, porque SVG não mede texto e um rótulo comprido não quebra linha nem reclama — ele passa por baixo do vizinho ou sai pela borda; o compilador recusa antes, dizendo em quantos caracteres ele cabe.

**A figura é o slot que este catálogo não limita (#214).** Todo padrão acima diz o que vai dentro dele; `figura com legenda` diz apenas **de que** a figura pode ser feita, porque o momento em que o catálogo não tem o que o slide pede — um ciclo, um organograma, um fluxo — é o momento que a spec se recusa a sacrificar. Você escreve um `<svg>` e desenha, ou aponta um `<img src="…"/>` para um arquivo e o compilador o embute em base64. Sem `title`, a figura fica com o palco inteiro; com ele, divide. **Toda cor é do tema**: `fill` e `stroke` só aceitam `none` ou `var(--token)`, e é isso que faz o mesmo desenho trocar de identidade junto com o deck. **O vocabulário do desenho é fechado**, e é ele — e não uma regra por ameaça — que recusa `<script>`, `<use>`, `href=` e `style=`. **E o arquivo é conferido antes de virar página**: caminho que não existe, peso acima do teto e bytes que não são do formato que a extensão promete recusam a construção, que é como «retrato vazio proibido» deixa de ser doutrina e vira régua.

**Todo número que chega ao palco diz de onde veio, e é o cabeçalho que diz (#238).** Um `<sources>` depois da direção de arte lista as fontes do deck — uma por `<li>`, com um `id=` e um `<p>` por campo —, e os cinco padrões que põem número ou citação no palco carregam um slot `source` obrigatório com **só esse id dentro**. O palco imprime «o quê · quando» a partir do bloco, então a mesma fonte citada por quatro slides é escrita uma vez e corrigida em um lugar. Foi assim que a v2 deixou de cobrar só que a linha de fonte existisse: **a data agora é uma data**, com mês e ano, e uma citação é conferida contra o trecho literal da fonte que ela cita — com `[…]` onde você cortou palavras, porque um slide orça trinta delas e um parágrafo real gasta noventa.

**Os dezoito padrões cabem em dois exemplos, e a árvore carrega exatamente esses dois.** [`examples/canonical.deck.html`](examples/canonical.deck.html) é o canônico, no tema `panlabs`: a capa numerada, o número gigante, as métricas em linha, a linha do tempo, a tabela, as seis formas de gráfico e as duas metades da figura — a desenhada à mão e a importada por caminho —, com o divisor, o título-tese, a afirmação de tela cheia e o fecho entre elas. [`examples/proposal.deck.html`](examples/proposal.deck.html) é a contraparte no tema `base`: a capa manchete, a pergunta-pivô, duas e três colunas, a comparação, a citação e a lista com ícones, mais as notas do apresentador, os fragmentos e uma figura desenhada — a única do corpus cujas duas cores de conteúdo foram escolhidas por uma pessoa em vez de gastas por um gráfico. Os dois compilam pelo comando documentado no [`SKILL.md`](SKILL.md), e os dois são **sintéticos** — nenhum número neles foi medido em lugar nenhum.

<!-- catalog:begin -->

O cabeçalho é o próprio `<deck>`, e todos os campos dele são obrigatórios: `title`, `occasion`, `theme`, `lang`, `minutes`, `motion`. Um slot é um `<p>` com o nome do slot na `class=` — e, no máximo, o `step` pelado que faz dele um fragmento. O vocabulário de ênfase inline fecha em três marcações: `<strong>` e `<mark>`, sempre disponíveis, e `<br/>` (quebra forçada), disponível só nos padrões que o dizem.

`motion` é o perfil de movimento do deck, e vale um destes: `static`, `editorial`, `cinematic`. Ele decide como um slide chega e como um fragmento entra, e mais nada; numa máquina que pediu menos movimento nenhuma animação roda, seja qual for o perfil.

O cabeçalho não acaba aí: o primeiro filho do `<deck>` é um `<direction>` com a direção de arte, um `<sources>` vem depois dele com a procedência de tudo o que o deck afirma, e toda `<section>` carrega um `arc=` dizendo a sua função no arco. As três últimas seções deste documento são sobre isso.

São 18 padrões, na ordem do arco. O orçamento é do slide inteiro, mobília inclusive, e nenhum slide passa de 90 palavras seja qual for o padrão.

### `cover-headline` · até 25 palavras

A capa que abre pela manchete — o deck se apresenta pelo que afirma.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `kicker` | metadado | não | o rótulo curto que situa o deck antes do título |
| `title` | afirmação | sim | a manchete: o que este deck afirma |
| `subtitle` | corpo | não | uma frase que estende a manchete |
| `meta` | metadado | sim | a ocasião e a data, na base do palco |

### `cover-numbered` · até 25 palavras

A capa que abre por um número, com o título dizendo o que ele mede.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `number` | número | sim | o número que abre a capa, no maior corpo do palco |
| `title` | afirmação | sim | o que o número quer dizer, logo abaixo dele |
| `meta` | metadado | não | de onde veio o número, e quando foi medido |

### `pivot-question` · até 12 palavras

A pergunta que vira a apresentação, em corpo de display.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `kicker` | metadado | sim | o rótulo que avisa a plateia de que vem uma pergunta |
| `question` | afirmação | sim | a pergunta em que a apresentação vira |

### `thesis-title` · até 25 palavras

A tese no alto e uma frase só no pé, com o palco inteiro entre as duas.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `title` | afirmação | sim | a tese, com verbo ou número |
| `sentence` | corpo | sim | a única frase que sustenta a tese |

### `big-number` · até 25 palavras

Um número gigante e a legenda que diz o que ele prova.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `number` | número | sim | o número, sozinho no maior corpo do palco |
| `caption` | afirmação | sim | o que o número prova |
| `source` | metadado | sim | o id de uma fonte do bloco `<sources>` do cabeçalho — só o id, e o palco imprime «o quê · quando» a partir dele |

### `inline-metrics` · até 48 palavras

De duas a quatro métricas lado a lado, cada uma com seu número e seu rótulo.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `claim` | afirmação | sim | o que as métricas, juntas, provam |
| `source` | metadado | sim | o id de uma fonte do bloco `<sources>` do cabeçalho — só o id, e o palco imprime «o quê · quando» a partir dele |

De 2 a 4 `<li>` dentro de um `<ul>`, sem `class=` em nenhum dos dois — cada `<li>` é uma métrica, com seu `value` e seu `label`.

| campo | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `value` | número | sim | o número da métrica |
| `label` | metadado | sim | o que esse número mede |

### `timeline` · até 60 palavras

De três a seis marcos em sequência, um deles podendo ser o momento presente.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `claim` | afirmação | sim | o que a linha do tempo prova |

De 3 a 6 `<li>` dentro de um `<ol>`, sem `class=` em nenhum dos dois — cada `<li>` é um marco, com seu `label` e sua `date`. `<li now>` marca o momento presente, em no máximo um `<li>`.

| campo | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `label` | nome | sim | o nome do marco |
| `date` | metadado | sim | quando o marco aconteceu |

### `table` · até 90 palavras

Uma tabela com cabeçalho obrigatório e até seis linhas ao todo, cabeçalho incluído.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `claim` | afirmação | sim | o que a tabela prova |
| `source` | metadado | sim | o id de uma fonte do bloco `<sources>` do cabeçalho — só o id, e o palco imprime «o quê · quando» a partir dele |

Um `<table>` sem `class=`, com um `<thead>` de um `<tr>` de `<th>` (o cabeçalho, obrigatório) e um `<tbody>` de um a 5 `<tr>` de `<td>` — 6 linhas ao todo, cabeçalho incluído, e toda linha do corpo com o mesmo número de células que o cabeçalho.

### `chart` · até 60 palavras

Um gráfico desenhado a partir dos dados escritos no próprio slide, com título-tese e fonte datada.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `title` | afirmação | sim | a tese que o gráfico prova — com verbo ou número |
| `unit` | metadado | sim | em que unidade os valores estão, ou o que os cem por cento somam |
| `source` | metadado | sim | o id de uma fonte do bloco `<sources>` do cabeçalho — só o id, e o palco imprime «o quê · quando» a partir dele |

De 2 a 12 `<li>` dentro de um `<ul>`, sem `class=` em nenhum dos dois — cada `<li>` é um ponto da série, com seu `label` e seu `value`. `<li mark>` marca o ponto que o slide é sobre, na cor de acento, em no máximo um `<li>`.

| campo | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `label` | nome | sim | o nome do ponto |
| `value` | número | sim | o número do ponto — dígitos, com vírgula decimal e sem unidade |

A série não é impressa, é desenhada: a `<section>` carrega um `type=` a mais, que diz em que forma. São 6 formas, e cada uma tem a sua faixa de pontos — fora dela a construção recusa.

| `type=` | pontos | o que desenha |
| --- | --- | --- |
| `bars-h` | 2 a 6 | barras horizontais — cada rótulo tem uma coluna só dele, e é a forma que aceita rótulo longo |
| `bars-v` | 2 a 8 | barras verticais — o rótulo fica sob a coluna, e por isso precisa ser curto |
| `line` | 3 a 8 | uma linha sobre uma grade com eixo, para a evolução de uma medida no tempo |
| `area` | 3 a 8 | a mesma linha com a área preenchida até o zero, para volume em vez de posição |
| `sparkline` | 4 a 12 | a linha sem eixo nem grade, com o último valor em destaque — a tendência, e um número |
| `share` | 2 a 3 | uma barra empilhada de fatias que somam cem, uma por cor que o tema empresta |

Todo valor é um número — dígitos, com vírgula decimal e nada mais: a unidade mora no slot `unit`, e o número é desenhado do jeito que foi escrito. Negativo recusa. Numa forma de proporção (`share`) os valores têm de somar exatamente 100.

### `figure-caption` · até 48 palavras

Uma figura desenhada sob medida, ou uma imagem embutida por caminho, com a legenda embaixo.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `title` | afirmação | não | a tese que a figura prova — sem ela, a figura fica com o palco inteiro |
| `caption` | metadado | sim | o que a figura mostra, e de onde ela veio — é também o texto alternativo |

A figura não é um slot de texto, e não leva `class=`: ou é um `<svg>` que você desenha, ou é um `<img>` apontando para um arquivo — a tag já diz qual dos dois.

Um `<svg>` precisa do `viewBox` e é montado só com estes elementos — `<g>`, `<path>`, `<rect>`, `<circle>`, `<ellipse>`, `<line>`, `<polyline>`, `<polygon>`, `<text>`, `<tspan>` — que só aceitam estes atributos: `viewBox`, `d`, `points`, `x`, `y`, `width`, `height`, `rx`, `ry`, `cx`, `cy`, `r`, `x1`, `y1`, `x2`, `y2`, `dx`, `dy`, `transform`, `fill`, `stroke`, `stroke-width`, `stroke-linecap`, `stroke-linejoin`, `stroke-dasharray`, `opacity`, `fill-opacity`, `stroke-opacity`, `font-size`, `text-anchor`, `dominant-baseline`. Qualquer outra tag ou atributo recusa, `<script>`, `<use>`, `href=` e `style=` inclusive.

Toda cor vem do tema: `fill` e `stroke` só aceitam `none` ou `var(--token)`, e os tokens são `--surface`, `--ink`, `--ink-muted`, `--accent`, `--content-1`, `--content-2`, `--hairline-faint`, `--hairline`, `--hairline-strong`. Um hexadecimal, um `rgb()`, um nome de cor ou um `url()` recusam — é o que faz a mesma figura trocar de identidade junto com o deck.

Um `<img>` carrega só `src=`, um caminho de arquivo — relativo à fonte do deck, ou absoluto — e nunca uma URL. O compilador embute o arquivo em base64: `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, até 2,0 MB cada. Caminho que não existe, arquivo acima do teto e bytes que não são do formato que a extensão promete recusam a construção — um retrato vazio nunca chega ao palco.

### `full-bleed-statement` · até 12 palavras

Uma frase em corpo de display, segurando o palco sozinha.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `statement` | afirmação | sim | a frase que o slide inteiro sustenta |

### `two-columns` · até 60 palavras

A tese no alto, sustentada por dois argumentos lado a lado — admite `<br/>` na prosa.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `title` | afirmação | sim | a tese que as duas colunas sustentam |
| `column-a` | corpo | sim | o primeiro argumento |
| `column-b` | corpo | sim | o segundo argumento |

### `three-columns` · até 75 palavras

A tese no alto, sustentada por três argumentos lado a lado — admite `<br/>` na prosa.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `title` | afirmação | sim | a tese que as três colunas sustentam |
| `column-a` | corpo | sim | o primeiro argumento |
| `column-b` | corpo | sim | o segundo argumento |
| `column-c` | corpo | sim | o terceiro argumento |

### `comparison` · até 75 palavras

Dois lados nomeados e postos lado a lado, com uma hairline entre eles — admite `<br/>` na prosa.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `title` | afirmação | sim | a tese que a comparação decide |
| `label-a` | metadado | sim | o nome do primeiro lado |
| `label-b` | metadado | sim | o nome do segundo lado |
| `body-a` | corpo | sim | o que se diz do primeiro lado |
| `body-b` | corpo | sim | o que se diz do segundo lado |

### `icon-list` · até 60 palavras

Até cinco itens, cada um com seu ícone — nunca um marcador solto.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `title` | afirmação | sim | a tese que a lista sustenta |
| `item-1-icon` | ícone | sim | o ícone do primeiro item |
| `item-1-text` | corpo | sim | o primeiro item |
| `item-2-icon` | ícone | não | o ícone do segundo item |
| `item-2-text` | corpo | não | o segundo item |
| `item-3-icon` | ícone | não | o ícone do terceiro item |
| `item-3-text` | corpo | não | o terceiro item |
| `item-4-icon` | ícone | não | o ícone do quarto item |
| `item-4-text` | corpo | não | o quarto item |
| `item-5-icon` | ícone | não | o ícone do quinto item |
| `item-5-text` | corpo | não | o quinto item |

### `pull-quote` · até 30 palavras

Uma citação segurando o palco, com a atribuição na base.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `quote` | afirmação | sim | a frase citada, na voz de quem a disse — literal, e o corte se marca com `[…]` |
| `attribution` | metadado | sim | quem disse, e em que papel |
| `source` | metadado | sim | o id de uma fonte do bloco `<sources>` do cabeçalho — só o id, e o palco imprime «o quê · quando» a partir dele |

### `section-divider` · até 8 palavras

O respiro entre duas seções — um número no alto, o nome embaixo.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `index` | número | sim | o número da seção que começa, no alto do palco |
| `title` | nome | sim | o nome da seção, no pé do palco |

### `closing-call` · até 30 palavras

O fecho que volta à tese e pede alguma coisa.

| slot | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `thesis` | corpo | sim | a tese, relembrada em uma linha |
| `call` | afirmação | sim | o que você pede à plateia |
| `meta` | metadado | não | onde a conversa continua depois do deck |

### Títulos que reprovam

Um slot de papel **afirmação** que diga só uma destas reprova a construção — a categoria nomeia a pasta, não o ponto:

«visão geral», «agenda», «introdução», «conclusão», «próximos passos», «contexto», «resumo», «obrigado».

### Quebra forçada

`<br/>` só é aceito, vazio e sem atributo, dentro da prosa destes padrões — nos demais a construção recusa: `two-columns`, `three-columns`, `comparison`.

### Notas do apresentador

Um slide carrega no máximo um `<notes>`, sem `class=` e sem atributo — a tag já diz o que é. O que vai nele é prosa, com as mesmas marcações de ênfase e com `<br/>` sempre disponível, e **não conta no orçamento de palavras**: a nota é lida por uma pessoa num painel, não pela sala num telão. Nada dela chega ao palco. Um `<notes>` vazio reprova — ou escreva a nota, ou tire a tag.

### Fragmentos

Um slot marcado com o `step` pelado (`<p class="sentence" step>`) só aparece depois que o apresentador avança. A ordem é a ordem em que o padrão lê os slots, nunca um número escrito no atributo — `step="2"` reprova. Dois slots que o registro emparelha (o ícone e o texto de um item) entram no mesmo passo, e marcar um sem marcar o outro reprova. Um item de grupo não é fragmento: uma série é uma prova só, e meia linha do tempo é uma linha do tempo mentindo sobre o próprio eixo.

**O passo zero não pode ser vazio.** Marcar todos os slots deixa o palco em branco até o primeiro avanço, e a sala lê isso como um slide que não carregou; o portão de render reprova, e o conserto é tirar o `step` de um deles.

### A direção de arte

O primeiro filho do `<deck>` é um `<direction>`, e é ali que a direção de arte deste deck fica gravada. Cada escolha é um `<p>` com o nome dela na `class=`, do mesmo jeito que um slot de slide. **Uma linha só chega ao palco: a `signature`** — o compilador pinta o motivo que ela nomeia em todo slide. O resto alimenta o storyboard, onde a história ainda é barata de corrigir, e as réguas que cobram do deck aquilo que ela prometeu.

| escolha | obrigatória | o que vai nela |
| --- | --- | --- |
| `cover` | sim | o padrão de capa em que este deck abre — um dos padrões de capa do catálogo |
| `signature` | sim | o motivo geométrico com que este deck assina todo slide — um dos cinco do catálogo, e o palco o pinta |
| `signature-why` | sim | por que esta assinatura e não outra: a frase que o motivo não diz sozinho, e que era a assinatura inteira antes de ela ter nome |
| `register` | sim | o registro do texto — em que pessoa, em que tom e com que vocabulário os slides falam |
| `moments` | sim | a escala de momentos que este deck se dá, e é contra ela que a contagem é cobrada |
| `difference` | sim | em que este deck difere do exemplo canônico da skill, na capa e na assinatura |
| `content-1` | não | o que a primeira cor de conteúdo significa neste deck, do primeiro slide ao último — sem esta linha, nada pode pintar com ela |
| `content-2` | não | o mesmo para a segunda cor de conteúdo — o tema empresta duas, e o deck declara as que gasta |
| `renounced-1` | sim | o primeiro padrão do catálogo de que este deck abre mão — usá-lo reprova a construção |
| `renounced-2` | sim | o segundo padrão do catálogo de que este deck abre mão — usá-lo reprova a construção |
| `renounced-3` | sim | o terceiro padrão do catálogo de que este deck abre mão — usá-lo reprova a construção |

**A assinatura é um nome, e o palco a pinta.** `signature` vale um destes 5 motivos, e o compilador emite o motivo em **todo slide** como um elemento de verdade — nunca um pseudo-elemento, que os padrões já gastam — carregando o capítulo (o nome do último divisor antes do slide), a ocasião do deck e o índice do slide. O porquê da escolha vai em `signature-why`, em prosa.

| assinatura | nas capas | o que o palco pinta |
| --- | --- | --- |
| `running-head` | não | o capítulo à esquerda e a ocasião à direita, sob uma hairline no alto do palco — troca de capítulo a cada divisor, e não aparece nas capas |
| `chapter-numeral` | sim | o numeral do capítulo, recuado na tinta fraca, no canto inferior direito, mais a hairline na base do palco |
| `crop-marks` | sim | marcas de corte nos quatro cantos do palco, e o índice do slide em mono no canto superior direito |
| `accent-edge` | sim | uma barra de acento na borda esquerda do palco, e a ocasião no pé |
| `rule-base` | sim | a hairline deitada na base do palco, sob a última linha — a assinatura do exemplo canônico, e a que menos pede |

**A capa e a assinatura têm de diferir das do exemplo canônico**, e é por nome que a régua `difference` compara: um deck que abre na mesma capa e assina com o mesmo motivo não fez uma escolha, copiou uma. A linha `difference` continua em prosa, e diz em que mais o deck difere.

A capa sai destes padrões: `cover-headline`, `cover-numbered`.

**Momento é um slide que segura o palco sozinho** — uma figura desenhada à mão, um gráfico, uma afirmação de tela cheia, ou um slide que declara um `tone=` e repinta o palco inteiro. Estes são os padrões que contam sozinhos: `chart`, `figure-caption`, `full-bleed-statement` — e um `figure-caption` só conta quando a figura é um `<svg>` desenhado, nunca quando é um `<img>` embutido: uma fotografia não é um desenho.

`moments` diz quantos deles este deck se dá, e a contagem é cobrada contra a escala declarada:

| `moments` | momentos | |
| --- | --- | --- |
| `sober` | 1 a 2 | um ou dois momentos — a proposta sóbria, que não pede palco |
| `standard` | 3 a 5 | de três a cinco — o ritmo padrão, com pico e respiro |
| `high` | 6 ou mais | seis ou mais, e só com `motion="cinematic"` — o palco assumido, nunca o acidente |

### O tom de um slide

Uma `<section>` pode declarar um `tone=`, e aí o palco inteiro muda de cor naquele slide. São 2 tons:

| tom | o que ele pinta |
| --- | --- |
| `accent` | a marca crua sob a tipografia — a superfície vira o acento do tema, e a tinta clareia para ficar legível sobre ela |
| `inverted` | a aparência clara: a mesma identidade lida no claro, para o slide que quer ser uma página e não um palco |

**Só os padrões que seguram o palco sozinhos admitem um tom**: `thesis-title`, `big-number`, `full-bleed-statement`, `section-divider`, `closing-call`. Um tom num padrão de evidência é uma tabela que ninguém lê mais um susto que ninguém pediu, e reprova a construção.

**Um slide de tom conta como momento**, e a escala declarada é o teto de quantos deles o deck se dá:

| `moments` | slides de tom |
| --- | --- |
| `sober` | 1 |
| `standard` | 2 |
| `high` | livre |

O número de página e a barra de progresso seguem o tom do slide corrente — a mobília do deck pertence ao palco em que está, não ao que o deck usa no resto do tempo. E o contraste é medido no portão de render, em cima do que pintou: 4,5 para 1 no corpo, 3 para 1 no display e no título.

As duas cores de conteúdo são as únicas que o tema empresta além do acento, e a direção diz o que cada uma significa neste deck. Um slide que gaste uma cor que a direção não declarou reprova a construção — uma figura pintada com ela, e também um gráfico, que o palco desenha nas duas sem ninguém escrever cor nenhuma. É assim que a mesma cor marca a mesma coisa do primeiro slide ao último.

### A procedência

Depois da direção de arte, e ainda antes do primeiro slide, vem um `<sources>`: **todo número que chega ao palco diz de onde veio e de quando é**, e é aqui que ele diz. Um `<li>` por fonte, **pelo menos um e sem teto**, cada um com um `id=` que é o nome pelo qual os slides o citam — cada `<li>` é uma fonte, com um `id=` no item e um `<p>` por campo.

| campo | papel | obrigatório | o que vai nele |
| --- | --- | --- | --- |
| `what` | metadado | sim | o que esta fonte é, em uma linha — é a metade que o palco imprime |
| `where` | metadado | sim | onde ela está: o caminho, a URL, o repositório e o commit, ou a máquina em que foi medida |
| `when` | metadado | sim | de quando ela é — uma data com mês e ano, no mínimo |
| `excerpt` | corpo | não | o trecho literal, quando alguma citação do deck sai desta fonte |

**Quem cita, cita por id.** Estes padrões carregam um slot `source` obrigatório, e o que vai nele é o id e nada mais: `big-number`, `inline-metrics`, `table`, `chart`, `pull-quote`. O palco imprime «`what` · `when`» na linha de metadado, a partir do bloco — então a mesma fonte citada por quatro slides é escrita uma vez, e não quatro, em quatro redações diferentes.

Quatro coisas reprovam a construção, e cada uma tem o seu vermelho: um deck que cita sem ter o bloco (`sources-present`), um id que o bloco não declara (`source-known`), uma fonte cujo `when` não tem mês e ano (`source-dated`), e uma citação que não está no `excerpt` da fonte que ela cita (`quote-verbatim`). O `excerpt` é opcional em geral e **obrigatório na fonte que uma citação cita** — é ele que faz a citação conferível.

**Uma citação pode cortar, nunca emendar.** Escreva `[…]` onde você tirou palavras, e cada pedaço que sobrou tem de estar no trecho, na ordem em que está lá. Um slide orça trinta palavras e um parágrafo real gasta noventa: o corte é como uma frase literal caberia no palco.

### A função no arco

Toda `<section>` carrega um `arc=` além do `pattern=`: o padrão diz que forma o slide tem, a função diz para que ele está ali, e nenhum dos dois implica o outro. São 6 funções, na ordem do arco: `context` (contexto), `tension` (tensão), `thesis` (tese), `evidence` (provas), `plan` (plano), `call` (chamada).

**O deck termina em fecho, e o fecho pede alguma coisa.** O último slide é um `closing-call` com `arc="call"`; um deck que acaba sem pedir nada é um deck de que a sala sai sem saber o que se espera dela.

<!-- catalog:end -->
