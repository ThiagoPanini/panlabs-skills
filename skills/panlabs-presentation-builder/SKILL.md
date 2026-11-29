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
- **Gráfico.** Ainda não é desenhado: um `<figure class="chart">` declarado vira aviso, e o lugar dele fica marcado no slide.

## Montar

```bash
python3 assemble.py <pasta>/source.html               # grava <pasta>/deck.html
python3 assemble.py <pasta>/source.html --fragment    # grava <pasta>/deck.fragment.html
```

O arquivo sai ao lado da fonte e carrega tudo de que precisa: as duas fontes, o CSS do kit, os ícones usados e o palco. Copiado sozinho para qualquer pasta, ele pinta os mesmos slides. O modo `--fragment` sai sem doctype, `html`, `head` e `body`, para publicar o deck dentro de uma página que já tem a sua casca, como um artifact.

O montador não recusa marcação. O que ele não consegue fazer, como um ícone de nome desconhecido ou um gráfico declarado, sai como `warning:` no terminal e fica à vista no slide como uma caixa tracejada, e a montagem termina normalmente. Leia os avisos antes de entregar.

## Fotografar

```bash
node photograph.cjs <pasta>/deck.html                 # grava <pasta>/photos/01.png, 02.png, …
node photograph.cjs <pasta>/deck.html <saída>
```

O fotógrafo abre o deck no Chrome ou Chromium da máquina, em 1280 × 720, no modo parado do palco (sem movimento de entrada e com todos os passos revelados), e grava um PNG por slide e um `photos.json` com o que viu. Olhe as fotos antes de entregar o deck: elas são o que a plateia vai ver. Ele procura o navegador em `CHROME_BIN`, depois no `PATH`, depois nos caches do Playwright e do Puppeteer; sem nenhum, ele para e diz como instalar um. Precisa de Node 22 ou mais novo, sem dependência npm.

## O que vem dentro

- `assemble.py`: o montador, Python só com a biblioteca padrão.
- `photograph.cjs` e `cdp.cjs`: o fotógrafo e o cliente de navegador que ele usa.
- `kit/kit.css`, `kit/stage.css` e `kit/stage.js`: o kit e o palco que vão dentro de cada deck.
- `kit/fonts/`: os subconjuntos da Inter e da Paper Mono, com [faces.json](kit/fonts/faces.json) e a licença [OFL](kit/fonts/OFL.txt).
- `kit/icons/`: os nós do Lucide 1.30.0, lidos pelo nome, com a [licença](kit/icons/LICENSE).
