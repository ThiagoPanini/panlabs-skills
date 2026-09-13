---
name: panlabs-presentation-builder
description: Gera uma apresentação HTML de arquivo único, offline, em slides 16:9 paginados, numa jornada de quatro turnos — o levantamento do material antes de existir uma pergunta, uma rodada de calibragem com o storyboard proposto e o esqueleto desenhado antes de existir um slide, o deck construído com a folha de contato, e o ajuste. O modelo escreve a fonte num dialeto restrito de HTML, e o compilador desenha o palco, embute o tema e recusa o que está fora do vocabulário. Use ao pedir uma apresentação, um deck ou slides; ao transformar um texto, uma proposta, uma ata ou um relatório em apresentação; ao encurtar, revisar ou corrigir uma apresentação já gerada; e ao retomar uma fonte escrita numa sessão anterior.
---

# panlabs-presentation-builder

> **O modelo escreve a FONTE. O compilador desenha o PALCO.**

A fonte de um deck é um arquivo em **HTML restrito**: um cabeçalho com os metadados e a direção de arte, uma `<section>` por slide, um padrão do catálogo e uma função no arco nomeados em cada seção, e um slot de texto por conteúdo. Não existe nela onde escrever uma medida, uma cor, uma classe inventada ou um `style=` — o compilador recusa, e a recusa nomeia o próprio conserto.

O que sai é **um `.html` de arquivo único que abre offline**: o tema viaja inline, o script viaja inline, e não há uma única referência externa na página. Ele **pagina**: um slide por vez num palco 16:9 centrado na janela, setas para avançar e voltar, número de página fixo no mesmo canto, visão geral em grade, notas do apresentador e a lista de atalhos — tudo por tecla, e **nenhum botão sobre o slide**.

Python 3 da casa e nada além dele: sem `pip install`, sem rede, sem CDN. Os comandos abaixo rodam a partir da **raiz da skill — o diretório onde este próprio `SKILL.md` está**. **Nada é gravado dentro desta árvore**: a fonte e a apresentação nascem no projeto de quem chamou ou no temporário do sistema.

> ⚠️ **Esta é a v2, e a fila que a construiu fechou.** O catálogo está **completo, nos dezoito padrões** que a spec pediu — os de poucas palavras, a afirmação de tela cheia, os quatro que carregam uma série (número gigante, métricas em linha, linha do tempo e tabela), duas colunas, três colunas, comparação, lista com ícones, o gráfico com título-tese em seis formas, e a figura sob medida, que fecha a lista. O palco de apresentar também está inteiro — visão geral, notas, atalhos, progresso, fragmentos e os três perfis de movimento. Os **dois temas** existem: `base`, sem marca, e `panlabs`, com as fontes e as cores da documentação da casa. A **direção de arte** mora no cabeçalho, cada slide declara a **função dele no arco**, o **storyboard** sai ao lado do deck a cada construção, e a **jornada de quatro turnos** abaixo é o caminho inteiro — ela abre no **levantamento**, que lê o material por subagentes e o mapeia contra o arco antes de existir uma pergunta. Os **dois exemplos** existem, um por tema, e entre eles cobrem o catálogo inteiro. E o **benchmark** que a spec pediu como prova de aceite foi construído por esta skill, de ponta a ponta, e apresentado — ele mora fora desta árvore, como tudo o que serve a quem mantém e não a quem usa. O que este documento descreve é o que existe e roda; ele não promete o que ainda não.

## A jornada, em quatro turnos

**Um pedido de apresentação não vira deck na mesma mensagem.** O que sai errado num deck quase nunca é um slide — é a tese, é o público, é a duração —, e nenhum dos três é barato de consertar depois que existem vinte slides. Por isso a **calibragem vem antes de gerar**, e o que ela produz é texto: uma rodada de perguntas, uma frase de tese, um storyboard e uma direção de arte. Corrigir qualquer um deles custa uma linha; corrigir o mesmo erro no deck custa o deck. **E a rodada só pergunta bem o que o levantamento já foi procurar** — uma rodada escrita sem ler o material pergunta o que está na segunda página dele e cala sobre o que não está em lugar nenhum, e é por isso que o **turno 0 vem antes dela**: é o buraco do mapa que vira pergunta.

**A doutrina que estes quatro turnos aplicam está em [`NARRATIVE.md`](NARRATIVE.md)** — o levantamento, o arco padrão e as quatro variantes por gênero, o título-tese, o respiro, a régua de que nada se perde, e como a duração vira número de slides. Leia antes de montar o mapa do turno 0; ela é a metade da skill que nenhum comando reprova.

### Turno 0 · O levantamento

**Primeiro reconheça a entrada**, porque uma delas não é deste turno: um pedido em prosa, um texto, uma proposta, uma ata, um relatório, um link, um repositório ou um vídeo começam aqui; um **`.deck.html` de uma sessão anterior vai direto ao turno 3** — a fonte já carrega o cabeçalho, a direção de arte e o storyboard inteiros, e perguntar de novo o que está escrito nela é o pior jeito de retomar um deck.

**O material você não lê.** Para cada **classe de insumo** que chegou — arquivos, páginas na web, repositórios, vídeo — lance **um subagente**, todos na mesma mensagem, e dê a cada um três tarefas: rodar o extrator sobre o que lhe coube, escrever o **fragmento do bloco de fontes** daquele material, e devolver **um resumo de até vinte linhas**. O que volta para o contexto principal são os resumos e os fragmentos; **a fonte crua nunca entra**, e essa é a regra inteira — um relatório de cem páginas lido aqui é um deck escrito com a janela cheia e o julgamento vazio.

```bash
python3 tools/extract.py <caminho/do/relatorio.pdf> --id F1 --out /tmp/f1.md
```

**O mapa de insumos.** Com os resumos na mão, monte a tabela — o único artefato do turno 0 que sempre existe. **Uma linha por função do arco**, seis, na ordem: `context`, `tension`, `thesis`, `evidence`, `plan`, `call`. E **três colunas**: o que o material já dá, **com o id da fonte que dá**; o que falta; e o que a skill faz com a falta — pesquisa, pergunta, ou nada. **Um número sem id não entra no mapa**, porque ele não vai poder entrar no deck: o `<sources>` é quem autoriza um número a subir ao palco, e um número que chega aqui sem procedência é uma falta disfarçada de material. O porquê de o mapa ser por função, e não por assunto, está em [`NARRATIVE.md`](NARRATIVE.md).

