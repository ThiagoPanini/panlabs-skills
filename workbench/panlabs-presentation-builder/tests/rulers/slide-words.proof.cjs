// The proof of the slide-words ruler (#287): a slide over the words is a hint on that
// slide, and the check still exits 0.
//
// Two plants of the same slide, a one-word title over a paragraph of filler, on either
// side of the line the ruler exports: one word over it is pointed at, exactly the line is
// silent. The approved decks put the line itself to the test: decks/context-economy's
// slide 11 shows 110 words, and approvedClean holds it clean.
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, familyCase, family, quietCase, withSlide, slideOf, filler, limit } = require('../hint_driver.cjs');

const WORDS_MAX = limit('slide-words', 'WORDS_MAX');

conclude('slide-words', [
  ...rulerCase(family('slide-words')),
  ...quietCase({
    ruler: 'slide-words',
    defect: `slide 8 shows exactly ${WORDS_MAX} words`,
    plant: (source) => withSlide(source, 8, slideOf({ title: 'Palavras.', subtitle: null, body: `<div class="body"><p class="p-20">${filler(WORDS_MAX - 1)}</p></div>` })),
    slide: 8,
  }),
  ...approvedClean('slide-words'),
  ...familyCase('slide-words'),
]);
