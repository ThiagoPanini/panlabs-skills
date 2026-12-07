// Ruler: a slide the stage cannot show (#319). The assembler numbers every <section> of the
// source and writes the presenter's line of each, but the stage takes only the <section>s
// with class="slide" that sit directly inside it. Any section that is not one -- its class
// misspelt, its tag swallowed by an element left open before it -- is a slide the deck lost,
// and every spoken line after it lands on the slide before. A FAILURE, and a deck-wide one:
// it names which section is missing, by its place among the deck's sections.
//
// The extreme of it is a deck in which none survives: no slide is photographed and no slide
// measures, so the ruler says it from the count, and the deck is a failure whatever else is quiet.
//
// A <section> used as a block inside a slide, with no class slide, is none of this: it is
// ordinary HTML, and the ruler leaves it alone.
module.exports = {
  output: 'failure',
  repair: 'put every slide back as a <section class="slide"> closed with </section> directly inside the stage: a section with another class, or one inside an element that was never closed, is a slide the stage does not show, and every spoken line after it lands on the wrong slide',

  // In the page, once: the <section>s that are slides -- a child of the stage, or any section
  // that says it is one -- and those of them the stage does not show.
  inSlide: function (slide, n) {
    if (n !== 1) return null;
    const stage = document.querySelector('.stage');
    if (!stage) return null;
    const alike = [...stage.querySelectorAll('section')].filter((s) => s.parentElement === stage || s.classList.contains('slide'));
    const shown = new Set(stage.querySelectorAll(':scope > .slide'));
    const strays = [];
    alike.forEach((s, i) => {
      if (shown.has(s)) return;
      const parent = s.parentElement;
      strays.push({
        at: i + 1,
        class: s.getAttribute('class') || '',
        inside: parent === stage ? null : parent.tagName.toLowerCase(),
      });
    });
    return { sections: alike.length, strays };
  },

  judge({ count, slides }) {
    // No section reached the stage as a slide: the check measures slide by slide and has none to
    // measure, so inSlide never ran. The deck shows nothing, and the check cannot say «no failure» (#271).
    if (count === 0) {
      return [{ slide: null, place: 'the stage', measure: 'the stage shows no slide: no section of the source reached it as a slide' }];
    }
    const seen = slides.length ? slides[0].measured : null;
    if (!seen || !seen.strays.length) return [];
    const names = seen.strays.slice(0, 3).map((s) => (
      s.inside ? `section ${s.at} sits inside <${s.inside}>` : `section ${s.at} has ${s.class ? `class="${s.class}"` : 'no class'}`));
    const more = seen.strays.length > 3 ? ` (and ${seen.strays.length - 3} more)` : '';
    return [{
      slide: null,
      place: 'the stage',
      measure: `${seen.sections} sections, ${count} on the stage: ${names.join('; ')}${more}`,
    }];
  },
};
