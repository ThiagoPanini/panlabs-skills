---
name: panlabs-presentation-builder
disable-model-invocation: false
license: MIT
compatibility: Requer Python 3 (e o pypdf, para ler PDF), Node 22 ou mais novo e Chrome ou Chromium para a checagem de render.
description: Gera uma apresentação em HTML de arquivo único e offline, em slides 16:9, a partir de um pedido breve e do material que ele aponta. Lê e pesquisa o assunto, escreve a mensagem central, compõe o deck sobre um kit aberto, monta, checa o render e olha cada slide antes de entregar, e depois corrige o deck pela crítica. Use ao pedir uma apresentação, um deck ou slides; ao transformar um texto, uma proposta, uma ata ou um relatório em apresentação; e ao ajustar, corrigir ou retomar um deck já gerado.
metadata:
  version: "1.0.0"
  author: paninit_itau
  visibility: public
  scope: global
  display_name: Panlabs Presentation Builder
  keywords: [apresentação, deck, slides, html, offline]
  language: pt-BR
---

# Panlabs Presentation Builder

## Purpose

Você recebe um pedido breve e entrega um deck: um arquivo HTML único, que abre sem rede, em slides 16:9 de 1280 × 720, pronto para apresentar ao vivo. A primeira versão é trabalhada para ser a final. Quem pede não responde perguntas antes de ver o deck, e em geral é a primeira versão que fica.

### As palavras desta skill

- Material: tudo o que o pedido aponta, como link, arquivo, referência ou texto colado. É sempre sobre o assunto e nunca sobre a aparência, que é a do kit.
- Kit: o CSS, as peças, as fontes, os ícones e o palco que vão dentro de todo deck, com 46 slides aprovados como exemplo.
- Mensagem central: a frase que o deck existe para dizer, de que alguém poderia discordar.
- Lacuna: o fato de que o deck precisa e que nem o pedido, nem o material, nem a pesquisa dão. Fica marcada à vista no slide e entra nas duas notas.
- Fala: a nota de quem apresenta, uma por slide, com até 30 palavras.
- Nota de trabalho: o `work-note.md` da pasta do deck, escrito antes do primeiro slide.
- Checagem de render: o `check.cjs`, que abre o deck no navegador, fotografa cada slide e passa as réguas sobre o que o navegador pintou. A reprovação impede o slide de sair como pronto; o indício aponta um lugar para você julgar e não segura a entrega: o que sobra vai numa linha da nota de entrega.
- Auto-revisão: o laço do passo 6, calado, entre a primeira montagem e a entrega.
- Nota de entrega: a mensagem no chat que acompanha o arquivo.
- Crítica: a resposta de quem pediu, apontando slides por número.

## When to Use

Use ao pedir uma apresentação, um deck ou slides; ao transformar um texto, uma proposta, uma ata ou um relatório em apresentação; e ao ajustar, corrigir ou retomar um deck já gerado.

## Quick Start

A jornada tem oito passos, nesta ordem. Do 1 ao 7 é uma sessão só, sem portão de aprovação e sem turno no meio: a única parada possível é o conflito de visão do passo 4. O passo 8, a crítica, só acontece quando quem pediu responde ao deck.

Os comandos partem da pasta desta skill. Neles, `<pasta>` é a pasta do deck, `<arquivo>` um arquivo de material e `<saída>` uma pasta de saída à sua escolha.

## Instructions

### 1. Ler

Leia o pedido e todo o material que ele aponta, inteiro, antes de escrever qualquer coisa. Nada que se descobre lendo vira pergunta.

Link e página você lê com as ferramentas da sessão, e vídeo entra pela legenda. Texto colado e arquivo `.md`, `.txt`, `.csv` ou `.html` você lê como estão, e imagem (`.png`, `.jpg`) você olha com a ferramenta de imagem da sessão. Arquivo `.docx`, `.xlsx`, `.pptx`, `.pdf` (com os gêmeos `.docm`, `.xlsm` e `.pptm`) e legenda de vídeo (`.vtt`, `.srt`) passam pelo leitor de material, que imprime o texto:

```bash
python3 scripts/extract.py <arquivo> > <saída>/texto.txt
```

O texto sai inteiro, e por isso vai para um arquivo, com `>`, cujo tamanho você vê com `wc -c` e que você lê em fatias (`sed -n 1,200p`); acima de 30 kB o leitor diz no terminal quantos bytes e linhas são. O código 0 é texto impresso. O código 1 diz que o problema é o arquivo: formato que o leitor não lê (a mensagem diz o caminho: o `.doc`, o `.xls` e o `.ppt` se salvam no formato novo, a imagem se olha), danificado, com senha ou com a extensão trocada (a mensagem diz qual dos dois), sem texto. O 2 diz que não há arquivo naquele caminho, e o 3, que é a máquina: o `pypdf` não importa neste Python, ou o pdf é só imagem; a mensagem diz qual. Rode o leitor sem `-I`: o `pypdf` costuma morar no site do usuário, que `-I` esconde, e a mensagem diz onde ele está; se ele não existe em lugar nenhum, o leitor diz como lê-lo sem instalar nada, e o caminho é um só: `uv run --with pypdf python3 scripts/extract.py <arquivo>`. Se o `uv` também não existe, a mensagem diz isso, e você avisa quem pediu que não conseguiu ler o PDF, sem instalar nada. Página de pdf e slide sem texto aparecem no lugar, marcados, e as palavras de um gráfico ou de um diagrama do `.pptx` não são lidas (o leitor avisa). O que um arquivo ilegível traria vira assunto da pesquisa.

