// The proof of the off-accent-hue ruler (#287): a saturated colour off the terracotta is a
// hint that names the slide, the element and the colour, and the check still exits 0.
//
// One green, #2E9E4F, planted three ways, each the only green on its slide: the
// background of a card, the colour of a line of text, and the stroke of an svg path. Then
// the line's own side: a slide that paints the terracotta in the same three places, and
// greys -- opaque and translucent -- beside it, must leave the ruler silent.
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, familyCase, family, quietCase, withSlide, slideOf, cards } = require('../hint_driver.cjs');

const GREEN = /^rgb\(46, 158, 79\) at hue 138°/;

conclude('off-accent-hue', [
  ...rulerCase({ ...family('off-accent-hue'), expect: { slide: 6, measure: GREEN } }),
  ...rulerCase({
    ruler: 'off-accent-hue',
    output: 'hints',
    defect: 'slide 6 sets a line of text in green',
    plant: (source) => withSlide(source, 6, slideOf({ title: 'Um texto verde.', body: cards('<span class="p-17" style="color:#2E9E4F">texto fora do acento</span>') })),
    expect: { slide: 6, measure: GREEN },
  }),
  ...rulerCase({
    ruler: 'off-accent-hue',
    output: 'hints',
    defect: 'slide 6 strokes an svg path in green',
    plant: (source) => withSlide(source, 6, slideOf({
      title: 'Um traço verde.',
      body: cards('<svg width="200" height="40" viewBox="0 0 200 40"><path d="M0 20H200" fill="none" stroke="#2E9E4F" stroke-width="2"></path></svg>'),
    })),
    expect: { slide: 6, measure: GREEN },
  }),
  ...quietCase({
    ruler: 'off-accent-hue',
    defect: 'slide 6 paints the terracotta as a background, a text and an svg stroke, with greys beside it',
    plant: (source) => withSlide(source, 6, slideOf({
      title: 'O acento e os cinzas.',
      body: '<div class="body grid cols-3">'
        + '<div class="card is-accent"><span class="t-34">Um</span><span class="p-17">o card no acento</span></div>'
        + '<div class="card"><span class="t-34 accent">Dois</span><span class="p-17" style="color:#6B6B6B">o texto no acento</span></div>'
        + '<div class="card" style="background:rgba(255,255,255,0.07)"><span class="t-34">Três</span>'
        + '<svg width="200" height="40" viewBox="0 0 200 40"><path d="M0 10H200" fill="none" stroke="#F77C55" stroke-width="2"></path>'
        + '<path d="M0 30H200" fill="none" stroke="#8F8F8F" stroke-width="2"></path></svg></div></div>',
    })),
    slide: 6,
  }),
  ...approvedClean('off-accent-hue'),
  ...familyCase('off-accent-hue'),
]);
