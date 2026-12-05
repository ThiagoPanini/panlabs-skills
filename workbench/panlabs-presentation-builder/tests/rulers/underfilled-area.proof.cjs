// The proof of the underfilled-area ruler (#287, rewritten in #317): a content area left
// mostly empty is a hint on the body of its slide, and the check still exits 0.
//
// THE RULER MEASURES WHAT IS PAINTED, NOT WHAT IS BOXED (#317). Before, it united the boxes of
// everything with a background, a border or a shape, so a card stretched to the body with
// one word in it, a panel the size of the body, an svg whose rect has fill="none", and the
// columns of a slide with two dividers all read as a full body. So the plants here put the
// void INSIDE a frame, which is where the old ruler could not see it:
//   - three cards of 450 px with one word each, one panel with one small word,
//   - an svg the size of the body holding an unpainted rect and a small circle,
//   - two labels spread to the top and the foot of the body,
//   - a body-less slide with a low card (the ruler points at the slide, not at a body),
//   - three columns that fill the body's width and height by their borders and keep their
//     text in the middle band (the context-economy 12 has dividers and is clean),
//   - a chart of two bars in a tall box, the void between them: the extent of the box says
//     full, the ink says a hole (the "gap" kind, which the compositor of a cold run had
//     grown the figure into, to obey the old height line). The drawer no longer draws that
//     hole (#323: it centres the block), so the plant is an svg drawn by hand.
//
// THE LINES, one plant each: a low card at the top of the body (height), a narrow card
// (width), and the content hanging low under a gap (hangs low). The plants go through
// hintCase, not rulerCase: rulerCase's clean is the smoke deck, and the smoke's slide 4 --
// a strip of numbers centred in a body three times its height -- is underfilled, so the
// ruler rightly points at it. The clean that calibrates this ruler is approvedClean: the 58
// approved slides, the kit-examples deck's slide 16 at 66% of the height among them.
//
// THE REPAIR NAMES NO EXIT THAT THE RULER ITSELF REJECTS (#317). It was one line for three
// lines of measure, and it offered .body.center, so a strip of numbers centred in a body
// kept its 21% hint and the session spent a pass obeying it. Now each kind of hint has its
// own repair, and every exit a repair names is planted here and must leave the ruler quiet.
const path = require('path');
const { conclude, reporter, SKILL } = require('../proof_driver.cjs');
const { approvedClean, familyCase, family, hintCase, quietCase, withSlide, slideOf } = require('../hint_driver.cjs');

const body = (html, style = '') => `<div class="body"${style ? ` style="${style}"` : ''}>${html}</div>`;
const box = (height) => `<div style="height:${height}px;border:1px solid var(--rule);background:var(--surface)"></div>`;
// The hero of a cold run: a giant number beside a bars chart of the given height and marks.
const chart = (height, data) => `<figure class="chart" style="flex:none;align-self:center"><script type="application/json">${JSON.stringify({ form: 'bars', width: 596, height, unit: '%', about: 'Pedidos de demissão durante o experimento', highlight: data[1][0], accent: false, data })}</script></figure>`;
// A chart with a hole between its two marks, set down by hand: 162 px of nothing in a box of 290.
const HOLE = '<figure class="chart" style="flex:none;align-self:center"><svg xmlns="http://www.w3.org/2000/svg" width="596" height="290" viewBox="0 0 596 290" fill="none" role="img" aria-label="Duas barras"><rect x="0" y="20" width="420" height="44" rx="4" fill="var(--bar)"/><rect x="0" y="226" width="280" height="44" rx="4" fill="var(--accent)"/></svg></figure>';
const hero = (figure) => `<div class="body" style="display:flex;gap:56px"><div style="width:500px;flex:none;display:flex;align-items:center"><div class="t-num-xl accent nowrap" style="font-size:196px">−33%</div></div>${figure}</div>`;
const SIX = [['Escritório, cinco dias', 7.2], ['Escritório, quatro dias', 6.9], ['Híbrido, três dias em casa', 6.1], ['Híbrido, dois dias em casa', 4.8], ['Híbrido, um dia em casa', 5.4], ['Remoto, cinco dias', 5.9]];
const plant = (title, bodyHtml, subtitle = 'O defeito mora no corpo.') => (source) => withSlide(source, 2, slideOf({ title, subtitle, body: bodyHtml }));

