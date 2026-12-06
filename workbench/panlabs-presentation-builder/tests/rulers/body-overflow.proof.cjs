// The proof of the body-overflow ruler (#326): a block of text taller than the .body it sits in
// is a failure that names the slide and the block.
//
// The plant is the one the deep review found. The central message of NARRATIVE.md's example,
// 133 characters, in the .t-statement of model 08 with its two-column foot: six lines of 92 px
// in a body of about 520, the capitals over the header rule and a «q» across the foot rule, onto
// the foot's own label. The check said nothing -- text-overlap trims each line to its capitals,
// out-of-frame asks about the slide's edge. The same sentence with no foot has the whole
// slide's height and fits in five lines, and a short sentence over the foot fits in three: both
// stay quiet, so the ruler is measuring the room and not the model. The clean the ruler is
// calibrated on is the 58 approved slides, the covers, transitions and quotes among them, whose
// phrases are the largest on any slide.
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, quietCase, withSlide } = require('../hint_driver.cjs');

const CENTRAL = 'Quatro semanas de piloto bastam para saber se a revisão com IA devolve ao time o tempo que hoje fica parado na fila de pull requests.';
const SHORT = 'Quatro semanas de piloto bastam para decidir.';

const FOOT = '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid var(--rule)">'
  + '<div style="display:flex;flex-direction:column;gap:8px;padding:18px 32px 0 0"><span class="mono mute" style="font-size:14px;letter-spacing:0.06em;text-transform:uppercase">O piloto pede</span><span style="font-size:22px;line-height:1.35">Quatro semanas e um time voluntário.</span></div>'
  + '<div style="display:flex;flex-direction:column;gap:8px;padding:18px 0 0 32px;border-left:1px solid var(--rule)"><span class="mono mute" style="font-size:14px;letter-spacing:0.06em;text-transform:uppercase">E devolve</span><span style="font-size:22px;line-height:1.35">Três medidas para decidir.</span></div></div>';

// Model 08, with the sentence and the foot it is asked for.
const statement = (text, { foot = true, narrow = true } = {}) => '<section class="slide" data-head="Plantado">\n'
  + '<div class="body bare" style="display:flex;align-items:center">'
  + `<p class="t-statement" style="margin:0${narrow ? ';max-width:1120px' : ''}">${text}</p></div>\n`
  + `${foot ? `${FOOT}\n` : ''}<aside class="notes">Fala de teste.</aside>\n</section>`;

conclude('body-overflow', [
  ...rulerCase({
    ruler: 'body-overflow',
    output: 'failures',
    defect: 'slide 2 is the statement of model 08, 133 characters over a two-column foot: six lines of 92 px in a body of about 520',
    plant: (source) => withSlide(source, 2, statement(CENTRAL)),
    expect: { slide: 2, measure: /^the text is \d+ px tall in a body of \d+ px: \d+ px over the header rule and \d+ px under the body, onto the foot$/ },
  }),
  ...quietCase({
    ruler: 'body-overflow',
    defect: 'the same 133 characters with no foot: five lines in a body that has the slide\'s height',
    plant: (source) => withSlide(source, 2, statement(CENTRAL, { foot: false, narrow: false })),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'body-overflow',
    defect: 'a statement of 45 characters over the foot: three lines in a body of about 520',
    plant: (source) => withSlide(source, 2, statement(SHORT)),
    slide: 2,
  }),
  ...approvedClean('body-overflow'),
]);