**A pesquisa vai em segundo plano, e vai agora.** Para cada falta que a pesquisa pode fechar — e só essas —, lance um agente **na mesma mensagem do primeiro bloco**, sem esperar resposta. Cada um procura **fonte primária** — o repositório, a documentação de quem fez, a medição, o registro oficial —, e traz **cada afirmação com a fonte dela e a data**, no formato que o `<sources>` vai querer. É a forma da skill de pesquisa da casa, escrita aqui como prompt próprio: não a invoque, e não presuma que ela exista nesta máquina.

**A entrevista é livre.** O que a conversa precisa descobrir é isto — a **reação** que o deck quer provocar, a **tese**, a **plateia** e o que ela já sabe, a **prova** que falta, **quem decide**, e o que **não pode entrar** —, e cada pergunta sai de um buraco do mapa ou de uma função do arco sem insumo: **não há lista a percorrer**, e **nunca se pergunta o que se descobre lendo**. Material rico fecha o mapa sem uma pergunta de fato, e aí o turno 0 é uma mensagem só, com a calibragem do turno 1 vindo junto.

**No máximo dois blocos, e nunca três.** O primeiro traz o mapa, a entrevista e o aviso do que está sendo pesquisado; o segundo só existe se a pesquisa **mudar a tese**, e uma pesquisa que só confirma o mapa entra no deck sem virar mensagem.

**«Sem rede» é do compilador e do deck, nunca da sessão.** O que não usa rede é o que roda na máquina de quem apresenta: o `build.py`, o tema, a página que sai. Este turno pesquisa, abre link e lê repositório à vontade — confundir as duas coisas é entregar um deck sem uma única prova porque a skill se proibiu de ir buscar uma.

**Fecha quando** o mapa não tem mais buraco que a pesquisa ou a entrevista consigam fechar.

### Turno 1 · A calibragem, o storyboard e a direção de arte, numa mensagem só

Com o mapa na mão, devolva **uma mensagem só**, com as cinco partes abaixo nesta ordem — e **nenhum deck**: o único arquivo que nasce neste turno é um ensaio, e ele não é entregue como apresentação.

**A rodada.** Perguntas numeradas, uma linha cada, **cada uma já com a sua recomendação**, e diga que **«vai» aceita todas de uma vez** — porque a maior parte delas não importa a quem pediu. A rodada é **adaptativa**: pergunte só o que o mapa do turno 0 não fechou, de modo que material rico produza rodada **curta**, não longa. E **um fato que você consegue descobrir lendo o que já está na sua frente nunca vira pergunta**: perguntar o que já foi dito é o jeito mais rápido de uma calibragem virar formulário.

**Uma rodada, e só uma.** O que você não perguntou agora vira uma suposição que você **declara** junto do storyboard — nunca uma segunda rodada. Duas rodadas antes do primeiro slide é exatamente a espera que faz alguém desistir da skill e abrir o PowerPoint.

O que a rodada decide é o cabeçalho inteiro de uma fonte:

| decide | a pergunta | a recomendação, se ninguém disser nada |
| --- | --- | --- |
| `title` | que decisão ou reação esta apresentação quer provocar | a tese que o material sustenta, escrita como manchete |
| `occasion` | em que ocasião isto é apresentado, e quando | o que o pedido disser, com a data de hoje |
| `minutes` | quantos minutos de fala | 10 — e a duração dimensiona o deck, um slide por minuto |
| `theme` | em que identidade | `panlabs` |
| `lang` | em que idioma | o idioma em que o pedido foi escrito |
| `motion` | quanto palco: `static`, `editorial` ou `cinematic` | `editorial` |
| `moments` | quantos picos o deck se dá | `standard` |
| `cover` | por onde o deck abre | a capa que o material sustenta: pelo número quando há um, pela manchete quando não |
| `signature` | o motivo com que o deck assina todo slide — um dos cinco do catálogo, e o palco o pinta | `running-head` quando o deck tem dois divisores ou mais, `rule-base` quando não tem |
| `signature-why` | por que este motivo e não outro | a frase que a assinatura era inteira antes de ela ter nome |
| `register` | em que pessoa, em que tom e com que vocabulário os slides falam | o registro e o tom em que o próprio pedido está escrito |
| `difference` | em que este deck difere do exemplo canônico da skill | a capa e a assinatura, por nome, não podem ser as duas do canônico — a régua cobra |
| `renounced-1` `renounced-2` `renounced-3` | de que três padrões este deck abre mão | os três que o material não sustenta |
| `content-1` `content-2` | o que cada cor de conteúdo significa neste deck, se ele gastar alguma | as duas coisas que o deck compara do começo ao fim — e nenhuma das duas, num deck que se pinta só com tinta e acento |

E mais duas perguntas que não moram no cabeçalho e mudam tudo o que vem depois dele: **quem está na sala e o que essa gente já sabe**, que é o que separa contexto de insulto; e **o que não pode faltar e o que não pode entrar**, que é a única parte da rodada cuja resposta vira um slide diretamente.

**A mensagem central.** A frase «a mensagem central é X», escrita assim, literal. É a tese do deck em uma linha e a coisa mais barata que existe nesta jornada para alguém corrigir.

**O storyboard proposto.** Uma linha por slide, na ordem: a função no arco, o padrão do catálogo e a mensagem daquele slide. É a mesma tabela que [`compiler/storyboard.py`](compiler/storyboard.py) escreverá ao lado do deck no turno seguinte — propô-la agora é o que faz o próximo pedido poder ser «o slide 4 está fazendo a tensão de novo» em vez de «encurte o slide sete».

**A direção de arte proposta.** As escolhas estéticas da tabela acima, escritas como você as gravará no `<direction>`. Um veto aqui custa uma linha; o mesmo veto depois do turno 2 custa um deck inteiro.

**O esqueleto, e a folha de contato dele.** Grave o storyboard proposto num `.storyboard.md` no temporário e pinte-o:

```bash
python3 compiler/build.py /tmp/<nome>.storyboard.md /tmp/<nome>.esqueleto.html --skeleton
```

