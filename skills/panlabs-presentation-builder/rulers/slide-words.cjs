// Ruler: a slide with too many words (#287). kit/KIT.md, «Pouco texto»: the slide is
// carried by the figure, not by text. A slide that shows over WORDS_MAX words is a HINT;
// the self-review judges what to cut. The approved slides top out at 96 words among the
// kit's examples (23-showcase-type) and 110 in the deck that proved the kit, so 110 does
// not point and 111 does.
//
// It counts what the browser paints, the slide's innerText less the header strip: title,
// subtitle, body, foot and source line, and the words a chart draws, which only the
// render sees. A word is a run that starts with a letter or a digit -- the count of
// count.py's slide-words, which counts the source before assembly and agrees with this
// one on every slide with no chart. Two pieces of a flex stack count as two words.
// The ceiling is drawn once, in slide-words.json beside this file, which count.py reads
// too (the review of #271 found it written in both).
const { WORDS_MAX } = require('./slide-words.json');

module.exports = {
  output: 'hint',
  repair: `cut the slide to ${WORDS_MAX} words or fewer: keep what proves the title, move the rest to another slide or drop it`,
  WORDS_MAX,

  // In the page: the words this slide shows, header strip aside.
  inSlide: function (slide) {
    const words = (text) => (String(text || '').match(/[\p{L}\p{N}][\p{L}\p{N}.,:×%-]*/gu) || []).length;
    const head = slide.querySelector(':scope > .head');
    return words(slide.innerText) - (head ? words(head.innerText) : 0);
  },

  judge({ slides }) {
    return slides.filter(({ measured }) => measured > WORDS_MAX)
      .map(({ n, measured }) => ({ slide: n, place: 'the slide', measure: `${measured} words, over ${WORDS_MAX}` }));
  },
};
