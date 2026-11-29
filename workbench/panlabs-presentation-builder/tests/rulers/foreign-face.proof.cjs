// The proof of the foreign-face ruler (#285): a slide paints only in the embedded Inter
// and Paper Mono, so a letter painted in any other face is a failure that names the
// slide, the place and the font-family that asked for it.
//
// Three plants, every one with letters the embedded faces do have -- the ruler reads the
// face that painted, not the characters: a paragraph on slide 2 set in a serif of the
// system, a span on slide 3 set in a bare sans-serif (the one that looks like Inter
// from afar), and an SVG text on slide 4 set in a monospace of the system.
const { rulerCase, conclude, plantInSlide } = require('../proof_driver.cjs');

const failures = [
  ...rulerCase({
    ruler: 'foreign-face',
    output: 'failures',
    defect: 'a paragraph on slide 2 is set in a serif of the system',
    plant: (source) => plantInSlide(source, 2, '<p class="p-17" style="font-family: Georgia, \'Times New Roman\', serif">Plantado numa serifa</p>'),
    expect: { slide: 2, measure: /painted in a face of the machine \(font-family: Georgia/ },
  }),
  ...rulerCase({
    ruler: 'foreign-face',
    output: 'failures',
    defect: 'a span on slide 3 is set in a bare sans-serif',
    plant: (source) => plantInSlide(source, 3, '<span class="p-17" style="font-family: sans-serif">Plantado sem serifa</span>'),
    expect: { slide: 3, measure: /painted in a face of the machine \(font-family: sans-serif\)/ },
  }),
  ...rulerCase({
    ruler: 'foreign-face',
    output: 'failures',
    defect: 'an SVG text on slide 4 is set in a monospace of the system',
    plant: (source) => plantInSlide(source, 4, '<svg width="300" height="40" viewBox="0 0 300 40"><text x="0" y="28" font-family="monospace" font-size="20">Plantado no svg</text></svg>'),
    expect: { slide: 4, measure: /painted in a face of the machine \(font-family: monospace\)/ },
  }),
];
conclude('foreign-face', failures);
