// The proof of the foreign-face ruler (#285): a slide paints only in the embedded Inter
// and Paper Mono, so a letter painted in any other face is a failure that names the
// slide, the place and the font-family that asked for it.
//
// Three plants, every one with letters the embedded faces do have -- the ruler reads the
// face that painted, not the characters: a paragraph on slide 2 set in a serif of the
// system, a span on slide 3 set in a bare sans-serif (the one that looks like Inter
// from afar), and an SVG text on slide 4 set in a monospace of the system.
//
// A LETTER THE FACES LACK IS MISSING-GLYPH'S, AND ONLY ITS (#316). The ruler told an arrow typed
// in Inter as «painted in a face of the machine (font-family: Inter Variable…)» beside
// missing-glyph's own entry, and sent the session to drop a font-family nobody wrote. It now
// leaves a character outside the repertoire to missing-glyph and speaks of the letters the
// faces do have. And it reads what it did not: the ::marker of a list item, whose face is
// the item's own, and the value of an <input>, which is no text node and paints in the
// system's face of a form control.
//
// PLAIN HTML (#335). The kit sets <code>, <kbd>, <pre> and <samp> in Paper Mono, so a slide that
// writes them as any page does is no longer accused of a font-family nobody wrote -- the quiet
// plant below, that and the exit the repair names for a control, `font: inherit` on a <button>.
// A bare <button> still paints in the face the machine gives a control, and the repair says
// that one has no font-family to drop.
const { rulerCase, conclude, plantInSlide, renderCheck, entriesOf, reporter, SKILL, SMOKE } = require('../proof_driver.cjs');
const { quietCase, withSlide, slideOf, cards } = require('../hint_driver.cjs');
const fs = require('fs');
const os = require('os');
const path = require('path');

// The smoke deck with `html` planted at the end of slide `n`, checked; foreign-face's and missing-glyph's entries
// on that slide are told, and the case says if they are what the plant asks for.
function onlyMissingGlyph({ defect, html, n, glyph }) {
  const { failures, check } = reporter();
  console.log(`   planting: ${defect}`);
  const run = renderCheck(SKILL, fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), 'foreign-face-once-')), plantInSlide(fs.readFileSync(SMOKE, 'utf8'), n, html));
  const mine = (ruler) => entriesOf(run.result, 'failures').filter((e) => e.ruler === ruler && e.slide === n);
  const said = (list) => list.map((e) => `${e.place}: ${e.measure}`).join('; ') || 'nothing';
  if (!check(Boolean(run.result), 'checked: the planted deck finishes and writes check.json', `make check.cjs finish on the planted deck: ${run.out.trim().split('\n').slice(-1)[0]}`)) return failures;
  check(mine('missing-glyph').length === 1 && glyph.test(mine('missing-glyph')[0].measure),
    `told: missing-glyph says the character once on slide ${n}`, `make rulers/missing-glyph.cjs tell ${glyph} once on slide ${n} (it said: ${said(mine('missing-glyph'))})`);
  check(!mine('foreign-face').length,
    `once: foreign-face leaves the character to missing-glyph on slide ${n}`,
    `make rulers/foreign-face.cjs leave out a character that is outside faces.json's repertoire -- it is missing-glyph's, and its repair («drop the font-family written by hand») sends the session after a font-family nobody wrote (it said: ${said(mine('foreign-face'))})`);
  return failures;
}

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

failures.push(
  // C-050: the arrow is in Inter, so there is no font-family to drop; missing-glyph alone tells it.
  ...onlyMissingGlyph({
    defect: 'slide 2 sets an arrow in a ::before in Inter, and slide 2 again as a text node',
    n: 2,
    html: '<style>.planted-arrow::before{content:"→ "}</style><p class="p-17 planted-arrow">seta gerada pelo CSS</p>',
    glyph: /→ \(U\+2192\)/,
  }),
  ...onlyMissingGlyph({
    defect: 'slide 3 types an arrow in a text node set in Inter',
    n: 3,
    html: '<p class="p-17">ler → escrever</p>',
    glyph: /→ \(U\+2192\)/,
  }),
  // The letters of the same line that the faces do have, painted by the machine, are still told, and without the arrow.
  ...rulerCase({
    ruler: 'foreign-face',
    output: 'failures',
    defect: 'a paragraph on slide 5 in a serif of the system holds an arrow among its letters',
    plant: (source) => plantInSlide(source, 5, '<p class="p-17" style="font-family: Georgia, serif">ler → escrever</p>'),
    expect: { slide: 5, measure: /^"lerscv" painted in a face of the machine \(font-family: Georgia/ },
  }),
  // C-048: the marker of a list item takes the face of the item; here the item asks for a serif and its text takes Inter back.
  ...rulerCase({
    ruler: 'foreign-face',
    output: 'failures',
    defect: 'slide 6 has a list whose marker, a middle dot, is painted in the serif of the list while the text is in Inter',
    plant: (source) => plantInSlide(source, 6, '<ul class="p-17" style="font-family: Georgia, serif; list-style-type: \'· \'"><li><span style="font-family: var(--sans)">primeiro</span></li><li><span style="font-family: var(--sans)">segundo</span></li></ul>'),
    expect: { slide: 6, measure: /^"·" painted in a face of the machine \(font-family: Georgia/ },
  }),
  // C-111: a control takes the machine's face, and the repair says so instead of sending the session after a font-family.
  ...rulerCase({
    ruler: 'foreign-face',
    output: 'failures',
    defect: 'slide 2 has a bare <button> in the face the machine gives a control',
    plant: (source) => withSlide(source, 2, slideOf({ title: 'Um botão.', body: cards('<button class="p-17">Repetir</button>') })),
    expect: { slide: 2, measure: /^"Reptir" painted in a face of the machine \(font-family: [^)]*\)$/ },
  }),
  // C-111: what the kit sets in Paper Mono, and the control that takes the font back, say nothing.
  ...quietCase({
    ruler: 'foreign-face',
    defect: 'a <code>, a <kbd>, a <samp> and a <pre> with no font-family, and a <button> with font: inherit',
    plant: (source) => withSlide(source, 2, slideOf({
      title: 'Código e botão.',
      body: cards('<span class="p-17">Rode <code>assemble.py</code> e aperte <kbd>n</kbd>: <samp>ok</samp>.</span><pre class="p-17">python3 assemble.py</pre><button class="p-17" style="font:inherit">Repetir</button>'),
    })),
    slide: 2,
  }),
  // C-048: the value of a form field is not a text node and paints in the system's face of a control.
  ...rulerCase({
    ruler: 'foreign-face',
    output: 'failures',
    defect: 'slide 7 has an <input> whose value is painted in the face of the system',
    plant: (source) => plantInSlide(source, 7, '<input class="p-17" type="text" value="Plantado" style="width:200px">'),
    expect: { slide: 7, measure: /^"Plantado?" painted in a face of the machine|painted in a face of the machine \(font-family: [^)]*\)/ },
  }),
);
conclude('foreign-face', failures);
