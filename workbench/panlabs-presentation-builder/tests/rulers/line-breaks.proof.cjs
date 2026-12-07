// The proof of the line-breaks ruler (#327): how large text breaks into lines is a hint that
// names the slide, the block and the kind, and the check still exits 0.
//
// One plant per kind the ruler draws, each a well-formed slide: an orphan word alone on the
// last line of a paragraph, of a .t-26 title (23 px under the scale of #336) and of a block at
// ORPHAN_SIZE, a closing wrapped into three lines, a statement past what the kit says it
// holds, a number parted from what it counts, a dash glued between two words at DASH_SIZE and
// in a .t-34 title (31 px), a capital label broken by hand mid-phrase, and two closings whose
// line ends in a preposition and in a possessive.
//
// The statement is the kit's (kit/KIT.md, «Quanto texto cabe na afirmação»): six lines with no
// foot, five over the two-column foot. A statement of five and of six lines with no foot, and
// of five over a foot, is quiet; of seven with no foot, in the two tones the kit asks of a
// statement (three lines in the first sentence, four in the second block), and of six over a
// foot, the ruler points. The last two are set at 84 px, the ruler's own floor: at the kit's
// 92 px a statement past the limit also fails body-overflow, and a hint's plant must exit 0.
//
// Several plants sit just inside the line and the ruler must leave them alone: an orphan in
// small text (the approved slides carry thirty-odd, all under 21 px), a dash one pixel under
// DASH_SIZE, a capital label whose two lines are two facts (cold run C4 slide 01, a false
// alarm of the prototype), a capital label that wraps by itself (kit example 43, the owner's
// reference), and a cover broken by hand after an article, as the approved one is.
// approvedClean holds the same line from the other side: the 58 approved slides list nothing.
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, quietCase, withSlide, slideOf, limit } = require('../hint_driver.cjs');

const ORPHAN_SIZE = limit('line-breaks', 'ORPHAN_SIZE');
const DASH_SIZE = limit('line-breaks', 'DASH_SIZE');
const DISPLAY_SIZE = limit('line-breaks', 'DISPLAY_SIZE');
const STATEMENT_LINES = limit('line-breaks', 'STATEMENT_LINES');
const STATEMENT_LINES_UNDER_FOOT = limit('line-breaks', 'STATEMENT_LINES_UNDER_FOOT');

// A slide with no title: one block of large text in the middle of the stage, as a closing,
// a statement or a quote is composed.
const bare = (block) => `<section class="slide" data-head="Plantado">\n<div class="body bare center">${block}</div>\n<aside class="notes">Fala de teste.</aside>\n</section>`;
// A block that is as wide as its first chunk: the words before the last one are tied with
// no-break spaces, and `width:min-content` makes the chunk the width of the block, so the
// last word lands alone on the second line whatever the font paints. A class sets the size
// of a role, an inline font-size (size) the size of a limit.
const lonely = (chunk, last, { cls = '', size } = {}) => slideOf({
  title: 'Uma palavra sozinha.',
  body: `<div class="body"><p${cls ? ` class="${cls}"` : ''} style="width:min-content${size ? `;font-size:${size}px` : ''}">${chunk.replace(/ /g, '&nbsp;')} ${last}</p></div>`,
});

const PRAISE = ['Para 85% dos líderes, o híbrido', 'produzindo.'];
// A statement of `count` lines. Each line is a chunk of words tied with no-break spaces, and
// `width:min-content` makes the widest chunk the width of the block, so every chunk is a line of
// its own, wrapped by the browser (the way a statement really breaks) and the same whatever the
// font paints: two chunks never fit side by side. `second` is how many of them sit in the second
// block of a two-tone statement (kit example 08), `size` an inline size, `foot` the two-column
// foot of that example.
const LINES = ['Primeiro ponto aqui', 'Segundo ponto aqui', 'Terceiro ponto aqui', 'Quarto ponto aqui', 'Quinto ponto aqui', 'Sexto ponto aqui', 'Sétimo ponto aqui'];
const chunks = (lines) => lines.map((line) => line.replace(/ /g, '&nbsp;')).join(' ');
const FOOT = '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid var(--rule)">\n'
  + '<div style="padding:18px 32px 0 0"><span class="mono mute" style="font-size:14px">A história pede</span></div>\n'
  + '<div style="padding:18px 0 0 32px;border-left:1px solid var(--rule)"><span class="mono mute" style="font-size:14px">E depois pede</span></div>\n</div>';
