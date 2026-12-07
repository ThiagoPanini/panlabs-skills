// The proof of the stray-section ruler (#319): a slide the stage cannot show is a failure
// that names the section, the deck's count of sections and the stage's.
//
// Two plants, the two ways a section never reaches the stage: slide 2 has a class that is
// not slide, and slide 2 opens an <b> it never closes, so the browser carries the sections
// after it inside the <b>, where the stage does not look. The smoke deck has 11 slides.
//
// And the extreme of the first (the review of the code, #271): every section with the wrong
// class, so no slide reaches the stage at all. The check measures slide by slide and there is
// none to measure, so the ruler that exists for this defect used to say nothing and the check
// said «no failure» on a deck that shows nothing.
const { rulerCase, conclude, changeSlide } = require('../proof_driver.cjs');

const failures = [
  ...rulerCase({
    ruler: 'stray-section',
    output: 'failures',
    defect: 'slide 2 has class="slid"',
    plant: (source) => changeSlide(source, 2, (slide) => slide.replace(/^<section class="slide/, '<section class="slid')),
    expect: { slide: null, measure: /^11 sections, 10 on the stage: section 2 has class="slid/ },
  }),
  ...rulerCase({
    ruler: 'stray-section',
    output: 'failures',
    defect: 'slide 2 opens an <b> it never closes',
    plant: (source) => changeSlide(source, 2, (slide) => slide.replace(/<\/section>$/, '<b>\n</section>')),
    expect: { slide: null, measure: /^11 sections, \d+ on the stage: section 3 sits inside <b>/ },
  }),
  ...rulerCase({
    ruler: 'stray-section',
    output: 'failures',
    defect: 'every section has class="slids", so the stage shows no slide',
    plant: (source) => source.replace(/<section class="slide/g, '<section class="slids'),
    expect: { slide: null, measure: /^the stage shows no slide: no section of the source reached it as a slide/ },
  }),
];
conclude('stray-section', failures);
