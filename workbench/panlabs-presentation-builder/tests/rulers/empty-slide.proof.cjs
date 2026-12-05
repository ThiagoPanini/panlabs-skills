// The proof of the empty-slide ruler (#317): a slide that paints nothing but its header
// strip is a failure that names the slide.
//
// The plant is the one the deep review found: a <section class="slide"> that holds only
// its presenter note. The assembler does not warn (the note exists), and underfilled-area
// skips a slide with no .title and no .body on purpose, so before this ruler nothing said
// a word about the black slide with "FALAS 4 / 7" on it. The clean the ruler is calibrated
// on is the 58 approved slides -- a cover, a transition and a quote among them, which have
// no .title and no .body and must not fail: the ruler asks what is painted, never for a
// title or a body.
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, withSlide } = require('../hint_driver.cjs');

conclude('empty-slide', [
  ...rulerCase({
    ruler: 'empty-slide',
    output: 'failures',
    defect: 'slide 4 is a section that holds only its presenter note',
    plant: (source) => withSlide(source, 4, '<section class="slide" data-head="Vazio">\n<aside class="notes">Só a fala, sem nada na tela.</aside>\n</section>'),
    expect: { slide: 4, measure: /paints nothing/ },
  }),
  ...rulerCase({
    ruler: 'empty-slide',
    output: 'failures',
    defect: 'slide 4 is a title-less, body-less wrapper with no text in it',
    plant: (source) => withSlide(source, 4, '<section class="slide" data-head="Vazio">\n<div class="body center"><div></div></div>\n<aside class="notes">Um invólucro sem nada dentro.</aside>\n</section>'),
    expect: { slide: 4, measure: /paints nothing/ },
    clean: false,
  }),
  ...approvedClean('empty-slide'),
]);
