// The proof of the step-excess ruler (#283): steps beyond the dose are a hint, on the deck
// when more than a quarter of its slides are built by steps, and on a slide that takes more
// than three advances.
//
// Two plants on the smoke deck, which builds 2 of its 11 slides by steps in two advances
// each: slides 3 and 4 get a step too, one slide in three built by steps; and slide 2 gets
// a fourth advance. What is planted is an empty block, so no other ruler has anything to
// say about it.
const { rulerCase, conclude, plantInSlide } = require('../proof_driver.cjs');

const step = (beat) => `<i class="planted" data-step="${beat}"></i>`;

const failures = [
  ...rulerCase({
    ruler: 'step-excess',
    output: 'hints',
    defect: 'slides 3 and 4 are built by steps too: 4 of 11, one slide in three',
    plant: (source) => plantInSlide(plantInSlide(source, 3, step(1)), 4, step(1)),
    expect: { slide: null, measure: /^4 of 11 slides built by steps \(2, 3, 4, 5\), above a quarter$/ },
  }),
  ...rulerCase({
    ruler: 'step-excess',
    output: 'hints',
    defect: 'slide 2 takes four advances to show whole',
    plant: (source) => plantInSlide(source, 2, step(4)),
    expect: { slide: 2, measure: /^4 advances to show it whole, above 3$/ },
  }),
];
conclude('step-excess', failures);