O que sai dele está descrito em [Construir](#construir); **o que este turno entrega é a folha de contato**, não a página. Ela é o storyboard virado imagem, e é o que faz uma tabela de quinze linhas virar um julgamento de dez segundos — qual slide segura o palco sozinho, onde cai o respiro, se a coisa lê como uma história ou como uma pilha. **O esqueleto nunca é entregue como deck**: ele não tem uma frase de conteúdo, nasce no temporário e morre ali.

**Fecha quando** quem pediu responde a rodada, ou diz «vai».

### Turno 2 · A fonte, o deck, a folha de contato e o que ficou fora

Escreva a fonte no projeto de quem chamou, com o sufixo `.deck.html`, e construa dali:

```bash
python3 compiler/build.py <projeto>/<nome>.deck.html <projeto>/<nome>.html
```

**Nada é gravado dentro desta árvore** — nem a fonte, nem o deck, nem o storyboard. A skill instalada é a mesma para todas as sessões da máquina, e um comando que escrevesse nela faria o pacote crescer um arquivo por uso.

Sai o deck, sai o `<nome>.storyboard.md` ao lado dele, sai a folha de contato em PNG e saem os dois laudos. **Laudo vermelho é ida e volta de máquina**: corrija a fonte, rode de novo, e não traga isso para quem pediu — o que chega a uma pessoa é um deck que já passou.

Entregue três coisas, e as três:

- **o arquivo**, com o caminho, e a nota de que ele abre offline em qualquer navegador;
- **a folha de contato**, que é o deck inteiro numa imagem — é o que se olha antes de entregar, e é exatamente o que a máquina não sabe julgar;
- **a lista do que ficou fora do deck**. O que não coube num slide foi para as `<notes>` daquele slide; o que não coube no deck vai nesta lista, para quem pediu decidir se volta.

**Sem Chromium na máquina não há folha de contato**, e o portão de render diz isso por um `SKIP` nomeado. Entregue as outras duas e **avise que ninguém olhou o deck** — a folha existe porque laudo verde não é a mesma coisa que página certa, e entregar sem ela em silêncio é entregar dizendo que alguém conferiu.

**Antes de entregar, olhe a folha e responda estas quatro**, por escrito, na mesma mensagem. Nenhuma delas é uma régua de máquina — são exatamente os quatro defeitos que um laudo verde deixa passar e que uma pessoa vê na folha em cinco segundos:

1. **três slides de texto seguidos sem um momento** entre eles — é onde a plateia para de acompanhar;
2. **um capítulo inteiro sem um pico** — o divisor abriu uma seção que não tem nenhum slide que segure o palco;
3. **a assinatura no motivo certo para este deck** — o palco já pinta em todo slide o motivo que a direção nomeou, então o que sobra para o olho é se foi o motivo certo: um `running-head` num deck sem capítulo carrega meia linha vazia, um `crop-marks` num deck de números disputa o canto com a evidência, e um `accent-edge` num deck que já gasta o acento em outra coisa soma uma marca a mais;
4. **algum slide que lê como pilha** — muita coisa, sem hierarquia, e nenhuma delas é o ponto.

Responda as quatro dizendo **onde** e **o que fez** — ou que não achou nenhum. Achar e não consertar é a única resposta que não serve.

**E ofereça o artigo**, numa linha: o deck diz menos do que sabe, porque a metade que não coube está nas notas, e o turno 3 devolve essa metade como um Markdown publicável. Ofereça; não gere sem pedirem.

**Fecha quando** o laudo está verde, as quatro estão respondidas, e o que existe está na mão de quem pediu.

### Turno 3 · O ajuste

Ajuste no nível em que o pedido veio. **«O slide 7 está denso» é um ajuste de slide**: abra a fonte gravada, mexa naquela `<section>`, reconstrua. **«Falta tensão antes da tese» é um ajuste de arco**: mexa primeiro no storyboard — a ordem dos `arc=`, um slide a mais, um a menos — e só depois nos slides.

A fonte gravada é o que faz este turno existir depois que a sessão acabou: recebendo o `.deck.html`, uma sessão nova retoma o deck de onde ele parou, sem recomeçar do zero por causa de uma vírgula.

**E é aqui que sai o artigo, se pedirem:**

```bash
python3 compiler/build.py <projeto>/<nome>.deck.html <projeto>/<nome>.md --article
```

Sai a apresentação escrita como história, com os desenhos ao lado — o que exatamente entra nela está em [Construir](#construir). É a metade do deck que nunca chegou ao palco, e é o que se publica depois de apresentar sem reescrever nada. **Gere-o do deck que foi ajustado, nunca antes**: um artigo escrito do primeiro corte conta uma história que ninguém aprovou.

**Fecha quando** quem pediu para de pedir.

## O dialeto

```html
<deck title="A régua e a plateia"
      occasion="Retrospectiva de engenharia"
      theme="base"
      lang="pt-BR"
      minutes="2"
      motion="static">

  <direction>
    <p class="cover">cover-headline</p>
    <p class="signature">rule-base</p>
    <p class="signature-why">este deck é curto demais para um motivo que peça uma borda inteira</p>
    <p class="register">primeira pessoa do plural, frase curta, sem jargão de ferramenta</p>
    <p class="moments">sober</p>
    <p class="difference">o exemplo canônico abre em cover-numbered; este abre em cover-headline</p>
    <p class="renounced-1">chart</p>
    <p class="renounced-2">table</p>
    <p class="renounced-3">timeline</p>
  </direction>

  <section pattern="full-bleed-statement" arc="tension">
    <p class="statement">Nenhuma suíte verde substitui a <strong>primeira fileira</strong> lendo o slide projetado.</p>
    <notes>Diga que a suíte da v1 estava verde na véspera da apresentação que não funcionou.</notes>
  </section>

  <section pattern="closing-call" arc="call">
    <p class="thesis">A máquina mede o defeito que o olho não vê; o olho mede o resto.</p>
    <p class="call">Abra o próximo deck no projetor antes de mandá-lo.</p>
  </section>

</deck>
```

**O cabeçalho é o `<deck>` mais o `<direction>` logo abaixo dele.** No `<deck>`, todos os campos são obrigatórios: `title`, `occasion`, `theme`, `lang`, `minutes`, `motion`. Faltou um, o compilador recusa dizendo qual. `motion` é o perfil de movimento — `static`, `editorial` ou `cinematic`.

**O `<direction>` é a direção de arte deste deck, e é o primeiro filho do `<deck>`.** Cada escolha é um `<p>` com o nome dela na `class=`, como um slot de slide: a `cover` em que o deck abre, a `signature` que se repete, o `register` do texto, a escala de `moments`, a `difference` em relação ao exemplo canônico, e três `renounced-N` — padrões de que este deck abre mão. `content-1` e `content-2` são opcionais e dizem o que cada cor emprestada significa aqui; **um slide que gaste uma cor que a direção não declarou reprova** — uma figura pintada com ela, e também um gráfico, que o palco desenha nas duas. **Uma linha só chega ao palco: a `signature`** — o compilador pinta o motivo nomeado em todo slide, como um elemento de verdade, carregando o capítulo, a ocasião e o índice, e o `running-head` fica de fora das capas. O resto alimenta o storyboard e as réguas.

**Uma `<section>` é um slide**, e ela carrega dois nomes: o `pattern=` é a forma que ela toma no catálogo, e o `arc=` é a função dela no arco — `context`, `tension`, `thesis`, `evidence`, `plan` ou `call`. Um terceiro é opcional: **`tone="accent"` ou `tone="inverted"` repinta o palco inteiro naquele slide** — a marca crua sob a tipografia, ou a aparência clara —, e só nos cinco padrões que seguram o palco sozinhos, que o [`CATALOG.md`](CATALOG.md) nomeia. Um slide de tom **conta como momento**, e a escala declarada é o teto de quantos deles o deck se dá: um em `sober`, dois em `standard`, livre em `high`. Um não implica o outro: um gráfico pode ser a tensão ou a prova. **O último slide é um `closing-call` com `arc="call"`** — o fecho é obrigatório, e um deck que para em vez de fechar reprova. **Um slot é um `<p>` com o nome do slot na `class=`** — e nada mais: um segundo atributo é geometria vestida de prosa, e geometria não atravessa esta costura.

**O vocabulário de ênfase inline fecha em três marcações.** `<strong>` (negrito) e `<mark>` (destaque com uma régua na cor de acento) valem em qualquer slot; `<br/>`, vazio e sem atributo, força uma quebra de linha só nos padrões que o dizem — o [`CATALOG.md`](CATALOG.md) lista quais. Qualquer outra tag é recusada, `<em>` inclusive: o vocabulário fechou nestas três de propósito.

**Um padrão pode carregar um grupo**, que é uma série ao invés de um fato só — a métrica que se repete, o marco da linha do tempo, a linha da tabela. Um grupo é um `<ul>`, um `<ol>` ou um `<table>` — sem `class=`, porque a própria tag já diz o que é —, e cada item dentro dele (um `<li>`, ou uma `<tr>` de tabela) carrega seus próprios campos do mesmo jeito que um slide carrega slots: um `<p>` por campo, o nome do campo na `class=`. Um marco da linha do tempo aceita ainda `<li now>`, para marcar o momento presente.

**O gráfico é o grupo que o compilador desenha em vez de imprimir.** A `<section pattern="chart">` carrega um `type=` a mais — `bars-h`, `bars-v`, `line`, `area`, `sparkline` ou `share` —, a tese no `title`, a unidade no `unit`, a fonte com data no `source`, e a série num `<ul>` de `<li>` com `label` e `value`; `<li mark>` põe a cor de acento no ponto que o slide é sobre. O que sai é SVG gerado por [`compiler/charts.py`](compiler/charts.py), sem `<canvas>` e sem biblioteca, com **nenhuma cor escrita dentro dele** — a marca leva uma classe, o tema pinta. O valor é um número puro, dígitos com vírgula decimal, desenhado exatamente como foi escrito: a unidade mora no `unit`, negativo reprova, e numa proporção os valores têm de somar cem.

**A figura é o único slot que o catálogo não limita.** A `<section pattern="figure-caption">` leva a legenda no `caption`, o título-tese opcional no `title`, e a figura numa tag só dela: um `<svg>` que o próprio modelo desenha, ou um `<img src="…"/>` apontando para um arquivo que o compilador embute em base64. Sem título, a figura fica com o palco inteiro; com ele, divide. **Nenhuma cor é escrita no desenho** — `fill` e `stroke` só aceitam `none` ou um `var(--token)` do tema, e um hexadecimal reprova; o vocabulário de elementos e atributos é fechado, e é ele que recusa `<script>`, `<use>`, `href=` e `style=` sem precisar de uma regra por ameaça. Uma imagem que não existe, que passa do teto de dois megabytes ou cujos bytes não são do formato que a extensão promete reprova a construção — é assim que «retrato vazio proibido» vira régua de máquina.

**As notas do apresentador são um `<notes>` dentro do slide**, no máximo um por seção, sem `class=` e sem atributo nenhum. O que vai nele é prosa com as mesmas marcações de ênfase, mais `<br/>` sempre disponível, e **não conta no orçamento de palavras**: é exatamente onde mora o que não coube no slide, e nada dele chega ao palco — a nota viaja para um painel que só quem apresenta abre. Um `<notes>` vazio reprova: ou escreva a nota, ou tire a tag.

**Um slot marcado com o `step` pelado vira um fragmento** — `<p class="sentence" step>` — e só aparece depois que quem apresenta avança. A ordem é a ordem em que o padrão lê os slots, nunca um número escrito no atributo; `step="2"` reprova. Um par que o registro emparelha, o ícone e o texto de um item, entra na mesma batida, e marcar um sem o outro reprova. Item de grupo não é fragmento: uma série é uma prova só, e meia linha do tempo mente sobre o próprio eixo. **Marcar todos os slots reprova no portão de render**, porque o palco fica em branco até o primeiro avanço e a sala lê isso como um slide que não carregou.

**O catálogo está em [`CATALOG.md`](CATALOG.md)**, e é lá que se escolhe um padrão: cada um traz os slots que aceita, quais deles são obrigatórios, o papel de cada slot, quantas palavras o slide inteiro pode gastar e, quando houver, o grupo que carrega. Aquele documento é **gerado** de [`compiler/catalog.py`](compiler/catalog.py), que é o registro que o compilador de fato consulta — `python3 compiler/catalog.py --check` reprova quando os dois discordam, e `--write` põe o registro de volta lá.

**A árvore carrega dois exemplos, e entre os dois todo padrão do catálogo aparece pelo menos uma vez.** [`examples/canonical.deck.html`](examples/canonical.deck.html) é o **exemplo canônico**: um resultado com dados no tema `panlabs`, com as seis formas de gráfico, as duas metades da figura, a tabela, a linha do tempo e as métricas — e é contra a capa e a assinatura **dele** que a `difference` de todo outro deck é escrita — a régua reprova o deck que abre na mesma capa **e** assina com o mesmo motivo, e só o próprio canônico é isento. [`examples/proposal.deck.html`](examples/proposal.deck.html) é a contraparte sem marca: uma proposta no tema `base`, com os padrões feitos de palavra — colunas, comparação, citação, pergunta-pivô, lista com ícones —, mais as notas do apresentador, os fragmentos e uma figura desenhada. É nele que a **cor de conteúdo significa o que o cabeçalho diz**: um gráfico gasta as duas cores emprestadas sem ninguém digitar nenhuma, então um deck de gráficos só pode declarar o que o palco faz com elas; este renuncia ao gráfico e gasta as duas à mão, uma vez cada, nas duas coisas de que a proposta inteira trata. Os dois são sintéticos: não existe o Estaleiro, não existe a oficina, e nenhum número deles foi medido em lugar nenhum.

**Todo número que chega ao palco diz de onde veio, e quem diz é o cabeçalho.** Depois do `<direction>`, e ainda antes do primeiro slide, vem um `<sources>` com as fontes do deck — uma por `<li>`, com um `id=` no item e um `<p>` por campo:

```html
<sources>
  <li id="F1"><p class="what">As skills instaladas nesta máquina</p><p class="where">a máquina do dono, ~/.claude/skills/</p><p class="when">09/set/2026</p></li>
  <li id="F2"><p class="what">Retrospectiva de março, ata</p><p class="where">docs/retros/2026-03.md</p><p class="when">2026-03-12</p><p class="excerpt">A gente sabe o que está gasto. A gente nunca tem a terça de manhã.</p></li>
</sources>
```

`what`, `where` e `when` são obrigatórios, e `when` é uma data com **mês e ano** no mínimo. Os cinco padrões que põem número ou citação no palco — `big-number`, `inline-metrics`, `table`, `chart` e `pull-quote` — carregam um slot `source` obrigatório, e o que vai nele é **só o id**, do mesmo jeito que um slot de ícone carrega só o nome Lucide: o palco imprime «o quê · quando» a partir do bloco, então a mesma fonte citada por quatro slides é escrita uma vez e corrigida em um lugar. O `excerpt` é opcional, e **obrigatório na fonte que uma citação cita** — é contra ele que a frase do `pull-quote` é conferida, palavra por palavra e na ordem, com `[…]` marcando o que você cortou. Um deck que não põe número nenhum no palco não precisa do bloco.

**E o texto de uma fonte você não precisa copiar à mão.** `python3 tools/extract.py` recebe um arquivo ou uma URL e devolve o fragmento do bloco já preenchido, com o texto do documento embaixo:

```bash
python3 tools/extract.py <caminho/da/ata.docx> --id F2 --out /tmp/f2.md
python3 tools/extract.py <https://exemplo.org/relatorio.html> --id F3
```

Ele lê `.docx`, `.xlsx`, `.csv`, `.md`, `.txt` e `.html` só com o Python da casa; `.pdf` precisa do `pypdf` e as legendas de um vídeo do YouTube precisam do `yt-dlp`, e sem eles a saída é um **SKIP nomeado** dizendo o que falta na máquina — nunca um texto inventado. Nada é gravado dentro desta árvore: sem `--out` o fragmento sai na saída padrão.

## Construir

```bash
python3 compiler/build.py examples/proposal.deck.html /tmp/exemplo.html
python3 compiler/build.py /tmp/proposta.deck.html /tmp/proposta.html --theme base
```

`--theme` sobrescreve o tema que o cabeçalho declara — é o que permite reconstruir o mesmo deck em `base` para provar que o padrão se sustenta sem marca nenhuma atrás dele, ou em `panlabs` para vê-lo com a identidade da casa. Os dois temas são estes; um nome que não seja um deles é recusado com a lista do que existe.

**Tudo o que o comando tem a dizer sai na saída padrão**, e o código de saída é o veredito: `0` o arquivo foi escrito, `1` não foi. A saída é determinística — não há relógio dentro dela, então duas construções da mesma fonte não diferem em um byte.

**O mesmo comando faz outras duas coisas, com a mesma forma: entrada, saída, laudo.** Não são comandos novos, e não é uma escolha de estilo — o esqueleto e o artigo passam pelo mesmo leitor, pelo mesmo cabeçalho, pelo mesmo tema e pelo mesmo laudo que o deck.

```bash
python3 compiler/build.py /tmp/proposta.storyboard.md /tmp/esqueleto.html --skeleton
python3 compiler/build.py /tmp/proposta.deck.html /tmp/proposta.md --article
```

**`--skeleton` lê um storyboard e pinta o deck que ele planeja.** A entrada é a tabela — a direção de arte e uma linha por slide —, e o que sai é uma página em que **a mensagem de cada linha ocupa o slot em que aquele padrão faz a sua afirmação** e todo o resto é marcador. Ele pinta **todo slot que o padrão declara**, e não só os obrigatórios, porque o que se julga é a composição: uma lista de um item lê como erro, e uma capa com um buraco onde vai o rótulo não dá para pesar. A série vem **na largura que a forma aguenta** — seis barras, três fatias, oito pontos —, e é a única parte que não diz `amostra`: o valor tem de ser um número que a forma saiba escalar, e o rótulo tem de ser curto, porque ele é desenhado dentro de um gráfico cujo espaço por rótulo é medido. Todo o resto entra dizendo `amostra` e nomeando o slot em que está. É para julgar **forma e ritmo antes de existir conteúdo** — qual slide segura o palco sozinho, onde cai o respiro, se nove slides em vinte minutos leem como uma história ou como uma pilha. Ele nasce no temporário, com a folha de contato ao lado, e **nunca é entregue**: não é um deck, é um ensaio. Só a régua do dialeto é cobrada nele, porque um marcador é obrigado a estourar orçamento, a nomear pasta onde vai afirmação e a repetir forma — toda régua de doutrina mede conteúdo, e é justamente antes de existir conteúdo que um esqueleto serve. A coluna de tom é transcrita: um plano que pediu um slide de tom vira um ensaio que tem esse slide de tom, porque o ensaio e o deck têm de ser a mesma forma. Um storyboard com um padrão que o catálogo não conhece, ou sem uma das colunas, é recusado nomeando o conserto — e o conserto é na tabela, não no deck.

**`--article` lê a fonte de um deck e escreve a história dele em Markdown.** O título e a ocasião abrem; os divisores viram capítulos; cada slide vira um trecho, com a mensagem no título e **as notas do apresentador como a prosa** — que é a metade do deck que nunca chegou ao palco. A tabela sai como tabela, a lista com ícones como lista, e **cada gráfico e cada figura viajam ao lado como um `.svg` próprio**, com as cores do tema resolvidas em literais e o fundo dentro do arquivo, porque Markdown não carrega folha de estilo. As fontes fecham o documento como referências, e a citação no corpo é o id. **O gerador nunca escreve uma frase que não esteja nas notas ou nos slots** — ele decide ordem e mobília, nunca palavra; retocar a prosa depois é edição de gente. Os slots de um slide chegam ao artigo **na ordem em que foram escritos na fonte**, então reordená-los ali reordena o artigo e não muda o deck em nada.

**Os dois são determinísticos byte a byte**, como o deck e o storyboard.

## O storyboard

Toda construção bem-sucedida escreve **um segundo arquivo ao lado do deck**, com o mesmo nome e o sufixo `.storyboard.md`: `/tmp/exemplo.html` traz `/tmp/exemplo.storyboard.md` junto. Ele é a história do deck em uma página — a direção de arte inteira numa tabela, e depois **uma linha por slide, com a função no arco, o padrão, o tom, a forma do gráfico e a mensagem**, com os momentos marcados.

Ele existe porque **estrutura é mais barata de corrigir em texto do que em slide**. Com o storyboard ao lado, o próximo pedido pode ser «o slide 4 está fazendo a tensão de novo» em vez de «encurte o slide sete» — e ele é gerado da fonte, nunca escrito à mão, então não há uma segunda cópia da história para divergir da primeira. Como o deck, é reproduzível byte a byte.

```markdown
## Storyboard

| # | função | padrão | tom | forma | mensagem |
| --- | --- | --- | --- | --- | --- |
| 1 | tensão | `full-bleed-statement` · momento | — | — | Nenhuma suíte verde substitui a primeira fileira lendo o slide projetado. |
| 2 | provas | `chart` · momento | — | `chart.bars-h` | O portão pegou onze defeitos que a revisão humana passou. |
| 3 | chamada | `closing-call` | — | — | Abra o próximo deck no projetor antes de mandá-lo. |
```

**E ele é entrada também**: é essa tabela que `--skeleton` lê para pintar o deck que ela planeja. Por isso as colunas são seis e não quatro — o tom de cada slide e a forma do gráfico ficam escritos onde a história fica, e um esqueleto reconstrói o deck inteiro a partir dela. A coluna `forma` traz o padrão e a forma juntos (`chart.bars-h`) para dizer de que vocabulário aquela forma saiu; um em-dash é «nada aqui». **O tom é pintado**: a coluna diz qual slide muda de cor, e tanto o deck quanto o esqueleto a obedecem.

## Apresentar

O arquivo construído se apresenta sozinho, **por teclado e só por teclado**: não existe barra de botões, e o que a plateia vê no telão é o deck e mais nada.

**A lista completa de atalhos mora dentro do próprio arquivo, sob a tecla `?`**, e é gerada do mesmo mapa de teclas que o deck de fato obedece — nenhuma tecla que funciona fica de fora dela. O que precisa ser dito aqui é só o que quem apresenta não tem como descobrir sozinho antes de abrir aquele painel:

| tecla | |
|---|---|
| `→` `espaço` | avança — e um clicker comum manda exatamente isto, ou `PageDown` |
| `←` | volta; um slide para trás volta revelado |
| `o` | a visão geral em grade; as setas escolhem, `enter` salta |
| `n` | as notas do apresentador |
| `?` | **todo o resto** |

Uma barra de progresso fica na borda de baixo do palco, na tinta secundária e nunca no acento: quão longe o deck está não é o que ele significa.

**A interface do palco é escrita em português, e não acompanha o `lang=` do deck.** Um deck em inglês sai com o painel de ajuda em português; #207 põe a internacionalização «além do idioma do deck» fora de escopo, e traduzir esse punhado de rótulos é dívida conhecida, não descuido.

**O perfil de movimento decide duas coisas e mais nada**: como um slide chega e como um fragmento entra. `static` não anima nem uma nem outra — é o perfil de uma proposta sóbria, que não deveria precisar pedir para não ter efeito de palco. `editorial` faz o slide subir um fio e aparecer em 280 ms; `cinematic` gasta 620 ms, com uma escala mínima junto. **Numa máquina que declarou preferir menos movimento, nenhuma animação roda, seja qual for o perfil** — a preferência do sistema vence os três.

## O laudo

Toda construção imprime o laudo, verde ou vermelho, para «o que está errado neste deck» ser respondível sem abrir o navegador.

```
── audit · "A régua e a plateia" · theme base · 1 slide
   ✓ vocabulary · every pattern, class and tag in the source is one the catalog declares
   ✓ word-budget · no slide spends more words than its pattern budgets
   ✓ category-title · every claim on the stage makes a point, not a category
   ✓ repeated-pattern · no slide takes the same shape as the one before it
   ✓ icon-known · every icon a slide names is one the vendored Lucide set carries
   ✓ icon-paired · a slot never appears without the one it is paired with
   ✓ chart-data · every value a chart draws is a number, and a share adds up
   ✓ chart-fit · every label a chart draws fits the room its form gives it
   ✓ figure-paint · every colour a drawn figure wears is a token of the theme
   ✓ figure-asset · every image a figure points at is there, and fits under the ceiling
   ✓ theme-repertoire · every character the deck prints is one the theme's own faces carry
   ✓ moment-scale · the deck holds as many moments as the scale it declared
   ✓ colour-semantics · every content colour a slide paints with is one the direction declared
   ✓ renounced-pattern · no slide takes a shape the direction gave up
   ✓ arc-closing · the deck ends on a closing, and the closing asks for something
   ✓ sources-present · a deck that puts a number on the stage says where it read it
   ✓ source-known · every source a slide cites is one the header declares
   ✓ source-dated · every source says which month and year it is from
   ✓ quote-verbatim · every quotation is in the excerpt of the source it cites
   19 rulers, green
```

**Uma régua lê o dialeto e vinte leem a doutrina.** A primeira recusa uma fonte que o compilador não sabe construir. As outras construiriam sem reclamar e entregariam um deck que falha na sala: o slide que gasta mais palavras do que o padrão orça, o título que nomeia uma pasta em vez de dizer alguma coisa — a lista fechada de títulos-categoria está no [`CATALOG.md`](CATALOG.md) —, a mesma forma em dois slides seguidos, que a plateia lê como um slide que não avançou, um ícone que o conjunto vendorizado não conhece, um item de lista com o ícone e sem o texto ou vice-versa, um valor de gráfico que não é número ou uma proporção que não soma cem, um rótulo maior do que o espaço que a forma dá a ele, uma cor escrita dentro de uma figura em vez de um token do tema, uma imagem que não resolve, passa do teto de bytes ou não é do formato que o próprio nome promete, e um caractere que as fontes do tema não carregam.

**E seis leem a direção de arte de volta contra os slides.** Elas são as únicas aqui que medem o deck contra uma promessa que ele mesmo fez no próprio cabeçalho: quantos momentos ele teria — um momento é uma figura desenhada, um gráfico, uma afirmação de tela cheia ou um slide de tom, e a escala `high` só é emprestada ao movimento cinemático —, que cores de conteúdo significam alguma coisa nele, que padrões ele abriu mão de usar, que ele acabaria pedindo alguma coisa, que a capa e a assinatura dele não são as duas do exemplo canônico (`difference`), e que o tom está num padrão que o admite e em não mais slides do que a escala permite (`tone-ceiling`). Sem `<direction>` no cabeçalho elas ficam caladas: a régua do dialeto já nomeou a falta, e seis vermelhos sobre promessas que ninguém fez enterrariam o único conserto que produz todos eles — só o `tone-ceiling` continua falando, porque um tom num padrão que não o admite é coisa que o catálogo resolve sozinho. Todas são estáticas porque a fonte já responde por elas: contar palavras, ler um título, comparar dois `pattern=`, conferir um nome contra um registro, somar uma coluna de números e perguntar ao disco se um arquivo está lá não precisa de navegador.

**E quatro leem a procedência de volta contra os slides.** Elas são para o `<sources>` o que as quatro acima são para o `<direction>`, e o que elas medem é de outra natureza: um deck que promete `sober` e entrega seis picos é um deck cuja direção parou de descrevê-lo; um número no palco com procedência faltando, desconhecida ou sem data é um deck **afirmando o que não pode mostrar**. A primeira cobra o bloco de quem cita, a segunda que todo id citado esteja declarado, a terceira que toda fonte diga **mês e ano**, e a quarta que a citação esteja, palavra por palavra e na ordem, no trecho da fonte que ela cita — com `[…]` onde você cortou. Sem bloco, só a primeira fala: as outras três dariam um vermelho por citação sobre uma lista que ninguém escreveu.

**A forma do gráfico conta como forma.** Dois slides seguidos de `pattern="chart"` passam quando o `type=` difere — barra depois de linha não é um slide que deixou de avançar —, e reprovam quando é o mesmo.

**Laudo vermelho não escreve arquivo nenhum.** Meio deck no disco é pior do que nenhum, porque parece pronto. Cada linha vermelha nomeia o conserto no imperativo — `drop the class "highlight" — the pattern "full-bleed-statement" declares one slot: statement` —, e consertar é ida e volta de máquina: corrija a fonte e rode de novo, sem trazer isso para o humano.

**Abra o arquivo e olhe antes de entregar.** Laudo verde não quer dizer que a página está certa; ele diz que o defeito que a máquina sabe medir não está lá.

## O portão de render

Toda construção bem-sucedida também é levada a um Chromium real: o comando escreve o arquivo, imprime o laudo estático acima e, em seguida, entrega a página pronta para [`gate/render.cjs`](gate/render.cjs), que devolve uma **folha de contato em PNG** com todos os slides lado a lado e um segundo laudo, das oito réguas que só um navegador de verdade sabe responder — a fonte declarada no tema de fato pintou, ou caiu para a substituta sem avisar; o texto cabe no palco, ou vaza por cima da própria borda; o slide ocupa pelo menos 40% da altura do palco; nenhuma requisição de rede foi observada; o número de página fica no mesmo lugar do primeiro ao último slide; um slide que revela em batidas mostra alguma coisa antes da primeira delas; e todo texto tem contraste contra a superfície em que de fato pintou — 4,5 para 1 no corpo, 3 para 1 no display e no título —, que é a régua que o tom tornou obrigatória.

**Cada slide é medido duas vezes, e as duas leituras respondem perguntas diferentes.** No **passo zero**, antes de qualquer revelação, a única pergunta é se alguma coisa pintou — é o que a sala olha enquanto quem apresenta ainda está falando. **Assentado**, com todos os fragmentos no lugar, é o slide que o deck de fato entrega, e é o que as outras sete réguas leem: medir ocupação ou estouro contra um slide que ainda não chegou seria recusar a própria revelação, chamando um argumento de duas batidas de palco vazio.

```
── render · "A régua e a plateia" · 1 slide · 1600×900
   ✓ box-overflow · no leaf paints past the stage's own edges
   ✓ type-floor · no leaf paints smaller than 2.2% of the stage height
   ✓ occupancy · every slide fills at least 40% of the stage height
   ✓ network-zero · the deck makes no request the network has to answer
   ✓ platform-font · the face that painted is the one the theme declares
   ✓ page-number · the page number sits in the same place on every slide
   ✓ zero-step · a slide with fragments says something before the first advance
   contact sheet · /tmp/exemplo.contact-sheet.png
   7 rulers, green
```

**Sem Chromium na máquina, o portão degrada para um `SKIP` nomeado, e a construção não falha** — o código de saída de `build.py` fala só do laudo estático (`0` o arquivo foi escrito, `1` não foi); um defeito de render, ou a ausência de Chromium para medi-lo, nunca reabre essa promessa, porque só existe algo para renderizar depois que o arquivo já está no disco. [`gate/cdp.cjs`](gate/cdp.cjs) é a única dependência: um cliente CDP sem npm, sobre o WebSocket e o fetch que o próprio Node já tem, contra qualquer Chromium que `npx playwright install chromium` ou `npx puppeteer browsers install chrome` tenha deixado no cache da máquina.

Chamar o portão sozinho, sobre um arquivo já construído, também funciona:

```bash
node gate/render.cjs /tmp/exemplo.html --out /tmp
```

## O tema

Um tema é uma **folha de tokens**, e a lista de nomes é fechada: superfície, tinta, tinta secundária, acento, duas cores de conteúdo, três hairlines, raio, três fontes, e a escala tipográfica. [`themes/base/tokens.css`](themes/base/tokens.css) é o único lugar onde eles são declarados — **um tema que inventa um nome é recusado na construção**, porque um token que só um tema escreve é um token com que nenhum padrão pinta.

**Toda medida tipográfica é uma porcentagem da altura do palco** — display 11%, título 7%, frase de apoio 4,2%, corpo 2,8%, e um piso de 2,2% abaixo do qual nenhum texto desce. Um deck é projetado numa resolução que ninguém informa de antemão; tamanho em pixel é tamanho certo num projetor só.

`base` é duas coisas ao mesmo tempo, de propósito: é a estrutura que todo tema herda — palco, padrões, escala — e é um tema completo e sem marca. Um deck construído nele prova que o padrão se sustenta sozinho. **`base` entra debaixo de todo tema**, seja qual for o `--theme`; o outro é uma folha de sobrescritas por cima.

**[`themes/panlabs/`](themes/panlabs/) é a identidade da casa**, a mesma da documentação em `panlabs-docs`: fundo `#141414`, texto branco-frio, um acento terracota, hairlines a 7, 12 e 20% de tinta como única separação, raio 16, Inter para tudo com os alternates da docs ligados, Paper Mono para metadado, e duas cores de conteúdo emprestadas do azul e do verde da docs. Os valores ali são **literais resolvidos** de um arquivo que os escreve em `oklch(from …)`, então eles podem envelhecer sem ninguém notar; o verificador que compara os dois mora no workspace irmão e não sincroniza sozinho.

**As duas fontes viajam dentro do deck**, em subconjunto, embutidas em base64 — [`themes/panlabs/fonts/`](themes/panlabs/fonts/) tem os dois `.woff2`, a licença OFL ao lado e o manifesto que diz quais caracteres eles carregam. **É esse repertório que a régua `theme-repertoire` cobra**: uma seta que a Inter da docs não trouxe pintaria no substituto do sistema, sem aviso, e a construção reprova antes disso nomeando o caractere.

## Instalar

```bash
bash tools/install.sh
```

Expõe a skill nos dois caminhos que a casa usa — `~/.agents/skills/<nome>` apontando para o repositório, e `~/.claude/skills/<nome>` apontando para o primeiro —, e no fim **roda o comando de construção a partir de cada um**, conferindo que a página que sai não referencia nada fora dela. `--check` confere e não escreve link nenhum; `--force` substitui um diretório de verdade.

Instalar é **apontar, não copiar**: a skill instalada é sempre a que está no repositório. E o link **nunca aponta para um worktree** — worktree é apagado junto com a sessão que o criou, e o que sobra é um link quebrado sem nada avisando.

## Onde está o resto

| leia quando | |
|---|---|
| for escrever ou corrigir uma fonte | [`examples/proposal.deck.html`](examples/proposal.deck.html) |
| quiser saber que padrões existem e que slots cada um tem | [`compiler/catalog.py`](compiler/catalog.py) |
| precisar de um token, ou do tamanho de alguma coisa | [`themes/base/tokens.css`](themes/base/tokens.css) |
| quiser saber por que o compilador recusou | [`compiler/audit.py`](compiler/audit.py) |
| for medir a página construída num navegador de verdade | [`gate/cdp.cjs`](gate/cdp.cjs) |
| quiser a folha de contato ou o laudo das sete réguas de render | [`gate/render.cjs`](gate/render.cjs) |
| for escolher um padrão para um slide, com slots, papéis e orçamento | [`CATALOG.md`](CATALOG.md) |
| quiser ver os quatro padrões que carregam uma série numa fonte só | [`examples/canonical.deck.html`](examples/canonical.deck.html) |
| quiser ver colunas, comparação e lista com ícones numa fonte só | [`examples/proposal.deck.html`](examples/proposal.deck.html) |
| for escolher um ícone, ou conferir a licença do conjunto | [`themes/base/icons/`](themes/base/icons/) |
| for escolher a forma de um gráfico, ou ver as seis numa fonte só | [`examples/canonical.deck.html`](examples/canonical.deck.html) |
| quiser saber como um gráfico é desenhado, ou por que um rótulo não coube | [`compiler/charts.py`](compiler/charts.py) |
| for desenhar uma figura sob medida, ou embutir uma imagem por caminho | [`examples/canonical.deck.html`](examples/canonical.deck.html) |
| quiser saber por que uma figura foi recusada, ou o que é embutido dela | [`compiler/figures.py`](compiler/figures.py) |
| for escrever notas do apresentador, ou revelar um slide em batidas | [`examples/proposal.deck.html`](examples/proposal.deck.html) |
| quiser saber que teclas o deck construído entende, ou o que cada perfil de movimento faz | [`compiler/stage.html`](compiler/stage.html) |
| quiser o valor de um token da identidade da casa, e de onde ele veio | [`themes/panlabs/tokens.css`](themes/panlabs/tokens.css) |
| quiser saber que caracteres o tema `panlabs` sabe pintar, ou refazer o corte das fontes | [`themes/panlabs/fonts/README.md`](themes/panlabs/fonts/README.md) |
| for embutir as fontes de um tema novo, ou entender o `@font-face` que sai | [`compiler/fonts.py`](compiler/fonts.py) |
| quiser saber o que sai no storyboard, ou de onde vem a mensagem de um slide | [`compiler/storyboard.py`](compiler/storyboard.py) |
| for propor um storyboard, escolher o arco, ou decidir o que fica de fora do deck | [`NARRATIVE.md`](NARRATIVE.md) |
| quiser saber de que capa e de que assinatura o seu deck é obrigado a diferir | [`examples/canonical.deck.html`](examples/canonical.deck.html) |
| for extrair o texto de um arquivo ou de uma URL para virar fonte | [`tools/extract.py`](tools/extract.py) |
| quiser saber o que um esqueleto põe em cada slot, ou como ele marca a amostra | [`compiler/skeleton.py`](compiler/skeleton.py) |
| quiser saber como um storyboard é lido de volta, ou por que ele foi recusado | [`compiler/storyboard.py`](compiler/storyboard.py) |
| quiser saber o que entra no artigo, ou como um gráfico ganha cor literal ao lado dele | [`compiler/article.py`](compiler/article.py) |

A suíte que mede este compilador **mora fora desta árvore** e não é lida nem rodada por quem executa a skill: ela é do workspace irmão, e o que a skill publica não carrega o peso dela.
