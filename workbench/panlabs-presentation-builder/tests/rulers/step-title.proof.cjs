// The proof of the step-title ruler (#283): a slide built by steps that opens without its
// title is a failure that names the slide, the title and how much of it beat zero shows.
//
// Two plants, the two ways a title leaves beat zero, on the smoke deck's two slides built
// by steps: slide 2's title gets a step of its own and waits hidden; slide 5's enters by
// light (Acende) and waits as a ghost. Both titles are whole in the final state, so only the
// measure at beat zero catches them.
const { rulerCase, conclude } = require('../proof_driver.cjs');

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
];
conclude('step-title', failures);
