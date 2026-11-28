# Movimento sóbrio num slide: o que animar, com que curva e com que técnica

Laudo de pesquisa, 2026-11-27, para um deck HTML de arquivo único offline.

## Resumo

- Sóbrio é o movimento que explica alguma coisa (ordem de leitura, continuidade de um objeto, mudança de um dado) e que a plateia não registra como efeito; espalhafatoso é o que se nota por si. Apple, Carbon, Fluent e a pesquisa de percepção dizem isso com palavras diferentes.
- Os números convergem em dois regimes: 100 a 400 ms para o que se repete a cada tecla, e 0,6 a 1,2 s com desaceleração forte para a entrada de palco e a transição de gráfico. Entrada desacelera, saída é mais curta, nada quica.
- As quatro referências de gosto usam vocabulário mínimo: uma curva, de uma a três formas de entrar, deslocamento de 16 a 50 px, escalonamento de no máximo 0,15 s entre irmãos. As duas mais contidas (refined, mckp.live) não carregam biblioteca de animação e consultam a preferência de movimento reduzido, o mckp.live só em parte; as duas mais cinematográficas (deadwater, audion) usam GSAP e praticamente a ignoram.
- O repertório com respaldo é curto: entrada escalonada, revelação por passo, traço que se desenha, número que conta e continuidade entre slides. Cada um tem evidência a favor e uma ressalva.
- CSS, Web Animations e View Transitions cobrem o repertório inteiro sem biblioteca, com suporte nos três motores desde outubro de 2025. GSAP é a opção mais completa (28 kB gzip no núcleo) e gratuita, mas de licença proprietária.
- Movimento reduzido não pede zero animação: pede tirar deslocamento, escala e desenho, e deixar fade ou corte.

## Como ler

«Visto» é o que está no código servido ou no texto citado, com URL. «Inferência» é leitura minha. «Sugestão» aparece no máximo uma vez por tema e não é decisão. Os sites foram lidos por `curl`, sem navegador: nenhum julgamento aqui é de olho.

## 1. Princípios: o que separa sóbrio de espalhafatoso

