// Ruler: the assembler's warning box left on a slide (#329). The assembler never refuses
// markup: what it cannot do it prints as a `warning:` line in the terminal and marks on the
// slide as a dashed `.assembly-warning` box -- an icon the Lucide set does not have, a
// chart declaration it could not draw, a chart it drew but whose field no form reads. A box
// still on a slide when the check runs is a FAILURE: the deck would go out with something
// the slide asked for and the assembler did not do, and the check used to say "no failure"
// over it.
//
// The place is the box itself, the measure is the text it carries -- the assembler's own
// words for what it did not do.
module.exports = {
  output: 'failure',
  repair: 'read the text of each warning box and do what it says in the source -- give the icon a name Lucide has, correct the chart declaration or drop the field it names -- then assemble again until no box is left on the slide',

  // In the page: every warning box this slide carries, with the words inside it.
  inSlide: function (slide) {
    return [...slide.querySelectorAll('.assembly-warning')].map((box) => ({
      place: box.tagName.toLowerCase() + (box.classList.length ? `.${[...box.classList].join('.')}` : ''),
      text: box.textContent.replace(/\s+/g, ' ').trim(),
    }));
  },

  judge({ slides }) {
    return slides.flatMap((s) => (s.measured || []).map((box) => ({ slide: s.n, place: box.place, measure: box.text || 'a warning box with no text' })));
  },
};
