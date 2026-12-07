// The proof of the title-one-line ruler (#285, #314): the title and the subtitle each fit one
// line, in their own box, so either one that breaks onto a second line or runs past the
// box the composition gave it is a failure that names the slide and which of the two.
//
// Plants: slide 2's title broken onto a second line by hand, slide 3's title run past the
// content width (the kit sets both nowrap, so a long one never breaks, it overflows), a
// subtitle on slide 4 that runs past it too -- and the three the deep review found (#314):
// a title (or a subtitle) in a column of 540 px, far under the 1153 px of the content area
// and still running into the panel beside it; a title shrunk to 26 px with the wrap
// released, two lines of 57 px that the old height limit of 60 let through; and the same
// two lines under an h2 that forgot its class. The quiet plants are the ones on the line's
// own side: a short title in that same column, which fits it, and the 26 px title cut to
// one line. The clean the ruler is calibrated on is the 58 approved slides.
//
// The header strip is the third thing it holds (#335): a data-head of 146 characters broke the
// strip into two lines and dropped the counter and the title, and nothing said so; with the kit's
// strip set nowrap the label runs past the strip instead, and either way the ruler fails it,
// naming the strip. The quiet plant is a label of 64 characters, which fits beside the counter.
//
// Two more from the review of the code (#271): a unit set small beside the title, in one line
// (`Receita por região <span>R$ mi</span>` -- its top sits 30 px under the 44 px letter's on the
// same baseline, and the count took that for a second line), which the ruler leaves alone and
// still fails when the small piece really is on a second line; and a statement slide whose
// phrase is an h2 with a display role (`t-statement`), on four lines by design, which is not a
// title that forgot its class.
const { rulerCase, conclude, plantInSlide } = require('../proof_driver.cjs');
const { approvedClean, quietCase, withSlide, slideOf } = require('../hint_driver.cjs');

// Rewrites the n-th <section class="slide"> of a deck source with `edit`.
function editSlide(source, n, edit) {
  let seen = 0;
  const at = source.replace(/<section class="slide[^"]*"[^>]*>[\s\S]*?<\/section>/g, (slide) => {
    seen += 1;
    return seen === n ? edit(slide) : slide;
  });
  if (seen < n) throw new Error(`the source has ${seen} slide(s), none numbered ${n} to plant in`);
  return at;
}

const LONG = 'Um título que não cabe numa linha só, porque fala de tudo o que o slide mostra e mais';

// A title (or a subtitle) in a column of 540 px, a panel beside it: the composition gave it
// 540 px, and what the old ruler asked was whether it passed 1153.
const column = (head, tail = '') => '<section class="slide" data-head="Coluna">\n'
  + `<div class="body row" style="margin-top:26px"><div style="width:540px;flex:none">${head}${tail}</div><div class="panel fill"></div></div>\n`
  + '<aside class="notes">Fala de teste.</aside>\n</section>';