- **Propósito antes de efeito.** Apple: «Add motion purposefully, supporting the experience without overshadowing it. Don't add motion for the sake of adding motion. Gratuitous or excessive animation can distract people» (https://developer.apple.com/design/human-interface-guidelines/motion).
- **Dois registros, um deles raro.** Carbon separa productive («subtle and out of the way») de expressive, e manda: «Reserve expressive motion for occasional, important moments». O teste que ele propõe: «Is your motion frequently noticed by average users? If so, consider removing or minimizing it.» (https://carbondesignsystem.com/elements/motion/overview/)
- **Quanto mais frequente, mais discreto.** NN/g: «the more frequent the animation, the more subtle and shorter you'll want it to be» (https://www.nngroup.com/articles/animation-duration/). Apple: «generally avoid adding motion to UI interactions that occur frequently». Inferência: num deck o frequente é a tecla, que avança slide e passo, e é ali que o movimento tem de ser o menor.
- **Ninguém espera a animação.** Apple: «Let people cancel motion», «don't make people wait for an animation to complete before they can do anything». Inferência: a tecla seguinte precisa terminar na hora a animação em curso.
- **Excluir o estranho, segmentar, sinalizar.** Mayer mede três efeitos que tocam o slide: coherence («People learn more deeply from a multimedia message when extraneous material is excluded», 18 de 19 testes, efeito mediano 0,86), segmenting («presented in learner-paced segments rather than as a continuous unit», 7 de 7, 0,67) e signaling («cues are added that highlight the organization of the essential material», 26 de 28, 0,70) (https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-research-based-principles-for-designing-multimedia-instruction-mayer.pdf). Inferência: revelar por passo é segmentação, destacar o item corrente é sinalização, enfeite animado é material estranho.
- **Em gráfico, o estado intermediário continua sendo gráfico.** Heer e Robertson (InfoVis 2007): «Maintain valid data graphics during transitions», «Use simple transitions», «Use staging for complex transitions», «Make transitions as long as needed, but no longer», e «translation and divergence (expand/contract) motions are easier to understand than rotation». Nos experimentos a animação reduziu erro e a versão em estágios foi a preferida, mas os resultados «discourage the use of complex multi-stage transitions» (https://homes.cs.washington.edu/~jheer/files/2007-AnimatedTrans-InfoVis.pdf).

«Sugestão»: usar os dois registros do Carbon como régua do deck, o discreto para tudo que responde à tecla e o expressivo reservado a um ou dois momentos por apresentação.

## 2. Duração, curva e coreografia

| Fonte | Duração | Curva |
| --- | --- | --- |
| NN/g | 100–500 ms; «At 500ms, animations start to feel like a real drag»; entrada um pouco mais longa que a saída | «Completely linear motion looks weird and unnatural»; ease-out na maioria |
| Material 1 | desktop 150–200 ms; tela cheia 375 ms; «Transitions that exceed 400ms may feel too slow» | entrada `cubic-bezier(0,0,.2,1)`, saída `cubic-bezier(.4,0,1,1)` |
| Material 3 (tokens) | 16 degraus, de 50 a 1000 ms | emphasized-decelerate `cubic-bezier(.05,.7,.1,1)`; standard `cubic-bezier(.2,0,0,1)` |
| Carbon | 70, 110, 150, 240, 400 e 700 ms | entrada productive `cubic-bezier(0,0,.38,.9)`, expressive `cubic-bezier(0,0,.3,1)` |
| Heer e Robertson | «transition times around 1 second» em gráfico, menos se o movimento é mínimo | slow-in slow-out |
| View Transitions, padrão do navegador | 0,25 s | nenhuma declarada, vale `ease` |
| reveal.js Auto-Animate | 1,0 s | `ease` |
| Slidev `v-click` | 100 ms, só opacidade | `ease` |
| Chart.js | 1000 ms | `easeOutQuart` |

Fontes da tabela: https://www.nngroup.com/articles/animation-duration/ · https://m1.material.io/motion/duration-easing.html · https://github.com/material-components/material-web/blob/main/tokens/versions/v0_192/_md-sys-motion.scss · https://carbondesignsystem.com/elements/motion/overview/ · https://www.w3.org/TR/css-view-transitions-1/ · https://revealjs.com/auto-animate/ · https://sli.dev/guide/animations · https://www.chartjs.org/docs/latest/configuration/animations.html

- **A entrada longa que não parece lenta.** Visto: as referências entram em 0,9 a 1,2 s, acima do teto das diretrizes. Calculei a curva do mckp.live: em `cubic-bezier(.16,1,.3,1)` (easeOutExpo em https://easings.net/), 75% do percurso se cumpre em 20% do tempo e 90% em um terço. Numa entrada de 0,9 s o deslocamento visível acaba em cerca de 0,3 s, e o resto é assentamento. Inferência: é a cauda que dá calma, e a mesma duração com `ease` (57% em um terço) pareceria arrastada.
- **Sem ultrapassar o alvo.** Carbon: «Avoid easing curves that are unnatural, distracting, or purely decorative.» Nenhuma diretriz lida recomenda quique. Nas quatro referências há um único `back.out(1.4)`, na audion.
- **Escalonar, pouco.** Fluent: «For most scenarios, a staggered animation is preferred», com intervalo curto, e «Keep the motion constrained to the element in focus» (https://fluent2.microsoft.design/motion). Heer e Robertson: «Group similar transitions», porque o que muda junto é lido como grupo.
- **O que fica parado.** Inferência das fontes acima: a moldura do slide (fundo, numeração, marca) e tudo que já estava na tela não se mexem quando um passo entra; só o elemento novo anima.
- **Só o que é barato.** web.dev: «restrict animations to `opacity` and `transform`» (https://web.dev/articles/animations-guide).

«Sugestão»: prototipar uma única curva de desaceleração sem ultrapassagem em duas durações, uma curta para o passo e uma longa para a entrada de palco, e deixar os valores para o olho.

## 3. O que as quatro referências fazem

| Site | Motor | Entrada padrão | Curva dominante | Movimento reduzido |
| --- | --- | --- | --- | --- |
| https://refined.framer.website/ | runtime do Framer | só opacidade 0,001 → 1 em 1 s, atraso 0,1 s; sem deslocamento nem escala | `cubic-bezier(.44,0,.56,1)`, tween, nenhum spring | o runtime consulta `matchMedia("(prefers-reduced-motion:reduce)")` |
| https://mckp.live/ | CSS puro e um `IntersectionObserver` que liga a classe `is-visible` | opacidade e `translateY(50px)` → 0 em 0,9 s; variantes `fade` e `scale` (de 0,97) | `cubic-bezier(.16,1,.3,1)` em quase tudo | zera as view transitions; `scroll-behavior:smooth` só sob `no-preference`; nenhuma regra cobre o `[data-reveal]` |
| https://www.deadwater.fr/ | GSAP 3.14.2 com ScrollTrigger, SplitText, DrawSVG e CustomEase; Lenis; swup | `y: 20` → 0 e alpha em 1,2 s, stagger 0,15 s; título por palavra mascarada, stagger 0,06 s | `power4.out`; default `CustomEase("0.175, 0.885, 0.32, 1")` com 0,618 s | nada no JS; um utilitário CSS `motion-reduce:transition-none` |
| https://www.audion.ai/ | Webflow, GSAP 3.12.5, Lenis, three.js r128 | palavras do título: `y: 24` → 0 em 1,2 s, stagger 0,1 s | `power3.out`; um `back.out(1.4)` nos cards | nenhuma ocorrência no HTML nem nos dois CSS |

- **Coreografia por atraso, não por efeito.** O mckp.live escalona com uma variável por elemento (`transition-delay:var(--d,0s)`), em passos de 0,05 a 0,15 s; a deadwater usa `stagger` de 0,04 a 0,15 s, e a audion, de 0,02 a 0,12 s.
- **Laço infinito é periférico.** No mckp.live, o shimmer de um esqueleto de carregamento e um brilho sob hover; na audion, o pulso de um gradiente e as partículas do herói. Nenhum mexe em texto.
- **Troca de página é fade ou corte.** A deadwater faz alpha 1 → 0 → 1 com 0,4 s por perna; o mckp.live anula as animações da view transition e deixa o estado antigo em `opacity: 0`.
- Inferência: a sobriedade do conjunto vem de curva sem quique, deslocamento curto e vocabulário pequeno, não de ausência de movimento. A deadwater e a audion também têm o que foge do alvo: intro de 1,4 s com escala, scroll suavizado e WebGL.

Fontes, lidas em 2026-11-27: o HTML de cada URL; `https://mckp.live/_astro/index.B6vbBtAX.css` e `Footer.DRWpzWFj.css`; `https://www.deadwater.fr/_astro/reveal.CvlqMm7S.js`, `home-intro.4rXTmXdZ.js`, `page-transitions.BtzqmNjB.js` e `gsap.ua1GgCIA.js`; scripts inline da audion.

## 4. Repertório: o que vale animar

| Movimento | O que as fontes mostram | Ressalva |
| --- | --- | --- |
| Entrada do slide | fade puro (refined) ou fade com subida de 16 a 50 px (mckp.live, deadwater, audion), escalonado | é o mais repetido do deck; pela regra da frequência, o mais discreto |
| Revelação por passo | segmenting de Mayer; no reveal.js o fragmento padrão é `fade-in`, e `fade-in-then-semi-out` rebaixa o passo anterior a 50% (https://revealjs.com/fragments/); no Slidev, opacidade em 100 ms | o passo é ritmo de informação, não efeito: continua existindo sob movimento reduzido |
| Traço que se desenha | a deadwater desenha um `path` de 0% a 100% em 1 s, `power4.inOut`; em CSS puro, `stroke-dasharray` e `stroke-dashoffset` com `pathLength` normalizando o comprimento (https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/pathLength) | Heer e Robertson preferiram fade a barra que cresce: «While such behaviors are engaging, we instead opted for a consistent presentation»; e sugerem separar em estágios a mudança de eixo da mudança de valor |
| Número que conta | a deadwater conta de 0 ao valor em 1,6 s, `power2.out`, `snap` em inteiro, uma vez; a audion troca um dígito deslizando 0,2 s para fora e 0,2 s para dentro; em CSS puro, `@property` com `syntax: '<integer>'` e `counter()` (https://css-tricks.com/animating-number-counters/) | counter só aceita inteiro, e um comentário da mesma página relata leitor de tela lendo o valor inicial |
| Transição entre slides | fade ou corte nas referências; Fluent pede fade rápido na navegação de topo em vez de «moving or sliding UI elements around on and off the screen»; o padrão do reveal.js é `slide` | continuidade de objeto vem abaixo |

- **Continuidade de objeto.** No Keynote, Magic Move cria «the effect of objects moving from their positions on one slide to new positions on the next slide», e o que não tem par faz fade (https://support.apple.com/guide/keynote/add-transitions-tanff5ae749e/mac). No reveal.js, Auto-Animate casa elementos por texto, `src` ou `data-id` (https://revealjs.com/auto-animate/). Na plataforma, `view-transition-name` faz o par: «Pairs of snapshots from the old and new state smoothly transition from their old position and size to their new location» (https://developer.chrome.com/docs/web-platform/view-transitions/same-document).
- Inferência: os cinco não pesam igual. Passo e continuidade têm evidência de compreensão; traço e contador têm só o uso nas referências, e é neles que coherence cobra justificativa slide a slide.

«Sugestão»: o protótipo mostrar os cinco movimentos lado a lado, cada um com a variante sem animação, para a escolha ser feita olhando.

## 5. O que denuncia exagero

- Curva que ultrapassa o alvo, quica ou é elástica (Carbon, seção 2).
- Rotação, 3D e zoom de tela cheia: Heer e Robertson põem rotação como mais difícil de acompanhar que translação e expansão; o reveal.js oferece `convex`, `concave` e `zoom` (https://revealjs.com/transitions/); a MDN lista «scaling or panning large objects» como gatilho vestibular.
- Um efeito diferente por elemento ou por slide: contraria «Use consistent semantic-syntactic mappings» de Heer e Robertson, e as referências ficam em uma a três formas.
- Laço infinito sobre conteúdo: o WCAG 2.2.2 exige pausar, parar ou esconder o que começa sozinho e dura mais de cinco segundos (https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html).
- Animação que faz esperar ou que trava a tecla (Apple, NN/g).
- Gráfico cujo estado intermediário sugere uma mudança de valor que não houve (Heer e Robertson, «avoiding uninformative animation»).
- Inferência: texto corrido animado palavra a palavra. As referências só fatiam o título grande, nunca o parágrafo.

## 6. Opções técnicas num arquivo único offline

| Opção | Cobre | Suporte (Chrome / Safari / Firefox) | Peso (min / gzip) | Licença |
| --- | --- | --- | --- | --- |
| CSS transitions e animations | entrada, passo, traço | universal | 0 | plataforma |
| `@starting-style`, `linear()`, `@property` | entrada sem JS, curva livre, contador inteiro | 117 / 17.5 / 129; 113 / 17.2 / 112; 85 / 16.4 / 128 | 0 | plataforma |
| Web Animations API | tudo acima com controle: `finish()`, `cancel()`, `reverse()`, `playbackRate`, promessa `finished` | `Element.animate` 36 / 13.1 / 48; `getAnimations` 84 / 13.1 / 75 | 0 | plataforma |
| View Transitions no mesmo documento | cross-fade e continuidade de objeto | 111 / 18 / 144 (Firefox em 2025-10); `types` 125 / 18.2 / 147 | 0 | plataforma |
| GSAP 3.15.1 | tudo, com timeline | o que roda JS | núcleo 73,4 / 28,4 kB; DrawSVG 2,2, SplitText 3,6, CustomEase 3,7, Flip 9,7 kB gzip | «Standard 'no charge' license», proprietária |
| Motion 14.14.0 | tudo; o `mini` anima com APIs nativas | idem | a doc declara mini 3,2 kb e hybrid 22 kb; o UMD completo mede 191,6 / 64,5 kB | MIT |
| anime.js 4.5.0 | tudo, com timeline | idem | 118,0 / 40,5 kB | MIT |
| countUp.js 2.10.1 | só o contador | idem | 7,1 / 2,3 kB | MIT |

Fontes: suporte em MDN browser-compat-data 8.1.11 (https://github.com/mdn/browser-compat-data), lido em 2026-11-27; peso medido nos arquivos de https://cdn.jsdelivr.net/npm/ com `gzip -9`; versão e licença em https://registry.npmjs.org/; https://motion.dev/docs/animate; https://gsap.com/community/standard-license/.

- **View Transitions.** O navegador fotografa o estado antigo, roda o callback que muda o DOM e anima entre as fotos; só uma transição roda por vez; o padrão é cross-fade de 0,25 s; onde a API falta, o padrão documentado é chamar a atualização direto (https://developer.chrome.com/docs/web-platform/view-transitions/same-document, https://www.w3.org/TR/css-view-transitions-1/). Se o documento está oculto, a transição é pulada (https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using).
- **Web Animations.** Para a MDN, «one of the most performant ways to animate on the Web» (https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API/Using_the_Web_Animations_API).
- **GSAP.** A licença cobre uso comercial e todos os plugins antes pagos, mas não é open source: a propriedade segue «the exclusive property of Webflow», e é proibido o uso em «tools that allow users to build visual animations without code» que concorram com o Webflow.
- **Fora do recorte.** Scroll-driven animations (`animation-timeline`: Chrome 115, Safari 26, Firefox 159) não se aplicam a slide paginado.

«Sugestão»: começar o protótipo sem biblioteca (CSS, Web Animations e View Transitions com corte como fallback) e só olhar para o GSAP se o protótipo pedir o que a plataforma não entrega.

## 7. O que o movimento reduzido exige

- **A definição.** `prefers-reduced-motion: reduce` sinaliza que a pessoa prefere uma interface que «removes, reduces, or replaces motion-based animations» (https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion). Suporte: Chrome 74, Firefox 63, Safari 10.1.
- **A norma.** WCAG 2.3.3, nível AAA: «Motion animation triggered by interaction can be disabled, unless the animation is essential». Mudança de cor ou de opacidade que não altera tamanho, forma ou posição percebidos fica fora da definição de motion animation (https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html).
- **Não é zero.** web.dev: minimizar «preferably to the point where all non-essential movement is removed» (https://web.dev/articles/prefers-reduced-motion). Chrome: «a preference for 'reduced motion' doesn't mean the user wants no motion».
- **O padrão de escrita.** web.dev recomenda opt-in: a animação só existe sob `no-preference`. Em JS é preciso `matchMedia` e ouvir o evento `change`.
- **Quem liga.** No Windows 11, Settings > Accessibility > Visual Effects > Animation Effects (MDN). Inferência: quem decide é a máquina que projeta; se ela estiver com animações desligadas, o deck inteiro sai na variante reduzida.
- Inferência para o deck: deslocamento e escala viram fade ou corte; o traço aparece inteiro; o contador mostra o número final; a troca de slide vira corte; a revelação por passo continua.

«Sugestão»: o estado final ser o estilo base e a animação um acréscimo sob `no-preference`; o mesmo desenho serve à impressão, à captura estática e à falha de JS.

## O que ficou sem resposta

- **View Transitions em `file://`.** Não testei se `document.startViewTransition` roda num arquivo aberto do disco: abrir navegador estava fora do combinado. Pede um protótipo aberto nos três motores.
- **Escala de projeção e compartilhamento de tela.** As durações vêm de literatura de interface em tela próxima; não achei medição em sala nem em tela compartilhada por videochamada.
- **Evidência própria de slide.** Heer e Robertson mediram gráficos estatísticos; Mayer, lições narradas. Nenhuma fonte lida mede movimento em apresentação ao vivo.
- **Prosa do Material 3.** O site só renderiza com JS; li os tokens no repositório, não a orientação de uso.
- **GSAP embutido.** A licença não diz se o arquivo pode viajar dentro de um HTML entregue, nem se uma skill que gera decks é «tool» proibida. Só o licenciante responde.
- **Motion `mini` como arquivo solto.** Os 3,2 kb são declaração da doc, que só mostra import de pacote; não medi um build avulso embutível.
- **Framer sob movimento reduzido.** Vi a consulta à preferência, não o que o runtime faz com ela; o bundle principal do refined não foi inspecionado.
- **Amostra.** A busca no A1 Gallery por «dark minimal animated» devolveu a própria deadwater; a varredura rasa de mais quatro sites não rendeu dado comparável.