Anote enquanto lê: cada fato e cada número que pode servir, com a origem (o arquivo e a página, ou o endereço e a data da leitura), o recorte da medida (quem ela conta, o quê, onde, quando, e a condição que a restringe, como «com gestão excelente») e o trecho da fonte que o diz, de uma frase, no idioma dela, ao lado da sua paráfrase. A conferência do passo 6 lê o trecho e o recorte: a paráfrase que desliza (a queda da fatia do tempo de colaboração virar «menos tempo») e o título que passa do recorte só aparecem contra a frase da fonte.

Conta é o que você calcula sobre números do material ou da pesquisa, como uma participação, uma diferença ou um prazo: entra na lista marcada como conta, com a fórmula e as entradas, e nunca como dado da fonte. Uma conta não preenche a lacuna que o deck declara: o que o slide diz que falta não ganha número de conta, de hipótese nem de estimativa, nem no título, nem no subtítulo, nem na fala.

Quando dois arquivos do material discordam, como o número dito na reunião e o da planilha, vale o de origem mais firme (a planilha, o contrato ou a página sobre a fala dita ou o resumo dela). A nota de trabalho guarda os dois valores e qual foi usado, o slide que toca o assunto mostra o valor usado, a fala não corrige quem disse o outro, e a divergência vai na nota de entrega, no passo 7.

Na planilha, cada célula sai com o valor que ela mostra: `12.5%` para o percentual, `R$ 1234.5` para a moeda, `00:05:32` para a duração, e o número que o formato escala por mil já dividido (`1234.567` sob `#,##0,`). Aba oculta ou muito oculta vem como `## <nome> [hidden sheet]`: o dono não a mostra, então leia o que há nela como rascunho ou parâmetro, não como dado. Célula que sai como `=<fórmula>` traz uma fórmula que o arquivo nunca calculou (o XlsxWriter grava 0 no lugar do resultado), e o leitor avisa disso no terminal e sai com o código 0: a fórmula não é número, então abra o arquivo no Excel, salve de novo e leia a cópia, ou peça os valores.

No Word, o leitor traz também o que o corpo só aponta. O número da lista e do título vem na frente do parágrafo (`2.1 `, `b) `, `- ` para marcador), a célula mesclada sai com uma célula vazia por coluna que cobre, de modo que cada célula é uma coluna, e a tabela dentro de uma célula vem em linhas próprias logo abaixo da linha dela, marcadas com `>`. Cabeçalho, rodapé, nota de rodapé, nota de fim e comentário vêm depois do corpo, uma linha cada, com rótulo (`[header]`, `[footer]`, `[note 1]`, `[endnote 1]`, `[comment 1, Ana]`), e a marca `[note 1]` fica no ponto do texto que chama a nota. Leia o comentário como anotação de alguém, não como o que o documento diz, e o `[comment 1, Ana, resolved]` como assunto já fechado. O `✓` e o `☐` inseridos como símbolo saem como o caractere que desenham, e `[symbol]` é um símbolo que o leitor não sabe nomear. O texto de uma alteração controlada sai como se ela fosse aceita: o apagado e o que foi movido para outro lugar ficam de fora.

No pdf, cada página abre com a sua marca (`[page 2 of 5]`), e é ela que você anota como a página de onde o fato veio. A página que é só imagem sai no lugar dela, marcada (`[page 3 of 5 has no text: …]`), e a que é uma imagem cheia com só um carimbo ou uma linha de texto por cima sai como `[page 3 of 5 is mostly an image: …]`, com o texto que tinha: o que a imagem diz não está no texto, então peça o conteúdo a quem enviou ou copie à mão. A tabela de três colunas ou mais sai em linhas com ` | ` entre as células, a célula vazia como nada entre duas barras, e o leitor avisa disso no terminal (`page 1 holds a table`): a posição é uma estimativa, então confira no original cada número que vier de tabela de pdf antes de pô-lo num slide. A tabela de duas colunas, ou a que o leitor não reconheceu, sai uma célula por linha, e nela a coluna de um número se perde.

Na legenda, quem fala vem com o nome na frente (`Ana Souza: …`), e a mesma frase dita por outra pessoa em seguida é outra fala, não a repetição da legenda automática. Arquivo que mistura UTF-8 e Windows-1252 sai com os acentos das duas partes, e o leitor avisa das linhas que não eram UTF-8 (`not UTF-8`): confira o acento delas no original.

### 2. Pesquisar

Pesquise o que o deck precisa e o material não traz, mesmo quando o pedido traz links: o número atual, ou a fonte primária de uma citação. São até três tentativas por fato, sem teto por deck.

Cada fato achado entra na lista como no passo 1, com a origem, a data da leitura, o recorte e o trecho, e com a classe de como você o leu: na página da fonte, via um veículo que a cita, só no resumo da busca, ou conta nossa. A classe segue o fato até a linha de fonte do slide (passo 5) e até a nota de entrega (passo 7): a entidade que você não abriu não é nomeada como se tivesse sido aberta.

Quando a pesquisa desmente o material, como uma citação que saiu da página ou um número que mudou, vale o que você leu na fonte primária. O slide usa o que você leu, com a data da leitura na linha de fonte, e a divergência entra na nota de trabalho e na nota de entrega.

O fato que três tentativas não dão é lacuna. Nenhum número, nome ou fonte é inventado. A lacuna vale também para o que não é número, como a amostra que o material não informa ou o recorte que não fecha.

