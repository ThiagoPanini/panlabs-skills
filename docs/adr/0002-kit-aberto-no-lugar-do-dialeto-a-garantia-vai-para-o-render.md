# Kit aberto no lugar do dialeto, e a garantia vai para o render

A `panlabs-presentation-builder` deixa de ter dialeto e compilador. O modelo escreve HTML comum sobre um kit visual aberto, um montador junta tudo no arquivo único sem validar vocabulário nem recusar marcação, e o que protege o deck passa a ser medido depois, no navegador: uma checagem de render com duas saídas, e uma auto-revisão em que a skill olha o próprio deck antes de entregar.

A skill antiga vai para `archive/panlabs-presentation-builder-old/`, fora de `skills/`, e fica só como consulta. A nova nasce do zero e nunca aponta para ela.

Decidido em [A arquitetura: o que se reaproveita da skill atual e o que se reescreve](https://github.com/ThiagoPanini/panlabs-skills/issues/265), sob o mapa [panlabs-presentation-builder, o recomeço](https://github.com/ThiagoPanini/panlabs-skills/issues/254). A construção segue a [spec do recomeço](https://github.com/ThiagoPanini/panlabs-skills/issues/271).

## O que havia, e por que não chegava

Na skill antiga o modelo escrevia a fonte do deck num dialeto restrito de HTML. Um compilador desenhava o palco, embutia o tema e recusava o que estivesse fora do vocabulário. A garantia era por construção: um deck fora do catálogo não compilava.

O preço apareceu quando o dono aprovou, na tela, um deck que essa skill não consegue produzir. A meta-apresentação de 46 slides, desenhada à mão no Claude Design, não tem nenhuma classe CSS e nenhum token: são 1.310 atributos `style`, 499 deles distintos, e só o casco do slide se repete. O que ele aprovou é composição livre, slide a slide. A skill antiga oferecia 18 padrões de layout, cada um um bloco de CSS no palco, e um tema que só trocava cor, fonte e raio.

Medido na árvore no dia da decisão: 11.062 linhas de código, das quais 6.042 existem para o dialeto (a auditoria estática, o catálogo, o storyboard, o esqueleto, o modo artigo e a leitura da fonte no dialeto). E toda régua reprovava, inclusive as de composição, como o piso de tamanho de letra e a ocupação mínima da área. Foi essa combinação, vocabulário fechado com medida de composição que reprova, que podou o resultado.

Nas palavras do dono: «A skill atual ajudou, mas do jeito que está construída, não irá alcançar o resultado esperado aprovado aqui».

## A decisão

- **O modelo compõe.** Ele escreve HTML comum, usa as peças do kit e desenha livremente a área de conteúdo. Estilo inline continua permitido para a geometria do que é único. Nada recusa marcação.
- **O kit é aberto.** São os tokens, o casco do slide, os papéis de texto, as peças que se repetem e os slides aprovados como exemplos para copiar e adaptar. Uma aparência só, sem mecanismo de temas.
- **O montador só monta.** Embute as fontes, o CSS do kit, os ícones usados e o runtime do palco, e grava o arquivo único. O que ele não consegue fazer vira aviso e fica à vista no slide.
- **Gráfico é a exceção fechada.** O modelo declara dado, forma e destaque, e código desenha o SVG. Nove dos onze gráficos do deck aprovado tinham coordenada digitada à mão, com erro de até 0,7 px, e nada no fluxo conferia a aritmética. Aqui o vocabulário fechado compra uma garantia que o olho não dá.
- **A garantia vai para o render.** A checagem de render mede o deck montado no navegador e tem duas saídas. A reprovação impede a entrega do slide e vale só para o que está quebrado em qualquer composição, mais texto sobre texto e colisão em diagrama, por decisão do dono. O indício só aponta, e quem julga é a auto-revisão. Medida de composição nunca reprova.
- **Uma régua só entra se os slides aprovados passarem limpos por ela** e um defeito plantado a fizer acusar. É a trava contra a checagem voltar a podar.

## As alternativas que perderam

**Manter o dialeto e alargar o vocabulário.** Levar os 21 modelos de slide, os 14 diagramas e as 10 formas de gráfico para dentro do compilador, como padrões novos. Cada modelo viraria um padrão, um conjunto de regras de auditoria e uma entrada de catálogo, e a composição única de um assunto continuaria impossível. O deck aprovado tem 499 conjuntos de estilo distintos; nenhum catálogo fechado os alcança sem virar HTML de novo. E enxugar as linhas da skill era desejo do dono.

**Construir a nova ao lado da antiga e trocar no fim.** Foi a recomendação da sessão, para que houvesse sempre uma skill instalada. O dono preferiu «renomear a skill antiga para -old e manter apenas como consulta» e começar a nova «com tudo zerado». O custo aceito: do movimento de terra até a nova ficar pronta, não há skill de apresentação instalada.

**Biblioteca de gráfico em runtime.** Treze foram medidas, de 51 kB a 4,8 MB, contra um deck inteiro de cerca de 109 kB. O SVG desenhado na montagem não pesa biblioteca nenhuma e mantém o arquivo único offline.

## O que a prova mediu antes de a decisão valer

A arquitetura foi exercida antes da spec, em [O deck de prova: um assunto novo, composto sobre o kit, em arquivo único](https://github.com/ThiagoPanini/panlabs-skills/issues/269).

- Uma sessão de contexto limpo, com um pedido de três linhas e o rascunho do kit, sem especificação por slide, compôs 12 slides de assunto novo em uma montagem e dois passes de correção. O dono aprovou o deck como saiu, e deu a régua do destino: «se a skill tiver condições de criar decks semelhantes em arquivos HTMLs auto contidos, estarei bastante satisfeito com o resultado».
- O deck aprovado, portado para o kit e remontado em arquivo único, tem 40 dos 46 slides sem nenhum pixel diferente da captura aprovada.
- Composto sobre o kit, um slide leva 5 atributos `style` em média, contra 28 no deck desenhado à mão, e nenhum literal de cor.
- **A checagem de render não pegou nenhum defeito real.** Os onze defeitos de composição foram pegos olhando a folha de contato, e um número sem origem numa fala escapou da máquina e do olho, e só apareceu na leitura das falas.

O último ponto é o que esta decisão custa, e está em [A checagem de render e a auto-revisão: o que cada uma mede, e os tetos](https://github.com/ThiagoPanini/panlabs-skills/issues/270): a máquina segura o que está quebrado, e a qualidade da composição depende de a skill olhar e ler o que fez.

## Consequences

- **Acaba a garantia por construção.** Um deck quebrado passa a ser possível, e tem de ser pego depois de montado. Uma sessão que pule a auto-revisão entrega defeito que a checagem não vê.
- **A garantia precisa de navegador.** Sem um na máquina, a skill entrega o deck declarando que ele não foi renderizado nem revisto.
- **Sobreposição proposital deixa de existir como recurso de composição**, porque texto sobre texto reprova. Foi dito ao dono antes de ele decidir.
- **Reverter é caro.** A skill antiga fica arquivada, sem manutenção, e a fonte de um deck novo é HTML livre que compilador nenhum aceitaria.
- **O kit cresce pelo uso.** Uma peça que um deck pedir e o kit não tiver entra sem passar por catálogo fechado. O que impede a deriva é a régua de entrada e a comparação com os slides aprovados.
- **Saem com o dialeto** os temas, a maquinaria de procedência, o storyboard, o esqueleto e o modo artigo.
- **O portão de estrutura do repositório não muda.** Ele mede a embalagem de uma skill, como decidiu o [ADR 0001](0001-estrutura-vira-portao-o-merge-continua-na-mao.md), e não alcança deck nem kit. «Portão» continua sendo o nome do que mede o repositório; dentro da skill há a checagem de render, que é a checagem de invocação dela, e a auto-revisão.

## Quando este ADR se reabre

A decisão se apoia numa medida só: um deck, um assunto, uma sessão. O gatilho abaixo é proposta da sessão que escreveu este documento, e o dono não o discutiu.

Ele se reabre se a skill nova passar a entregar o que a antiga entregava: decks que o dono reprova pelo visual depois de a checagem e a auto-revisão terem passado. Um deck reprovado é ajuste de kit ou de doutrina. Decks reprovados em sequência, pelo mesmo tipo de defeito, dizem que a composição livre não se sustenta sem vocabulário, e aí a pergunta deste ADR volta: o que mais, além do gráfico, deveria ser declarado em vez de composto.
