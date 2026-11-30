// The proof of the gradient ruler (#287): any gradient is a hint that names the slide, the
// element and what paints it, and the check still exits 0.
//
// Two plants, the two ways a gradient reaches a slide: a card whose background is a CSS
// linear-gradient, and an svg rect filled with a <linearGradient>. Both are grey, so only
// this ruler has reason to speak. The approved slides paint the kit's hatch and dots as
// svg <pattern>s, which approvedClean holds as not gradients.
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, familyCase, family, withSlide, slideOf, cards } = require('../hint_driver.cjs');

conclude('gradient', [
  ...rulerCase(family('gradient')),
  ...rulerCase({
    ruler: 'gradient',
    output: 'hints',
    defect: 'slide 4 fills an svg rect with a <linearGradient>',
    plant: (source) => withSlide(source, 4, slideOf({
      title: 'Um gradiente de svg.',
      body: cards('<svg width="200" height="40" viewBox="0 0 200 40"><defs><linearGradient id="planted-fade" x1="0" x2="1">'
        + '<stop offset="0" stop-color="#1C1C1C"></stop><stop offset="1" stop-color="#5A5A5A"></stop></linearGradient></defs>'
        + '<rect width="200" height="40" fill="url(#planted-fade)"></rect></svg>'),
    })),
    expect: { slide: 4, measure: /url\(#planted-fade\), a <linearGradient>/ },
  }),
  ...approvedClean('gradient'),
  ...familyCase('gradient'),
]);