### 3. Escrever a mensagem central

Crie a pasta do deck no diretório de trabalho de quem pede, uma pasta por deck, com um nome curto do assunto. Antes do primeiro slide, grave nela a nota de trabalho, `work-note.md`. É contra ela que a auto-revisão confere os fatos, e é por ela que uma sessão futura retoma o deck. A nota tem quatro partes, nesta ordem:

1. A mensagem central, numa frase que afirma, e quem poderia discordar dela. Todo slide existe para prová-la.
2. A plateia, como o pedido a deixa ler: quem é, o que já sabe, se já sente o problema. É ela que decide a abertura.
3. A cadeia de perguntas: as perguntas que a plateia faria antes de aceitar a mensagem, na ordem em que as faria, cada uma com o slide que a responde e o título que é a resposta.
4. Os fatos: cada número, nome e citação que o deck usa, com a origem, a data da leitura, o recorte, o trecho e a classe, como nos passos 1 e 2. Depois deles, as lacunas, e onde a pesquisa desmentiu o material.

A doutrina de cada parte está em [references/NARRATIVE.md](references/NARRATIVE.md): a mensagem central na § 1, a cadeia de perguntas na § 2, a abertura que muda com a plateia na § 3. Leia o arquivo inteiro aqui, antes do primeiro título.

O tamanho vem do pedido. Quando ele dá o tempo, são tantos slides quanto minutos, com a capa e o fecho contando: 15 minutos são 15 slides, e 5 minutos são 5. O tempo vale também abaixo de 8, até o piso de três slides (a capa, um argumento e o fecho), e a pergunta da cadeia que o tempo não comporta segue a regra de corte da § 2 da doutrina. Quando o pedido não diz o tamanho nem o tempo, são de 8 a 12 slides, um argumento por slide, sem partes; deck com partes segue a § 7 da doutrina. O idioma é o do pedido, e vai no `lang` do `<title>` da fonte.

### 4. Checar conflito de visão

Conflito de visão é o pedido e o material sustentarem duas mensagens centrais rivais, sem nada neles que desempate. É o único motivo para parar antes de construir. Nesse caso, mande uma mensagem só: as duas leituras lado a lado, a que você recomenda e por quê, e uma pergunta. Com a resposta, ajuste a nota de trabalho e siga do passo 5.

Sem conflito, siga calado. Pedido vago ou vazio não é conflito: escolha a leitura mais provável e anote a escolha na nota de trabalho e no item «Escolhas do deck» da nota de entrega, no passo 7. O mesmo vale para o ponto em que o deck sai do pedido e para o que ele propõe sem o pedido trazer. Fato que falta vira lacuna. Duas leituras que levam à mesma mensagem e mudam só o porquê também não param o trabalho: escolha a que resiste melhor à objeção da plateia e anote por quê.

Aparência pedida também não é conflito de visão: cor, gradiente, fonte e sombra são os do kit, e o deck sai nele, sem parar. A recusa vai numa linha para a nota de trabalho e para o item «Pedido não atendido» da nota de entrega, no passo 7.

### 5. Compor

Componha o deck inteiro, no visual final, numa fonte só: o `source.html` da pasta do deck, na forma de «A fonte do deck», no fim deste arquivo. Abra só a referência que for usar:

- [assets/kit/KIT.md](assets/kit/KIT.md), o catálogo: as regras do slide, os tokens, o casco, os papéis de texto, as peças, os passos e a reação ao mouse.
- [assets/kit/examples/INDEX.md](assets/kit/examples/INDEX.md), o índice dos exemplos: os 46 slides aprovados, agrupados por modelo, com as folhas de contato. Escolha o modelo pelo índice, em texto, e abra a fonte dele; só se faltar a aparência, abra a única folha que traz o número escolhido, nunca todas. Copie o casco e o arranjo, e troque o conteúdo.
- [references/CHARTS.md](references/CHARTS.md), o guia de gráficos: as nove formas, os campos e os limites.
- [references/NARRATIVE.md](references/NARRATIVE.md), a doutrina de narrativa e escrita, já lida no passo 3.

Para cada slide, escolha a forma que melhor prova o título: número, gráfico, diagrama, comparação, card. Varie a forma entre vizinhos; um deck em que todo slide é uma grade de cards iguais denuncia a máquina.

- Lacuna: o slide sai na forma real, com a peça `.missing` e a etiqueta `.missing-tag` no lugar e no tamanho do bloco que falta, seja número, caixa de gráfico, card ou célula. Sob a etiqueta, uma linha curta diz o que falta, e só ela e a nota de entrega dizem: o título, o subtítulo e a fala do slide se escrevem como se o bloco estivesse lá, sem anunciar a falta nem mandar preencher «antes do encontro», e quem preenche a lacuna troca a peça sem reescrever o slide. A forma está em [assets/kit/KIT.md](assets/kit/KIT.md) § Peças.
- Unidade: uma grafia por deck, a mesma na prosa e nos gráficos. Se o texto escreve «125k», o gráfico declara `"suffix": "k"`; se escreve «125 mil», declara `"unit": "mil"`; nunca as duas no mesmo deck.
- Linha de fonte: o slide que usa um fato pesquisado leva a origem e a data da leitura em `<p class="source">`. O fato que você não leu na página da fonte, mas num veículo que a cita ou só no resumo da busca, leva «via <veículo>», e a conta feita sobre números da fonte leva «conta nossa».
- Fala: todo slide tem a sua, em `<aside class="notes">`, com uma ou duas frases e até 30 palavras, que dizem o que o slide não mostra e não repetem o título (doutrina, § 8).
- Passo: entra por um critério só, onde o slide desenha uma sequência que a fala percorre, como um fluxo ou um mecanismo em etapas. Nunca em capa, citação, número grande, lista ou grade de cards. No máximo três avanços por slide e no máximo um slide em cada quatro com passos, e o título à vista no passo zero. As três entradas e as duas granularidades estão em [assets/kit/KIT.md](assets/kit/KIT.md) § Passos.
- Hover: nunca é posto à mão. Card, nó, linha de `.rows` e marca de gráfico reagem ao mouse sozinhos, e nenhum fato de que o argumento depende mora no hover.