// The repair of each kind is read from the ruler, and what it names is planted below.
function repairCase() {
  const { failures, check } = reporter();
  const ruler = require(path.join(SKILL, 'rulers', 'underfilled-area.cjs'));
  const kinds = ['height', 'width', 'hangs low', 'gap', 'no body'];
  check(ruler.repairs && kinds.every((kind) => typeof ruler.repairs[kind] === 'string' && ruler.repairs[kind]),
    'repair: the ruler gives one repair per kind of hint (height, width, hangs low, gap, no body)',
    'export repairs = { height, width, \'hangs low\', gap, \'no body\' } from rulers/underfilled-area.cjs, one imperative line each, and make `repair` the three of them');
  if (ruler.repairs) {
    check(!/\.body\.center/.test(ruler.repairs.height) && !/\.body\.center/.test(ruler.repairs.width),
      'repair: the repairs of height and width do not name .body.center',
      'take .body.center out of the height and width repairs: a block centred in a body still fills too little of it (the strip of numbers centred in a body keeps its hint)');
  }
  return failures;
}

conclude('underfilled-area', [
  ...hintCase(family('underfilled-area')),
  ...hintCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 holds one narrow card down the whole height of its body',
    plant: plant('Um bloco estreito.', '<div class="body row"><div class="card" style="width:500px"><span class="t-34">Estreito</span></div></div>'),
    expect: { slide: 2, measure: /width/ },
  }),
  ...hintCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 pushes its box to the bottom of the body, under a gap',
    plant: plant('Um bloco no pé.', body(box(300), 'display:flex;flex-direction:column;justify-content:flex-end')),
    expect: { slide: 2, measure: /hangs low/ },
  }),
  ...hintCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 starts its figure 96 px under the subtitle and ends it 52 px over the foot',
    plant: plant('Um vão acima da figura.', body(box(300), 'padding-top:96px')),
    expect: { slide: 2, measure: /^the content hangs low: 96 px empty above, 52 below/ },
  }),
  ...quietCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 starts its figure 80 px under the subtitle and ends it 70 px over the foot',
    plant: plant('Um vão quase equilibrado.', body(box(300), 'padding-top:80px')),
    slide: 2,
  }),
  // The void inside a frame: the six plants of the deep review.
  ...hintCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 stretches three cards to the whole body with one word in each',
    plant: plant('Três cards vazios.', '<div class="body grid cols-3"><div class="card"><span class="t-34">Um</span></div><div class="card"><span class="t-34">Dois</span></div><div class="card"><span class="t-34">Três</span></div></div>'),
    expect: { slide: 2, measure: /fills \d+(\.\d)?% of the body's height/ },
  }),
  ...hintCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 holds one panel the size of the body with one small word in the middle',
    plant: plant('Um painel vazio.', '<div class="body"><div class="panel" style="height:100%;display:flex;align-items:center;justify-content:center"><span class="p-17 mute">sozinho no meio</span></div></div>'),
    expect: { slide: 2, measure: /fills \d+(\.\d)?% of the body's height/ },
  }),
  ...hintCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 spreads two labels to the top and the foot of the body',
    plant: plant('Dois rótulos e um vazio.', '<div class="body spread"><div class="label-caps">No alto da área</div><div class="label-caps">No pé da área</div></div>'),
    expect: { slide: 2, measure: /fills \d+(\.\d)?% of the body's width/ },
  }),
  ...hintCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 draws an svg the size of the body: a rect with fill="none" and a small circle',
    plant: plant('Um ponto num svg vazio.', '<div class="body"><svg width="1152" height="448" viewBox="0 0 1152 448"><rect width="1152" height="448" fill="none"></rect><circle cx="576" cy="224" r="30" fill="#8F8F8F"></circle></svg></div>'),
    expect: { slide: 2, measure: /fills \d+(\.\d)?% of the body's height/ },
  }),
  ...hintCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 has a title and a low card in a plain grid, with no .body at all',
    plant: plant('Sem a classe body.', '<div class="grid cols-3" style="margin-top:30px"><div class="card" style="height:120px"><span class="t-34">Um</span></div></div>'),
    expect: { slide: 2, measure: /no \.body/ },
  }),
  ...hintCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 has three columns of the whole body, two with a border, and their text in a band of 255 px',
    plant: plant('Três números fecham a conta.', '<div class="body" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr))">'
      + '<div style="display:flex;flex-direction:column;justify-content:center;padding-right:32px"><p class="t-24">carros por dia<br>em cada unidade</p><p class="p-20 mute" style="margin:10px 0 0">Diz quantos pontos instalar.</p></div>'
      + '<div style="display:flex;flex-direction:column;justify-content:center;padding:0 32px;border-left:1px solid var(--rule)"><p class="t-24">reais por ponto<br>instalado e ligado</p><p class="p-20 mute" style="margin:10px 0 0">Só achamos preço residencial.</p></div>'
      + '<div style="display:flex;flex-direction:column;justify-content:center;padding-left:32px;border-left:1px solid var(--rule)"><p class="t-24">horas por vaga<br>em média</p><p class="p-20 mute" style="margin:10px 0 0">Define carga lenta ou rápida.</p></div></div>'),
    expect: { slide: 2, measure: /fills \d+(\.\d)?% of the body's height/ },
  }),
  // The void between the marks of a chart: two bars in a box of 290 px, beside a giant number.
  ...hintCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 sets down a chart of two marks in a box of 290 px, with 162 px of void between them',
    plant: plant('Duas barras num vão.', hero(HOLE)),
    expect: { slide: 2, measure: /^the chart leaves \d+ px empty between its marks, \d+(\.\d)?% of its height, over 35%/ },
  }),
  // The strip of numbers centred in a body: it keeps its hint, and the hint no longer says to centre.
  ...hintCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 centres a low strip of numbers in .body.center',
    plant: plant('Uma faixa de números.', '<div class="body center"><div class="row" style="gap:48px"><span class="t-num">164</span><span class="t-num">2.286</span><span class="t-num">73</span></div></div>'),
    expect: { slide: 2, measure: /height/ },
  }),
  // The limit says the same thing it measures: 61.98% under 62% is "61.9%", never "62%".
  ...hintCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 fills 61.98% of the body, the hair under the line',
    plant: plant('Um corpo quase cheio.', body('<div style="box-sizing:border-box;height:278.9px;border:1px solid var(--rule);background:var(--surface)"></div>')),
    expect: { slide: 2, measure: /^the content fills 61\.9% of the body's height, under 62%/ },
  }),
  // Every exit a repair names, planted: the ruler must go quiet on it.
  ...quietCase({
    ruler: 'underfilled-area',
    defect: 'the low card of the height plant, grown to fill the body (the height repair)',
    plant: plant('Um bloco que enche.', body(box(440))),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'underfilled-area',
    defect: 'the hanging figure of the hangs-low plant, started right under the subtitle (the hangs-low repair)',
    plant: plant('Um bloco sob o subtítulo.', body(box(300), 'padding-top:0')),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'underfilled-area',
    defect: 'the hanging figure of the hangs-low plant, centred in .body.center (the hangs-low repair)',
    plant: plant('Um bloco centrado.', '<div class="body center">' + box(300) + '</div>'),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'underfilled-area',
    defect: 'the chart of the gap plant with six marks in a taller box (the gap repair)',
    plant: plant('Seis barras que enchem.', hero(chart(340, SIX))),
    slide: 2,
  }),
  ...repairCase(),
  ...approvedClean('underfilled-area'),
  ...familyCase('underfilled-area'),
]);
