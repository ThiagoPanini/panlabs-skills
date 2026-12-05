// The proof of the line-breaks ruler (#327): how large text breaks into lines is a hint that
// names the slide, the block and the kind, and the check still exits 0.
//
// One plant per kind the ruler draws, each a well-formed slide: an orphan word alone on the
// last line of a paragraph, a closing wrapped into three lines, a number parted from what it
// counts, a dash glued between two words, a capital label broken by hand mid-phrase, and two
// closings whose line ends in a preposition and in a possessive.
//
// Four plants sit just inside the line and the ruler must leave them alone: an orphan in
// small text (the approved slides carry thirty-odd, all under 24 px), a capital label whose
// two lines are two facts (cold run C4 slide 01, a false alarm of the prototype), a capital
// label that wraps by itself (kit example 43, the owner's reference), and a cover broken by
// hand after an article, as the approved one is. approvedClean holds the same line from the
// other side: the 58 approved slides list nothing.
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, quietCase, withSlide, slideOf, limit } = require('../hint_driver.cjs');

const ORPHAN_SIZE = limit('line-breaks', 'ORPHAN_SIZE');
const DISPLAY_SIZE = limit('line-breaks', 'DISPLAY_SIZE');

// A slide with no title: one block of large text in the middle of the stage, as a closing,
// a statement or a quote is composed.
const bare = (block) => `<section class="slide" data-head="Plantado">\n<div class="body bare center">${block}</div>\n<aside class="notes">Fala de teste.</aside>\n</section>`;
const paragraph = (width, text, size = 24) => slideOf({ title: 'Um parágrafo plantado.', body: `<div class="body"><p class="p-${size}" style="width:${width}px">${text}</p></div>` });

const PRAISE = 'Para 85% dos líderes, o híbrido tornou difícil confiar que as pessoas estão produzindo.';
const CLOSE = '<p class="t-close">Remoto que funciona. <span class="tone-2" style="display:block">O que o seu time combina, e quem decide, nesta semana?</span></p>';

conclude('line-breaks', [
  ...rulerCase({
    ruler: 'line-breaks',
    output: 'hints',
    defect: `slide 2 leaves one word alone on the last line of a ${ORPHAN_SIZE} px paragraph`,
    plant: (source) => withSlide(source, 2, paragraph(420, PRAISE, ORPHAN_SIZE)),
    expect: { slide: 2, measure: /^orphan: .*"produzindo\."/ },
  }),
  ...rulerCase({
    ruler: 'line-breaks',
    output: 'hints',
    defect: 'slide 2 wraps a closing into three lines in a row',
    plant: (source) => withSlide(source, 2, bare(CLOSE)),
    expect: { slide: 2, measure: /^long: 3 lines/ },
  }),
  ...rulerCase({
    ruler: 'line-breaks',
    output: 'hints',
    defect: 'slide 2 parts the number 40 from its unit at the end of a line',
    plant: (source) => withSlide(source, 2, bare('<p class="t-statement" style="max-width:1000px">A rede pública precisa seguir uma frota de 40 unidades por mês.</p>')),
    expect: { slide: 2, measure: /^number: "40" ends line \d/ },
  }),
  ...rulerCase({
    ruler: 'line-breaks',
    output: 'hints',
    defect: 'slide 2 glues a dash between two words of a statement',
    plant: (source) => withSlide(source, 2, bare('<p class="t-statement" style="max-width:1100px">A linha Viena–Roma abre em março.</p>')),
    expect: { slide: 2, measure: /^dash: "Viena–Roma"/ },
  }),
  ...rulerCase({
    ruler: 'line-breaks',
    output: 'hints',
    defect: 'slide 2 breaks a capital label by hand in the middle of a list',
    plant: (source) => withSlide(source, 2, slideOf({
      title: 'Um rótulo quebrado.',
      body: '<div class="body"><p class="kicker" style="text-align:right">Medições de IBGE, Microsoft,<br>Nature e NBER</p></div>',
    })),
    expect: { slide: 2, measure: /^caps: .*broken by hand after "Microsoft,"/ },
  }),
  ...rulerCase({
    ruler: 'line-breaks',
    output: 'hints',
    defect: 'slide 2 ends a line of a closing on the preposition "com"',
    plant: (source) => withSlide(source, 2, bare('<p class="t-close">Pergunte com<br>quem ele está.</p>')),
    expect: { slide: 2, measure: /^phrase: "com" ends line 1 .* at 112 px/ },
  }),
  ...rulerCase({
    ruler: 'line-breaks',
    output: 'hints',
    defect: 'slide 2 ends a line of a closing on the possessive "sua"',
    plant: (source) => withSlide(source, 2, bare('<p class="t-close">Quanto custa a sua<br>primeira linha?</p>')),
    expect: { slide: 2, measure: /^phrase: "sua" ends line 1 .* at 112 px/ },
  }),
  ...quietCase({
    ruler: 'line-breaks',
    defect: `slide 2 leaves one word alone on the last line of a ${ORPHAN_SIZE - 4} px paragraph, under the line`,
    plant: (source) => withSlide(source, 2, paragraph(420, 'Para 85% dos líderes, o híbrido tornou difícil confiar que as pessoas estão produzindo bem.', ORPHAN_SIZE - 4)),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'line-breaks',
    defect: 'slide 2 sets a capital label in two lines that are two facts, parted by a <br> after no comma',
    plant: (source) => withSlide(source, 2, slideOf({
      title: 'Um rótulo de dois dados.',
      body: '<div class="body"><p class="kicker" style="text-align:right">Turma de jornalistas recém-contratados<br>15 minutos</p></div>',
    })),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'line-breaks',
    defect: 'slide 2 sets a capital label that wraps by itself in a narrow column, as the kit example 43 does',
    plant: (source) => withSlide(source, 2, slideOf({
      title: 'Um rótulo que quebra sozinho.',
      body: '<div class="body"><p class="label-caps" style="width:200px">Medições de IBGE, Microsoft, Nature e NBER</p></div>',
    })),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'line-breaks',
    defect: `slide 2 breaks a cover title by hand after "da", at a size from ${DISPLAY_SIZE} px, as the approved cover «Fora da / janela.» does`,
    plant: (source) => withSlide(source, 2, bare('<h1 class="t-cover" style="margin:0">Fora da<br>janela.</h1>')),
    slide: 2,
  }),
  ...approvedClean('line-breaks'),
]);