### 6. Montar, medir e olhar

O laço roda calado, antes de mostrar qualquer coisa, e nunca vira turno.

#### Contar

Na fonte, antes de montar:

```bash
python3 scripts/count.py <pasta>/source.html
```

A contagem aponta título acima de 44 caracteres, subtítulo acima de 95 (a densidade dos slides aprovados; se cabe numa linha quem diz é a checagem do render), slide acima de 110 palavras e o contraste pronto da doutrina, § 9, em português ou em inglês, sempre como indício, com o slide e o trecho. Ela grava o `count.json` ao lado da fonte e sai com 0, com ou sem indício (2 quando a fonte não existe, 4 quando a própria contagem quebrou). As palavras de um gráfico declarado ficam fora da conta.

#### Montar

```bash
python3 scripts/assemble.py <pasta>/source.html
```

O montador grava o `deck.html` ao lado da fonte, com as fontes, o CSS, os ícones usados e o palco embutidos. Ele não recusa marcação: o que não consegue fazer sai como `warning:` no terminal e fica marcado no slide como uma caixa tracejada. Leia cada aviso. Ícone desconhecido pede outro nome do Lucide; «chart not drawn» diz o que trocar na declaração; «chart drawn, but no form reads» nomeia o campo a tirar; «no presenter note» é fala que falta.

#### Checar o render

```bash
node scripts/check.cjs <pasta>/deck.html
```

A checagem abre o deck no Chrome ou Chromium da máquina, em 1280 × 720, no modo parado do palco, e grava em `<pasta>/photos/` um PNG por slide, a foto do passo zero de cada slide com passos (`NN-0.png`), as folhas de contato (`sheet-1.png` em diante, nove slides por folha) e o `check.json`. Ela nunca edita o deck. Cada entrada traz a régua, o lugar, a medida e o conserto no `check.json`, e no terminal o conserto sai uma vez sob o grupo de cada régua: `slides[].failures` são as reprovações, `slides[].hints` os indícios, `slides[].steps` os avanços do slide, e `document` o que não é de um slide só. O código de saída é o veredito: 0 sem reprovação, com ou sem indício; 1 com reprovação; 2 sem deck naquele caminho; 3 sem navegador na máquina, ou sem Node 22 ou mais novo; 4 com a própria checagem quebrada, inclusive um slide que trava a página, que ela nomeia em menos de um minuto.

O relatório de composição sai no terminal, antes do veredito, e fica em `slides[].composition`: o que o navegador pintou, dito em texto, uma entrada por slide e cerca de mil tokens por passe contra vinte mil de imagem. Ele diz onde o título termina, onde a tinta do corpo começa e acaba e quantos px sobram até a margem de baixo, onde a linha de fonte começa, cada bloco de texto que quebra em duas linhas ou mais (a palavra em que cada linha termina, o que sobra na última e o quanto ela é larga), a fileira cujos blocos irmãos têm contagens de linha diferentes, e quantos blocos são de uma linha. Ele não julga nada: lê o que o olho lia na foto, e o texto de gráfico e de diagrama fica com as réguas deles.

A caixa tracejada de aviso do montador que sobrar num slide é reprovação (régua `assembly-warning`), com o texto da caixa na medida: corrija a fonte, monte de novo e cheque.

#### Olhar

O olhar é a folha de contato, lida junto do relatório de composição, e não o slide em tamanho real: a folha mostra o deck inteiro de uma vez, e é nela que um slide se compara com o vizinho. Procure sobreposição, texto cortado ou apertado, figura pequena, vazio entre o subtítulo e a figura, bloco colado no pé, ligação que não chega ou atravessa, acento em mais de um ponto, slide que parece o vizinho e rótulo que não se lê do fundo da sala. Abra a foto `NN.png` em tamanho real só do slide que uma régua apontou, que a entrada do `check.json` já situa, ou que a folha ou o relatório deixaram em dúvida, e só ele: a foto é para o que a miniatura perde, como a ligação a poucos px de um rótulo e a caixa alta de 11 a 13 px. Olhar cada slide em tamanho real a cada passe custou de um terço a dois quintos do laço, e cinco defeitos que a folha mostra passaram por esse olhar.

Procure também, na folha e no relatório, os tipos de defeito que o olho pegou no deck de prova: trecho no acento partido em duas linhas; coluna com uma linha a mais que as vizinhas numa fileira livre (o pé `.foot` e a fileira de `.card` têm régua, `uneven-row`); card ou linha de lista sem a peça que as vizinhas têm, o número, o ícone ou o rótulo (nos cards a régua `missing-piece` aponta; se a peça falta como fato, ela vira `.missing`); e, na afirmação e no fecho, quebra no meio do sintagma, que é linha terminada em artigo ou preposição e nome próprio partido em duas linhas.

