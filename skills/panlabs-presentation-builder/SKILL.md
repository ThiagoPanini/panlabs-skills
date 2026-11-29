---
name: panlabs-presentation-builder
description: Monta uma apresentação em HTML de arquivo único e offline, com slides 16:9 de 1280 × 720, a partir de uma fonte de deck escrita em HTML comum sobre um kit aberto — fontes, CSS, ícones e palco vão embutidos no arquivo — e fotografa cada slide no navegador para mostrar o que a plateia vai ver. Use ao pedir uma apresentação, um deck ou slides; ao transformar um texto, uma proposta ou um relatório em apresentação; e ao montar ou fotografar uma fonte de deck já escrita.
---

# panlabs-presentation-builder

Você escreve a fonte do deck, o montador a transforma num arquivo HTML único que abre sem rede, e o fotógrafo abre esse arquivo no navegador e grava um PNG por slide. Os comandos abaixo partem da pasta desta skill.

## A fonte do deck

Um arquivo `source.html` por deck, numa pasta só dele: o nome do deck num `<title>` e uma `<section class="slide">` por slide, na ordem.

```html
<title>O nome do deck</title>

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

- **Faixa de cabeçalho.** O montador a escreve: à esquerda o `data-head`, à direita o contador `03 / 12`. `data-head-right="29.11.2026"` troca o contador por outro texto, como a data na capa, e `data-head="none"` tira a faixa do slide.
- **Fundo de exceção.** `class="slide on-accent"` é o fundo laranja e `class="slide on-white"` o fundo branco, para transição e encerramento. Os dois redefinem os tokens, e as peças acompanham.
- **Fala.** `<aside class="notes">` sai do slide e vai para o painel de notas (tecla `n`). Todo slide tem a sua; o que não tem gera aviso.
- **Conteúdo.** HTML comum sobre o kit: tokens, casco, papéis de texto e peças estão em [kit/KIT.md](kit/KIT.md), junto com as regras do slide. Estilo inline vale para a geometria do que é único; cor e fonte vêm dos tokens.
- **Ícone.** `<i data-icon="search" data-size="40"></i>`, com o nome do ícone no Lucide. O montador embute só os usados.
- **Gráfico.** Nunca é digitado: um `<figure class="chart">` declara dado, forma e destaque num JSON, e o montador desenha o SVG. As nove formas, os campos e os limites estão em [CHARTS.md](CHARTS.md). Declaração que não dá para desenhar vira aviso e fica marcada no slide.
- **Exemplos.** Os 46 slides do deck aprovado estão em `kit/examples/`, um por arquivo, agrupados por modelo no [índice](kit/examples/INDEX.md). Olhe a folha de contato do modelo antes de abrir a fonte dele; copie o casco e o arranjo, e troque o conteúdo.

## Montar

```bash
python3 assemble.py <pasta>/source.html               # grava <pasta>/deck.html
python3 assemble.py <pasta>/source.html --fragment    # grava <pasta>/deck.fragment.html
```

O arquivo sai ao lado da fonte e carrega tudo de que precisa: as duas fontes, o CSS do kit, os ícones usados e o palco. Copiado sozinho para qualquer pasta, ele pinta os mesmos slides. O modo `--fragment` sai sem doctype, `html`, `head` e `body`, para publicar o deck dentro de uma página que já tem a sua casca, como um artifact.

O montador não recusa marcação. O que ele não consegue fazer, como um ícone de nome desconhecido ou um gráfico que não dá para desenhar, sai como `warning:` no terminal e fica à vista no slide como uma caixa tracejada, e a montagem termina normalmente. Leia os avisos antes de entregar.

## Checar o render

```bash
node check.cjs <pasta>/deck.html                 # grava em <pasta>/photos/ as fotos, as folhas de contato e o check.json
node check.cjs <pasta>/deck.html <saída>
```

A checagem abre o deck no Chrome ou Chromium da máquina, em 1280 × 720, no modo parado do palco (sem movimento de entrada e com todos os passos revelados). Ela grava um PNG por slide e monta as folhas de contato, nove slides numerados por folha. Depois passa sobre o que o navegador pintou cada régua da pasta `rulers/`. Ela nunca edita o deck. O veredito tem duas saídas: a **reprovação** impede que o slide seja entregue como pronto, e o **indício** só aponta o slide e o lugar para a auto-revisão julgar. O terminal e o `check.json` trazem as entradas por slide, cada uma com a régua, o lugar e a medida, e o conserto de cada régua. Olhe as folhas de contato antes de entregar o deck: elas são o que a plateia vai ver.

O código de saída é o veredito:

- `0`: nenhuma reprovação, com ou sem indício.
- `1`: houve reprovação.
- `3`: não há navegador na máquina.
- `4`: a própria checagem quebrou.

Nos casos `3` e `4` o deck sai declarado como **não revisto**, o que não é reprovação. O navegador é procurado em `CHROME_BIN`, depois no `PATH`, depois nos caches do Playwright e do Puppeteer. Sem nenhum, a checagem diz onde procurou e como instalar um. Precisa de Node 22 ou mais novo, sem dependência npm.

Antes de montar, ou numa máquina sem navegador, `python3 count.py <pasta>/source.html` conta na fonte o que o texto sozinho deixa contar: título acima de 44 caracteres, subtítulo acima de 95, slide acima de 110 palavras, e o contraste pronto da [NARRATIVE.md](NARRATIVE.md) § 9 («Não é X, é Y») no título, no subtítulo, no corpo ou na fala. Tudo o que ela acha é indício, com o slide e o trecho, e o código de saída é `0` com ou sem indício (`2` quando a fonte não existe, `4` quando a própria contagem quebrou). Ela grava o `count.json` ao lado da fonte, na forma do `check.json`. As palavras de um gráfico declarado ficam fora da conta, porque quem as desenha é o montador, e só a checagem de render as vê. Sem navegador, a contagem é a única checagem que roda, e o deck sai declarado como não renderizado nem revisto.

## O que vem dentro

- `assemble.py`: o montador, Python só com a biblioteca padrão.
- `check.cjs` e `cdp.cjs`: a checagem de render e o cliente de navegador que ela usa. As réguas ficam em `rulers/`, uma por arquivo, e a checagem as acha listando a pasta.
- `kit/kit.css`, `kit/stage.css` e `kit/stage.js`: o kit e o palco que vão dentro de cada deck.
- `kit/fonts/`: os subconjuntos da Inter e da Paper Mono, com [faces.json](kit/fonts/faces.json) e a licença [OFL](kit/fonts/OFL.txt).
- `kit/icons/`: os nós do Lucide 1.30.0, lidos pelo nome, com a [licença](kit/icons/LICENSE).
- `charts.py`: o desenhador de gráficos que o montador chama, Python só com a biblioteca padrão, com o guia das nove formas em [CHARTS.md](CHARTS.md).
- `kit/examples/`: os 46 slides aprovados, um por arquivo, com o [índice por modelo](kit/examples/INDEX.md) e as seis folhas de contato.
- `count.py`: a contagem sem navegador, que lê a fonte antes de montar, Python só com a biblioteca padrão.
