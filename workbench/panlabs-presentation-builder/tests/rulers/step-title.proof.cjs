// The proof of the step-title ruler (#283, #330): a slide built by steps that opens without
// its title, or with nothing in its body, is a failure that names the slide, the place and
// how much of it beat zero shows.
//
// Plants on the smoke deck's slides built by steps: slide 2's title gets a step of its own
// and waits hidden; slide 5's enters by light (Acende) and waits as a ghost; slide 2's
// title is cut in two by a span that has a step (C-058); slide 3 loses its title and takes
// two steps (C-060); slide 2's six cards all take a step, so its body is empty at beat zero
// (C-061). The titles are whole in the final state, so only the measure at beat zero
// catches them. The repairs are read from the ruler: each way of opening wrong has its own.
const path = require('path');
const { rulerCase, changeSlide, conclude, reporter, SKILL } = require('../proof_driver.cjs');

const onTitle = (source, title, attrs) => {
  const from = `<h2 class="title">${title}</h2>`;
  if (source.split(from).length !== 2) return source; // a title that moved plants nothing; "planted" says so
  return source.replace(from, `<h2 class="title" ${attrs}>${title}</h2>`);
};

const failures = [
  ...rulerCase({
    ruler: 'step-title',
    output: 'failures',
    defect: 'slide 2 gives its title a step of its own',
    plant: (source) => onTitle(source, 'Grade de cards.', 'data-step="1"'),
    expect: { slide: 2, measure: /^the title is at 0% at beat zero/ },
  }),
  ...rulerCase({
    ruler: 'step-title',
    output: 'failures',
    defect: 'slide 5 brings its title in by light (Acende), a ghost at beat zero',
    plant: (source) => onTitle(source, 'Fluxo regular e código.', 'data-step="1" data-step-in="light"'),
    expect: { slide: 5, measure: /^the title is at 22% at beat zero/ },
  }),
  ...rulerCase({
    ruler: 'step-title',
    output: 'failures',
    defect: 'slide 2 puts a step on half of its title, a span inside the title (C-058)',
    plant: (source) => source.replace('<h2 class="title">Grade de cards.</h2>', '<h2 class="title">Grade <span data-step="1">de cards.</span></h2>'),
    expect: { slide: 2, measure: /^the title is at 38% at beat zero.*«de cards\.» is at 0%/ },
    clean: false,
  }),
  ...rulerCase({
    ruler: 'step-title',
    output: 'failures',
    defect: 'slide 3 has no title and two of its rows come in by step (C-060)',
    plant: (source) => changeSlide(source, 3, (slide) => slide
      .replace('<h2 class="title">Linhas com fio.</h2>\n', '')
      .replace('<div class="is-key">', '<div class="is-key" data-step="1">')
      .replace('<div><span class="t-num tone-2" style="width:124px">03', '<div data-step="2"><span class="t-num tone-2" style="width:124px">03')),
    expect: { slide: 3, measure: /^built by steps with no title to open on \(2 advance/ },
    clean: false,
  }),
  ...rulerCase({
    ruler: 'step-title',
    output: 'failures',
    defect: 'every card of slide 2 comes in by step, so its body is empty at beat zero (C-061)',
    plant: (source) => changeSlide(source, 2, (slide) => {
      let k = 0;
      return slide.replace(/<div class="card( is-accent)?"( data-step="\d")?( data-step-in="light")?>/g,
        (all, accent) => `<div class="card${accent || ''}" data-step="${(k++ % 3) + 1}">`);
    }),
    expect: { slide: 2, measure: /^the body is empty at beat zero/ },
    clean: false,
  }),
];

// What the check prints under the ruler is read from the ruler: one repair per way a slide
// built by steps opens wrong, and the one for a slide with no title is not "take data-step
// off the title", which a title that is not there cannot do (C-060).
function repairCase() {
  const { failures, check } = reporter();
  const ruler = require(path.join(SKILL, 'rulers', 'step-title.cjs'));
  const kinds = ['title', 'no title', 'empty body'];
  check(ruler.repairs && kinds.every((kind) => typeof ruler.repairs[kind] === 'string' && ruler.repairs[kind]),
    'repair: the ruler gives one repair per way of opening wrong (title, no title, empty body)',
    "export repairs = { title, 'no title', 'empty body' } from rulers/step-title.cjs, one imperative line each, and make `repair` the three of them");
  if (ruler.repairs) {
    check(/\.title/.test(ruler.repairs['no title']) && !/off the title/.test(ruler.repairs['no title']),
      'repair: the repair of a slide with no title says to give it a .title or take its steps off',
      "write repairs['no title'] as \"give the slide a .title, or take its steps off\" -- a title that is not there cannot lose its data-step");
    check(kinds.every((kind) => ruler.repair.includes(ruler.repairs[kind])),
      'repair: the repair the check prints holds all three',
      'make `repair` the three of them, joined, as underfilled-area does');
  }
  return failures;
}
failures.push(...repairCase());
conclude('step-title', failures);