Três réguas apontam, como indício, o que o olho pegava, e você julga cada uma na foto. A `line-breaks` aponta a palavra órfã na última linha de texto de 21 px ou mais, a afirmação que passa do que o kit diz que ela cabe (seis linhas, ou cinco sobre o rodapé de duas colunas) e o outro bloco de letra de 84 px ou mais (citação, encerramento) em mais de duas linhas seguidas, o número separado da unidade, o travessão colado entre duas palavras, o rótulo em caixa alta quebrado à mão no meio da frase e a linha de letra de 84 a 150 px que termina em artigo, possessivo, preposição ou conjunção, que se corrige ligando a palavra à seguinte com espaço sem quebra (`&nbsp;`). A `text-margin` aponta a linha ou a caixa que passa da margem do slide sem sair do quadro. Palavra órfã em texto abaixo de 21 px não é defeito: o gabarito aprovado tem várias, e a régua as deixa passar. A `node-crowd` aponta, num diagrama de nós posicionados à mão, a linha de texto a menos de 8 px da borda de um nó e a ligação que passa a menos de 8 px da tinta de um rótulo solto: aumente o nó ou afaste o rótulo.

No gráfico, a régua `chart-labels` aponta, como indício, o que a foto mostra e nenhuma outra régua mede: o nome ou o valor de uma marca que não está pintado em lugar nenhum, ou só o toco antes das reticências, o valor do outro lado da barra, longe dela ou preso a ela por um fio, dois textos de uma linha a menos de meio corpo de distância e o vão entre duas barras. Julgue na foto; a saída é uma caixa de gráfico maior, menos categorias ou o número na prosa, e o que o desenhador deixou de escrever já veio como `chart drawn, but …` na montagem.

E os sinais de IA, que nenhuma régua mede porque não têm limiar, e que só a folha mostra, porque se leem comparando vizinhos: slides seguidos na mesma grade de cards iguais, card dentro de card, rótulo pequeno acima do título repetindo o que o título diz, e linha de acento enfeitando um bloco sem marcar nada. Uma ocorrência já é defeito: troque a forma, tire a moldura de dentro, corte o rótulo, tire a linha.

Não procure onde caberia um passo ou um hover: quem decide o passo é a composição.

#### Ler

Três conferências, que nenhuma régua mede:

- Fatos: cada número e cada fato, de slide e de fala, conferido contra a lista de fatos da nota de trabalho, no valor, no trecho da fonte e no recorte. O título e a fala não dizem mais do que o recorte do número: o 88% que vale só para a gestão excelente não é o de quem faz gestão da mudança, «pela internet» não é «no celular», e a série de quem tem a casa como local principal não mede o híbrido. A paráfrase da nota se lê contra o trecho, e a conta e o número lido via veículo conferem com a classe que a lista dá. O que não estiver na lista sai, ou vira lacuna marcada, e a lacuna que o deck declara não ganha número de conta nem de hipótese em título, subtítulo ou fala. No deck de prova, um número sem origem numa fala escapou da checagem e do olho, e só a leitura das falas o achou.
- Narrativa: a lista da doutrina, § 10. Os títulos em sequência contam a história, o corpo prova o título, a fala não repete o slide, a capa promete e o fecho retoma a promessa com um pedido. Toda afirmação geral de um slide («em cada etapa», «sempre», «ninguém») confere com o que os outros slides mostram.
- Jargão: os sinais da doutrina, § 9, em título, subtítulo, rótulo e fala. Não há limiar: uma ocorrência já é defeito. Depois de trocar uma frase, confira se ela não caiu no sinal vizinho.

#### Corrigir e repetir

Corrija na fonte, nunca no `deck.html`, e volte a contar, montar, checar, olhar e ler.

- No máximo três passes de correção depois da primeira montagem. O laço acaba antes se um passe não achar nada.
- Só a reprovação, o olhar e a leitura abrem um passe: a reprovação que a checagem deu, o que a folha e o relatório levantaram, ou o que a leitura de fatos, de narrativa e de jargão achou. Indício não abre passe. Se a primeira checagem sai sem reprovação e a folha e o relatório não levantam nada, o deck segue para a leitura; se ela também não acha nada, o laço acaba ali, sem passe, e o deck vai para a entrega, com o indício que a checagem apontou numa linha da nota. O olhar em tamanho real, slide a slide, é da crítica, passo 8, e não da primeira versão.
- Todo passe que mexeu em algo é seguido de nova checagem e novo olhar, e o novo olhar é da folha inteira, nunca só do slide que mudou: o conserto de um slide estraga o vizinho. No deck de prova, o passe 1 criou dois defeitos, e o passe 2 os tirou. A foto em tamanho real é do slide que mudou e que a checagem ainda aponta.
- Reprovação se corrige. Indício você julga, e só dentro de um passe que a reprovação ou o olhar já abriu: corrija ali o que for defeito, e o que sobrar, ou tudo o que aparecer sem passe aberto, vai para a nota de entrega, numa linha por slide. Numa corrida a frio, as sessões corrigiram os seis indícios que apareceram e não deixaram nenhum na nota, e um passe abriu só por um indício que o passe anterior tinha criado. O defeito que só o olho viu e que o terceiro passe não tirou vai para a mesma parte da nota, com o que se via na folha.
- O contraste pronto que a contagem aponta e a fala acima de 30 palavras que a checagem aponta são indício para a máquina e defeito para a leitura: a leitura de jargão e a de narrativa os confere, e o que ela confirma, que a § 9 e a § 10 da doutrina proíbem, abre um passe e se corrige na fonte. O contraste que diz algo do assunto fica, e então vai numa linha da nota.
- Todo indício de regra do kit abre passe: `gradient`, `off-accent-hue` e `off-kit-style`, com pedido ou sem pedido, inclusive o estilo proibido que a própria sessão escreveu. Corrija-o, e se ele veio de um pedido de quem pede, a recusa vai para o item «Pedido não atendido» da nota de entrega, porque pedido não mantém indício de regra do kit. É a exceção a «indício não abre passe»: a aparência é a do kit, e esse indício se corrige mesmo quando nenhuma reprovação, nem o olhar, nem a leitura abriu o passe.
- Slide reprovado não é entregue. Se o terceiro passe não limpar um slide, refaça-o com uma composição mais simples do kit, que passe, e anote qual slide foi simplificado e por quê. O deck só sai com reprovação à vista se nem o slide refeito passar, e então o defeito abre a nota de entrega.