// A header label, written by hand in data-head, that the strip cannot hold beside its counter.
const LONG_HEAD = '03 · O kit · Diagramas regulares e irregulares, com os nós, as zonas, as ligações, os rótulos de ligação e o desenho inteiro de cada um';
const FITTING_HEAD = '03 · O kit · Diagramas regulares, irregulares e as ligações dele';
const withHead = (source, n, head) => editSlide(source, n, (slide) => slide.replace(/data-head="[^"]*"/, `data-head="${head}"`));

// The slide of a statement: no .title, the phrase is the slide, set by hand in an h2 with the kit's role.
const STATEMENT = 'O deck deixa de ser uma coleção de slides e passa a ser uma resposta, uma pergunta de cada vez.';
const STATEMENT_SLIDE = '<section class="slide" data-head="Plantado">\n'
  + `<div class="body bare center"><h2 class="t-statement" style="margin:0;max-width:1120px">${STATEMENT}</h2></div>\n`
  + '<aside class="notes">Fala de teste.</aside>\n</section>';

const CARDS = '<div class="body grid cols-3"><div class="card"><span class="t-34">Um</span><span class="p-17 mute">primeiro card</span></div><div class="card"><span class="t-34">Dois</span><span class="p-17 mute">segundo card</span></div><div class="card"><span class="t-34">Três</span><span class="p-17 mute">terceiro card</span></div></div>';

const NARROW = 'Título dentro de uma coluna estreita.';
const SHORT = 'Numa coluna.';

const failures = [
  ...rulerCase({
    ruler: 'title-one-line',
    output: 'failures',
    defect: "slide 2's title breaks onto a second line",
    plant: (source) => editSlide(source, 2, (slide) => slide.replace(/(<h2 class="title">)([^<]*)(<\/h2>)/, '$1Grade<br>de cards.$3')),
    expect: { slide: 2, measure: /^title is on 2 lines, more than one \(\d+ px tall\)$/ },
  }),
  ...rulerCase({
    ruler: 'title-one-line',
    output: 'failures',
    defect: "slide 3's title runs past the content width",
    plant: (source) => editSlide(source, 3, (slide) => slide.replace(/(<h2 class="title">)([^<]*)(<\/h2>)/, `$1${LONG}$3`)),
    expect: { slide: 3, measure: /title is \d+ px wide, past its own box of \d+ px/ },
  }),
  ...rulerCase({
    ruler: 'title-one-line',
    output: 'failures',
    defect: 'a subtitle on slide 4 runs past the content width',
    plant: (source) => plantInSlide(source, 4, `<p class="subtitle">${LONG}, e ainda tudo o que ele deixa de fora por falta de espaço no quadro</p>`),
    expect: { slide: 4, measure: /subtitle is \d+ px wide, past its own box of \d+ px/ },
  }),
  ...rulerCase({
    ruler: 'title-one-line',
    output: 'failures',
    defect: 'slide 2 sets its title in a column of 540 px, 685 px of title: it runs 100 px onto the panel and 468 px under the old limit',
    plant: (source) => withSlide(source, 2, column(`<h2 class="title">${NARROW}</h2>`, '<p class="p-22 mute" style="margin-top:24px">O texto da coluna da esquerda.</p>')),
    expect: { slide: 2, measure: /^title is \d+ px wide, past its own box of 540 px by \d+ px$/ },
  }),
  ...rulerCase({
    ruler: 'title-one-line',
    output: 'failures',
    defect: 'slide 3 sets its subtitle in a column of 540 px, and it runs onto the panel',
    plant: (source) => withSlide(source, 3, column('<h2 class="title">Um título.</h2>', '<p class="subtitle">Um subtítulo que passa dos quinhentos e quarenta px da coluna dele e cai no painel.</p>')),
    expect: { slide: 3, measure: /^subtitle is \d+ px wide, past its own box of 540 px by \d+ px$/ },
  }),
  ...rulerCase({
    ruler: 'title-one-line',
    output: 'failures',
    defect: 'slide 1 shrinks its title to 26 px and releases the wrap: two lines of 57 px, under the old limit of 60',
    plant: (source) => withSlide(source, 1, slideOf({
      title: LONG,
      subtitle: null,
      body: '<div class="body grid cols-3"><div class="card"><span class="t-34">Um</span><span class="p-17 mute">primeiro card</span></div><div class="card"><span class="t-34">Dois</span><span class="p-17 mute">segundo card</span></div><div class="card"><span class="t-34">Três</span><span class="p-17 mute">terceiro card</span></div></div>',
    }).replace('<h2 class="title">', '<h2 class="title" style="font-size:26px;white-space:normal;width:560px">')),
    expect: { slide: 1, measure: /^title is on 2 lines, more than one \(\d+ px tall\)$/ },
  }),
  ...rulerCase({
    ruler: 'title-one-line',
    output: 'failures',
    defect: 'slide 2 puts its title in an h2 that forgot its class, and the title wraps onto two lines',
    plant: (source) => withSlide(source, 2, slideOf({
      title: LONG,
      subtitle: null,
      body: '<div class="body grid cols-3"><div class="card"><span class="t-34">Um</span><span class="p-17 mute">primeiro card</span></div><div class="card"><span class="t-34">Dois</span><span class="p-17 mute">segundo card</span></div><div class="card"><span class="t-34">Três</span><span class="p-17 mute">terceiro card</span></div></div>',
    }).replace('<h2 class="title">', '<h2 style="width:560px">')),
    expect: { slide: 2, measure: /^title is on 2 lines, more than one \(\d+ px tall\)$/ },
  }),
  ...rulerCase({
    ruler: 'title-one-line',
    output: 'failures',
    defect: 'slide 2 writes a data-head of 135 characters: the strip cannot hold it beside the counter',
    plant: (source) => withHead(source, 2, LONG_HEAD),
    expect: { slide: 2, measure: /^header strip is \d+ px wide, past its own box of 1152 px by \d+ px$/ },
  }),
  ...rulerCase({
    ruler: 'title-one-line',
    output: 'failures',
    defect: 'slide 2 sets a small unit on a second line of its own, under the title',
    plant: (source) => withSlide(source, 2, slideOf({ title: 'Receita por região<br><span style="font-size:13px">R$ mi</span>', subtitle: null, body: CARDS })),
    expect: { slide: 2, measure: /^title is on 2 lines, more than one \(\d+ px tall\)$/ },
  }),
  ...quietCase({
    ruler: 'title-one-line',
    defect: 'a title in one line with a unit set small beside it (13 px, on the same baseline): the small piece sits lower in the line, it is not a second line',
    plant: (source) => withSlide(source, 2, slideOf({ title: 'Receita por região <span style="font-size:13px;font-weight:400">R$ mi</span>', subtitle: null, body: CARDS })),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'title-one-line',
    defect: 'a statement slide whose phrase is an h2.t-statement, on four lines by design: no .title, and the display role says it is not the title that forgot its class',
    plant: (source) => withSlide(source, 2, STATEMENT_SLIDE),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'title-one-line',
    defect: 'a data-head of 64 characters, which fits the strip beside the counter',
    plant: (source) => withHead(source, 2, FITTING_HEAD),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'title-one-line',
    defect: 'a short title in the column of 540 px, which fits it: the box is the room the composition gave it',
    plant: (source) => withSlide(source, 2, column(`<h2 class="title">${SHORT}</h2>`, '<p class="p-22 mute" style="margin-top:24px">O texto da coluna da esquerda.</p>')),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'title-one-line',
    defect: 'a title at 26 px that fits one line in a box of its own: the size is not what the ruler judges, the lines are',
    plant: (source) => withSlide(source, 1, slideOf({
      title: 'Um título curto em letra menor.',
      subtitle: null,
      body: '<div class="body grid cols-3"><div class="card"><span class="t-34">Um</span><span class="p-17 mute">primeiro card</span></div><div class="card"><span class="t-34">Dois</span><span class="p-17 mute">segundo card</span></div><div class="card"><span class="t-34">Três</span><span class="p-17 mute">terceiro card</span></div></div>',
    }).replace('<h2 class="title">', '<h2 class="title" style="font-size:26px">')),
    slide: 1,
  }),
  ...approvedClean('title-one-line'),
];
conclude('title-one-line', failures);
