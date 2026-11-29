// Ruler: steps beyond the dose (#283). A step goes where the slide draws a sequence the
// talk walks through, and is the exception, so this ruler only HINTS, in two places:
// - the deck, when more than a quarter of its slides are built by steps;
// - a slide that takes more than three advances to show whole.
// The numbers are the starting line #270 proposed, accepted without an approved reference:
// the approved proof deck builds 2 slides of 12, in two advances each.
const SHARE = 1 / 4;
const MOST = 3;

module.exports = {
  output: 'hint',
  repair: 'keep steps on the slides that draw a sequence the talk walks through -- a quarter of the deck at most, three advances each -- and show the rest whole',

  judge({ count, slides }) {
    const built = slides.filter((s) => s.steps > 0);
    const found = [];
    if (built.length > count * SHARE) {
      found.push({ slide: null, place: 'the deck',
        measure: `${built.length} of ${count} slides built by steps (${built.map((s) => s.n).join(', ')}), above a quarter` });
    }
    for (const s of built) {
      if (s.steps > MOST) found.push({ slide: s.n, place: 'the slide', measure: `${s.steps} advances to show it whole, above ${MOST}` });
    }
    return found;
  },
};