#### Sem navegador

Com o código 3, monte, rode a contagem e entregue. A primeira linha da nota de entrega diz que o deck não foi renderizado nem revisto, com o motivo que a mensagem dá: «não há Chrome nem Chromium na máquina» ou «não há Node 22 ou mais novo». Não recuse o pedido. Só a falta de navegador ou de Node 22 entrega assim; numa máquina sem Node a checagem nem roda, e o caso é o mesmo.

O código 4 é outro caso: a checagem quebrou, e o deck ficou sem veredito, o que não é «não revisto». Leia a mensagem. Se ela aponta a fonte, como um slide que trava a página, corrija a fonte e cheque de novo. Se a quebra é da própria checagem e não passa, não entregue o deck como se estivesse pronto: a primeira linha da nota diz que a checagem quebrou, com a mensagem dela, e o que fazer, que é rodar `node scripts/check.cjs <pasta>/deck.html` de novo e não apresentar o deck antes de ela passar. O navegador é procurado em `CHROME_BIN`, depois no `PATH`, depois nos caches do Playwright e do Puppeteer; sem nenhum, a checagem diz onde procurou e como instalar um.

### 7. Entregar

Entregue o caminho do `deck.html` e a nota de entrega, no chat, nunca num slide. As partes vêm nesta ordem, e a que não houver fica de fora:

1. Na primeira linha, quando houver: o aviso de que o deck não foi renderizado nem revisto, com o motivo; o de que a checagem quebrou, com a mensagem e o que fazer; ou a reprovação que ficou no slide refeito.
2. A mensagem central, numa linha.
3. Pedido não atendido, quando o pedido ou a crítica pediu aparência fora do kit (cor, gradiente, fonte, sombra): uma linha, no molde «Pedido não atendido: <o quê>, porque a aparência é a do kit, única, e não muda por pedido». Nunca na primeira linha, que é dos avisos.
4. Escolhas do deck, numa linha só, o que o deck decidiu sozinho: a leitura escolhida quando o pedido não diz a plateia nem a finalidade; cada slide que sai do pedido, com o porquê; cada slide que propõe o que o pedido não traz (uma estrutura, um plano, etapas, tarefas); e, numa crítica que faz o deck pedir uma decisão, o lado em que ela põe quem apresenta.
5. As lacunas, cada uma com o slide e o que falta, ou «sem slide» quando o corte de uma crítica levou o slide dela, ou a frase de que não há lacuna.
6. O indício que sobrou da auto-revisão, uma linha por slide, com a medida e, só quando o indício foi julgado e mantido de propósito, o motivo; e o defeito que só o olho viu e que o terceiro passe não tirou, com o que se via.
7. Os slides com passos, com o número de avanços de cada um, lido em `slides[].steps` do `check.json`.
8. O slide simplificado, com o motivo.
9. Onde o deck diverge do material ou da crítica: o que um deles diz, o que a fonte primária diz e a data da leitura; quando é a crítica, também o que mudaria o slide. Quando a própria fonte primária revisou o número, o valor antigo, o novo e a data da revisão. Quando dois arquivos do material discordam, o que cada um diz, qual o deck usou e por que, e o slide que mostra o valor usado, ou «sem slide» quando nenhum o mostra.
10. Números com ressalva, cada um com o slide: o lido via um veículo ou só no resumo da busca, com a fonte primária que não abriu e o motivo, e as contas nossas, com a fórmula; as de uma mesma fórmula entram numa linha só.

As conferências de narrativa não viram item da nota. Sem render, a nota abre com «Deck não renderizado nem revisto: não há Chrome nem Chromium na máquina.» Uma nota de deck renderizado, com as outras partes:

```text
Mensagem central: delegar o reconhecimento corta o custo da sessão antes da primeira linha.
Pedido não atendido: o fundo em degradê verde e a serifa, porque a aparência é a do kit, única, e não muda por pedido.
Escolhas do deck: leitura escolhida, fala informativa para gestores que termina num pedido aos times; slide 05 sai do pedido (2020 a 2025), porque o material só traz o dado de 2026; slide 09, o plano em três etapas é proposta do deck, que o pedido não traz.
Lacunas: slide 07, a amostra do teste A/B, que o material não informa.
Indício que ficou: slide 04, 112 palavras, a legenda do gráfico, que cortada tira a leitura; slide 09, a figura ocupa 59% da altura.
Passos: slide 06, três avanços.
Simplificado: slide 10, o fluxo com decisão virou lista, porque o losango não comportava a pergunta.
Diverge do material: slide 03, a citação saiu da página; o slide usa o texto lido em 29.11.2026; slide 06, a própria fonte revisou o número, de 22% para 18,3% em 06.2026.
Números com ressalva: slide 05, a taxa de adoção, lida via o jornal que cita o relatório; slide 08, a participação de 9%, conta nossa (vendas do modelo ÷ vendas do ano).
```

