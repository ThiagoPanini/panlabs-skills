// The proof of the missing-glyph ruler (#285): the embedded faces carry a fixed
// repertoire, so any character outside it is a failure that names the slide, the place
// and the character -- the browser would paint it in some other face, or not at all.
//
// Three plants, the characters an author reaches for: an emoji on slide 2, a typed arrow
// on slide 3 (the repertoire has the up and down arrows, not the sideways ones, which
// only the stage's own help uses), and an emoji in the label of a chart's mark on slide
// 9, which the stage paints in its tooltip.
//
// What a text node does not hold (#316): the ::marker of a list item, whose string comes from
// list-style-type or from the content of the marker, and the value of an <input>, which a
// form control paints and the walker over text nodes never sees. An arrow in either is a
// character outside the repertoire, painted in a face of the machine.
const { rulerCase, conclude, plantInSlide } = require('../proof_driver.cjs');

const failures = [
  ...rulerCase({
    ruler: 'missing-glyph',
    output: 'failures',
    defect: 'slide 2 has an emoji in its text',
    plant: (source) => plantInSlide(source, 2, '<p class="p-17">Lançamento 🚀 na sexta</p>'),
    expect: { slide: 2, measure: /🚀 \(U\+1F680\)/ },
  }),
  ...rulerCase({
    ruler: 'missing-glyph',
    output: 'failures',
    defect: 'slide 3 has a typed arrow in its text',
    plant: (source) => plantInSlide(source, 3, '<p class="p-17">ler → escrever</p>'),
    expect: { slide: 3, measure: /→ \(U\+2192\)/ },
  }),
  ...rulerCase({
    ruler: 'missing-glyph',
    output: 'failures',
    defect: "the tooltip of a mark on slide 9 has an emoji in it",
    plant: (source) => plantInSlide(source, 9, '<span class="p-17" data-tip="12" data-tip-label="Meta ✅">12</span>'),
    expect: { slide: 9, measure: /✅ \(U\+2705\)/ },
  }),
];
failures.push(
  ...rulerCase({
    ruler: 'missing-glyph',
    output: 'failures',
    defect: 'slide 4 has a list whose marker is the typed arrow',
    plant: (source) => plantInSlide(source, 4, '<ul class="p-17" style="list-style-type: \'→  \'"><li>primeiro</li><li>segundo</li></ul>'),
    expect: { slide: 4, measure: /→ \(U\+2192\)/ },
  }),
  ...rulerCase({
    ruler: 'missing-glyph',
    output: 'failures',
    defect: 'slide 5 has a ::marker whose content is an emoji',
    plant: (source) => plantInSlide(source, 5, '<style>.planted-marker li::marker{content:"🚀 "}</style><ul class="p-17 planted-marker" style="list-style-type:disc"><li>primeiro</li></ul>'),
    expect: { slide: 5, measure: /🚀 \(U\+1F680\)/ },
  }),
  ...rulerCase({
    ruler: 'missing-glyph',
    output: 'failures',
    defect: 'slide 6 has an <input> whose value holds a typed arrow',
    plant: (source) => plantInSlide(source, 6, '<input class="p-17" type="text" value="ler → escrever" style="width:300px">'),
    expect: { slide: 6, measure: /→ \(U\+2192\)/ },
  }),
  ...rulerCase({
    ruler: 'missing-glyph',
    output: 'failures',
    defect: 'slide 7 has an <input> with no value whose placeholder holds an emoji',
    plant: (source) => plantInSlide(source, 7, '<input class="p-17" type="text" placeholder="Meta ✅" style="width:300px">'),
    expect: { slide: 7, measure: /✅ \(U\+2705\)/ },
  }),
);
conclude('missing-glyph', failures);