const statement = (count, { size, foot = false, second = 0 } = {}) => {
  const first = chunks(LINES.slice(0, count - second));
  const rest = second ? `<span class="tone-2" style="display:block">${chunks(LINES.slice(count - second, count))}</span>` : '';
  return `<section class="slide" data-head="Plantado">\n<div class="body bare" style="display:flex;align-items:center">\n`
    + `<p class="t-statement" style="margin:0;width:min-content${size ? `;font-size:${size}px` : ''}">${first}${rest}</p>\n</div>\n`
    + `${foot ? `${FOOT}\n` : ''}<aside class="notes">Fala de teste.</aside>\n</section>`;
};
const CLOSE = '<p class="t-close">Remoto que funciona. <span class="tone-2" style="display:block">O que o seu time combina, e quem decide, nesta semana?</span></p>';

conclude('line-breaks', [
  ...rulerCase({
    ruler: 'line-breaks',
    output: 'hints',
    defect: `slide 2 leaves one word alone on the last line of a ${ORPHAN_SIZE} px paragraph`,
    plant: (source) => withSlide(source, 2, lonely(...PRAISE, { size: ORPHAN_SIZE })),
    expect: { slide: 2, measure: /^orphan: .*"produzindo\."/ },
  }),
  ...rulerCase({
    ruler: 'line-breaks',
    output: 'hints',
    defect: 'slide 2 leaves one word alone on the last line of a .t-26 title, the role the ruler meant at 24 px before the scale of #336 and paints 23 px now',
    plant: (source) => withSlide(source, 2, lonely(...PRAISE, { cls: 't-26' })),
    expect: { slide: 2, measure: /^orphan: .*"produzindo\." at 23 px/ },
  }),
  ...rulerCase({
    ruler: 'line-breaks',
    output: 'hints',
    defect: 'slide 2 wraps a closing into three lines in a row',
    plant: (source) => withSlide(source, 2, bare(CLOSE)),
    expect: { slide: 2, measure: /^long: 3 lines wrapped/ },
  }),
  ...rulerCase({
    ruler: 'line-breaks',
    output: 'hints',
    defect: `slide 2 sets a two-tone statement of ${STATEMENT_LINES + 1} lines (three in the first sentence, four in the second block) with no foot, one over what the kit says it holds`,
    plant: (source) => withSlide(source, 2, statement(STATEMENT_LINES + 1, { size: 84, second: 4 })),
    expect: { slide: 2, measure: new RegExp(`^long: ${STATEMENT_LINES + 1} lines in one statement at 84 px, with no foot \\(limit ${STATEMENT_LINES}:`) },
  }),
  ...rulerCase({
    ruler: 'line-breaks',
    output: 'hints',
    defect: `slide 2 sets a statement of ${STATEMENT_LINES_UNDER_FOOT + 1} lines over the two-column foot, one over what the kit says it holds there`,
    plant: (source) => withSlide(source, 2, statement(STATEMENT_LINES_UNDER_FOOT + 1, { size: 84, foot: true })),
    expect: { slide: 2, measure: new RegExp(`^long: ${STATEMENT_LINES_UNDER_FOOT + 1} lines in one statement at 84 px, with a foot under it \\(limit ${STATEMENT_LINES_UNDER_FOOT}:`) },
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
    defect: 'slide 2 glues a dash between two words of a .t-34 title, the role the ruler meant at 34 px before the scale of #336 and paints 31 px now',
    plant: (source) => withSlide(source, 2, slideOf({
      title: 'Um travessão colado.',
      body: '<div class="body"><p class="t-34" style="margin:0">A linha Viena–Roma abre em março.</p></div>',
    })),
    expect: { slide: 2, measure: /^dash: "Viena–Roma" .* at 31 px/ },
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
    defect: `slide 2 leaves one word alone on the last line of a ${ORPHAN_SIZE - 1} px paragraph, under the line`,
    plant: (source) => withSlide(source, 2, lonely(...PRAISE, { size: ORPHAN_SIZE - 1 })),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'line-breaks',
    defect: `slide 2 glues a dash between two words of a ${DASH_SIZE - 1} px paragraph, under the line`,
    plant: (source) => withSlide(source, 2, slideOf({
      title: 'Um travessão pequeno.',
      body: `<div class="body"><p style="margin:0;font-size:${DASH_SIZE - 1}px">A linha Viena–Roma abre em março.</p></div>`,
    })),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'line-breaks',
    defect: `slide 2 sets a statement of ${STATEMENT_LINES - 1} lines with no foot, as the kit says it holds`,
    plant: (source) => withSlide(source, 2, statement(STATEMENT_LINES - 1)),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'line-breaks',
    defect: `slide 2 sets a statement of ${STATEMENT_LINES} lines with no foot, the most the kit says it holds`,
    plant: (source) => withSlide(source, 2, statement(STATEMENT_LINES)),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'line-breaks',
    defect: `slide 2 sets a statement of ${STATEMENT_LINES_UNDER_FOOT} lines over the two-column foot, the most the kit says it holds there`,
    plant: (source) => withSlide(source, 2, statement(STATEMENT_LINES_UNDER_FOOT, { foot: true })),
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
