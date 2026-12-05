// The proof of the missing-notes ruler (#285): every slide carries what the presenter
// says over it, so a slide with no spoken line is a failure that names the slide.
//
// Two plants, the two ways a line goes missing: slide 4 loses its <aside class="notes">
// altogether, and slide 7 keeps the aside with nothing in it -- the assembler still
// writes a note for it, holding only the slide number. A third plant is the opposite: slide 5
// says its line in two <p>, which is a spoken line like any other, and the ruler must leave
// it alone (#321: the <p> used to close the paragraph that held the line, and the note read
// as empty).
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { quietCase } = require('../hint_driver.cjs');

// Rewrites the n-th <section class="slide"> of a deck source with `edit`.
function editSlide(source, n, edit) {
  let seen = 0;
  const at = source.replace(/<section class="slide[^"]*"[^>]*>[\s\S]*?<\/section>/g, (slide) => {
    seen += 1;
    return seen === n ? edit(slide) : slide;
  });
  if (seen < n) throw new Error(`the source has ${seen} slide(s), none numbered ${n} to plant in`);
  return at;
}

const failures = [
  ...rulerCase({
    ruler: 'missing-notes',
    output: 'failures',
    defect: 'slide 4 has no presenter note',
    plant: (source) => editSlide(source, 4, (slide) => slide.replace(/<aside class="notes">[\s\S]*?<\/aside>\n?/g, '')),
    expect: { slide: 4, measure: /no presenter note/ },
  }),
  ...rulerCase({
    ruler: 'missing-notes',
    output: 'failures',
    defect: 'slide 7 has a presenter note with nothing in it',
    plant: (source) => editSlide(source, 7, (slide) => slide.replace(/<aside class="notes">[\s\S]*?<\/aside>/, '<aside class="notes">  </aside>')),
    expect: { slide: 7, measure: /empty presenter note/ },
  }),
  ...quietCase({
    ruler: 'missing-notes',
    defect: 'slide 5 says its line in two paragraphs',
    plant: (source) => editSlide(source, 5, (slide) => slide.replace(/<aside class="notes">[\s\S]*?<\/aside>/, '<aside class="notes"><p>Primeira.</p><p>Segunda.</p></aside>')),
    slide: 5,
  }),
];
conclude('missing-notes', failures);
