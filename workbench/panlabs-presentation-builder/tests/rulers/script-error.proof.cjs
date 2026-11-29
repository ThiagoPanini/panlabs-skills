// The proof of the script-error ruler (#275): any error on the console is a failure,
// placed on the slide whose markup threw it.
//
// Two plants: a script on slide 6 that throws while the deck loads, and one on slide 2
// that only calls console.error -- the ruler reads the console, not just the exceptions.
const { rulerCase, conclude, plantInSlide } = require('../proof_driver.cjs');

const failures = [
  ...rulerCase({
    ruler: 'script-error',
    output: 'failures',
    defect: 'a script on slide 6 throws while the deck loads',
    plant: (source) => plantInSlide(source, 6, '<script>window.plantedStage.advance();</script>'),
    expect: { slide: 6, measure: /TypeError[\s\S]*advance/ },
  }),
  ...rulerCase({
    ruler: 'script-error',
    output: 'failures',
    defect: 'a script on slide 2 writes an error to the console',
    plant: (source) => plantInSlide(source, 2, '<script>console.error("planted: the stage lost its place");</script>'),
    expect: { slide: 2, measure: /console\.error: planted: the stage lost its place/ },
  }),
];
conclude('script-error', failures);