### 8. A crítica

A crítica é texto livre, que aponta slides por número. Corrija o que ela alcança, seja um slide, um padrão no deck inteiro ou a narrativa, e nada além, sem pedir confirmação. Só pergunte de novo sob a regra do conflito de visão, passo 4.

A aparência é a do kit também na crítica: cor, gradiente, fonte e sombra. O pedido que a muda não se atende, o deck não muda, e a rodada diz numa linha, no item «Pedido não atendido» da nota de entrega (passo 7), que o visual é o do kit e por quê. A recusa registrada na nota de trabalho vale para as rodadas seguintes, e a retomada não a reabre.

1. Guarde a versão anterior ao lado: copie o `source.html`, o `deck.html`, o `work-note.md` e a pasta `photos/` para uma pasta `v1/` dentro da pasta do deck na primeira rodada, `v2/` na segunda, e assim por diante. A nota e as fotos entram porque a rodada reescreve as duas, e sem a cópia não há com o que comparar.
2. Atualize a nota de trabalho antes de editar a fonte, no lugar e não ao lado: a plateia e a mensagem central, só se a crítica as muda; a cadeia de perguntas, na ordem nova, quando a crítica alcança a narrativa; e o fato que ela traz, na lista de fatos, com a origem «crítica de <quem pediu>, <data>». Sem isso o laço do passo 6 tira da fonte o fato que a crítica trouxe, e a retomada lê uma nota que não é mais a do deck.
3. Edite a fonte. Reescreva a fala de cada slide que mudou; o fato que só a fala antiga trazia vai para outro slide ou sai do deck de propósito, e a rodada diz qual.
4. Passe pelo laço do passo 6 com os mesmos tetos, olhe a folha inteira de novo e, em tamanho real, cada slide que mudou: a primeira versão saiu só pela folha, e a crítica é onde o slide é olhado um a um. A checagem fotografa de um slide com passos só o passo zero e o estado final: os passos do meio não têm foto, e a régua `step-order` aponta a seta que entra antes do nó que ela alcança. Cada seta ou ligação leva o `data-step` do nó em que chega. Leia de novo, contra a lista de fatos, cada slide e cada fala que mudaram: o olhar não pega a fala que afirma o que a lista desmente.
5. Feche a rodada dizendo o que mudou, slide a slide, com o indício e a lacuna que sobraram nesses slides, e depois as partes do passo 7 que houver, nunca as vazias. Diga que a leitura de fatos rodou e o que saiu do deck. Quando a ordem muda, o número novo vem com o antigo ao lado («02, antes 08»), porque a crítica seguinte aponta por número.

Reordenar é refazer a cadeia de perguntas na nota, e não só trocar os slides de lugar: cada slide movido continua respondendo à pergunta dele, com o título que é a resposta, e se a crítica pede um elemento antes de outro dentro do mesmo slide, a figura também o mostra, e não só o título.

O corte não apaga a lacuna. A de que o pedido ou a mensagem central dependem passa para um slide que fica, no fecho, como item com `.missing`, e a outra vai para a nota de entrega com «sem slide» no lugar do número do slide.

Quando a crítica muda a plateia ou a finalidade, ou faz o deck pedir uma decisão em nome de quem apresenta, o item «Escolhas do deck» do passo 7 diz a leitura nova e o lado em que a crítica põe quem apresenta; a rodada não deixa essa escolha só na nota de trabalho.

A crítica de tempo («cortar para 5 minutos») converte os minutos como no passo 3 e corta as perguntas pela regra da § 2 de [references/NARRATIVE.md](references/NARRATIVE.md): a pergunta cortada vai para a fala do slide vizinho, e a rodada diz quais foram, para a crítica seguinte poder devolver uma.

O fato que a crítica afirma passa pela pesquisa do passo 2, como se fosse material. Se a fonte primária o desmente, vale o que você leu: o slide fica com o lido, e o fechamento diz a divergência no item «Diverge do material ou da crítica» do passo 7, com o que a mudaria, medido pela régua do próprio slide. A crítica só reverte o slide quando insiste sabendo da divergência, e então o slide leva o dado dela, com a origem e a data na linha de fonte.

A crítica também liga, desliga e troca passos. Ligar é dar `data-step` aos blocos da sequência, desligar é tirar todos os `data-step` do slide, e trocar a entrada é o `data-step-in` do bloco (`light` para Acende, `focus` para Foco; sem atributo é Surge). O critério e os tetos do passo 5 continuam valendo, mas o teto é dose, não proibição como a aparência do kit: o indício é seu para julgar. O pedido explícito da crítica que passa de um teto, como sete avanços onde o teto é três, ou uma tabela onde o critério diz «nunca em lista», vence: o slide sai como pedido, o indício fica, o motivo de ele ter ficado, que é o pedido, vai na nota da rodada, e a nota oferece a versão dentro do teto.

Para retomar um deck de uma sessão anterior, abra a pasta dele: lá estão o `source.html`, o `work-note.md`, o `deck.html` e as fotos. Leia a nota de trabalho e a fonte antes de mexer, e siga como numa crítica.

## Examples

### Example 1 - A fonte do deck

Um arquivo `source.html` por deck, na pasta dele: o nome do deck num `<title>`, com o idioma no `lang`, e uma `<section class="slide">` por slide, na ordem.

```html
<title lang="pt-BR">O nome do deck</title>

<section class="slide" data-head="Rótulo do cabeçalho">
<h2 class="title">Título de uma linha, que afirma.</h2>
<p class="subtitle">Subtítulo de uma linha, que explica o título.</p>
<div class="body center">… a figura que prova o título …</div>
<p class="source">De onde vem o dado · quem mediu · quando</p>
<aside class="notes">A fala: uma ou duas frases que dizem o que o slide não mostra.</aside>
</section>

<section class="slide on-accent" data-head="Parte 02">
<div class="body bare center"><h1 class="t-part">A parte.</h1></div>
<aside class="notes">A fala da transição.</aside>
</section>
```

- Idioma: o `lang` do `<title>`, `pt-BR` quando falta. O montador o põe na página e no palco, e a lista de teclas e o texto que o desenhador escreve nos gráficos (o número, a linha de contexto da tooltip e o rótulo acessível) saem em português para `pt` e em inglês para qualquer outro.
- Faixa de cabeçalho: o montador a escreve, com o `data-head` à esquerda e o contador `03 / 12` à direita. `data-head-right="29.11.2026"` troca o contador por outro texto, como a data na capa, e `data-head="none"` tira a faixa do slide.
- Fundo de exceção: `class="slide on-accent"` é o fundo laranja e `class="slide on-white"` o fundo branco, para transição e encerramento. Os dois redefinem os tokens, e as peças acompanham.
- Fala: `<aside class="notes">` sai do slide e vai para o painel de notas (tecla `n`).
- Conteúdo: HTML comum sobre o kit. Estilo inline vale para a geometria do que é único; cor e fonte vêm dos tokens.
- Ícone: `<i data-icon="search" data-size="40"></i>`, com o nome do ícone no Lucide. O montador embute só os usados.
- Gráfico: nunca é digitado. Um `<figure class="chart">` declara dado, forma e destaque num JSON, e o montador desenha o SVG.
- Marcação mal fechada: o montador lê a fonte como o HTML lê (o comentário `<!-- -->` não entra no deck, o `>` dentro de aspas não fecha a tag, e uma `<section>` usada como bloco fecha com o próprio `</section>`), e avisa o que não consegue fazer: uma `<section>` sem `class="slide"` ou sem `</section>`, um `data-icon` que não virou ícone, e tudo o que estiver fora de uma `<section>`, como um `<style>` no topo, que ele descarta. O estilo vai inline no slide.

## Best Practices

- Nenhum número, nome ou fonte é inventado: o fato que falta é lacuna.
- Corrija na fonte, nunca no `deck.html`.
- A aparência é a do kit e não muda por pedido.

## Resources

### Os comandos, por inteiro

```bash
python3 scripts/assemble.py <pasta>/source.html --fragment
node scripts/check.cjs <pasta>/deck.html <saída>
python3 scripts/count.py <pasta>/source.html <saída>
```

O modo `--fragment` grava o `deck.fragment.html`, sem doctype, `html`, `head` e `body`, para publicar o deck dentro de uma página que já tem a sua casca, como um artifact. Com `<saída>`, a checagem grava as fotos, as folhas e o `check.json` nessa pasta, e a contagem grava ali o `count.json`. O arquivo montado, copiado sozinho para qualquer pasta, pinta os mesmos slides. A checagem precisa de Node 22 ou mais novo, sem dependência npm; o montador, a contagem e o leitor são Python só com a biblioteca padrão, menos o pdf, que pede o `pypdf`.

### O que vem dentro

- `scripts/extract.py`: o leitor de material.
- `scripts/assemble.py`: o montador.
- `scripts/count.py`: a contagem sem navegador, que lê a fonte antes de montar.
- `scripts/check.cjs` e `scripts/cdp.cjs`: a checagem de render e o cliente de navegador que ela usa. As réguas ficam em `scripts/rulers/`, uma por arquivo, e a checagem as acha listando a pasta.
- `scripts/charts.py`: o desenhador de gráficos que o montador chama, com o guia em [references/CHARTS.md](references/CHARTS.md). Leia o guia no passo 5, quando o slide tiver gráfico.
- [references/NARRATIVE.md](references/NARRATIVE.md): a doutrina de narrativa e escrita. Leia inteiro no passo 3, antes do primeiro título.
- `assets/kit/kit.css`, `assets/kit/stage.css` e `assets/kit/stage.js`: o kit e o palco que vão dentro de cada deck, com o catálogo em [assets/kit/KIT.md](assets/kit/KIT.md). Abra o catálogo no passo 5, ao compor.
- `assets/kit/fonts/`: os subconjuntos da Inter e da Paper Mono, com [faces.json](assets/kit/fonts/faces.json) e a licença [OFL](assets/kit/fonts/OFL.txt).
- `assets/kit/icons/`: os nós do Lucide 1.30.0, lidos pelo nome, com a [licença](assets/kit/icons/LICENSE).
- `assets/kit/examples/`: os 46 slides aprovados, um por arquivo, com o [índice por modelo](assets/kit/examples/INDEX.md) e as folhas de contato. Abra o índice no passo 5, para escolher o modelo do slide.
- `scripts/compose.cjs`: o relatório de composição que a checagem grava em `slides[].composition` e imprime antes do veredito.
