// Ruler: a slide built by steps that opens without its title (#283). The slide never
// arrives empty: at beat zero -- the slide as it first appears, before any advance -- its
// title is in view. A title given a step of its own, or held by a block that has one, is
// hidden or a ghost at beat zero, and that is a FAILURE on the slide; so is a slide built
// by steps with no title at all. A slide with no steps is not looked at.
//
// The title is the slide's .title, or its first h1 or h2 when it has none (a cover, a part
// opener). In view: painted at 90% opacity or more, its opacity taken along every
// ancestor up to the slide.
const IN_VIEW = 0.9;

module.exports = {
  output: 'failure',
  repair: 'take data-step off the title and off any block that holds it -- a slide built by steps opens with its title, and the steps reveal what comes under it',

  // In the page: the title and how much of it is painted.
  inSlide: function (slide) {
    const title = slide.querySelector('.title') || slide.querySelector('h1, h2');
    if (!title) return { title: null, opacity: 0 };
    let opacity = 1;
    for (let el = title; el && el !== slide.parentNode; el = el.parentElement) {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') { opacity = 0; break; }
      opacity *= Number(style.opacity);
    }
    const name = title.tagName.toLowerCase() + (title.classList.length ? `.${[...title.classList].join('.')}` : '');
    return { title: name, opacity: Math.round(opacity * 100) / 100 };
  },

  judge({ slides }) {
    return slides
      .filter((s) => s.steps > 0 && s.zero && !(s.zero.title && s.zero.opacity >= IN_VIEW))
      .map((s) => (s.zero.title
        ? { slide: s.n, place: s.zero.title, measure: `the title is at ${Math.round(s.zero.opacity * 100)}% at beat zero (in view: ${IN_VIEW * 100}% or more)` }
        : { slide: s.n, place: 'the slide', measure: `built by steps with no title to open on (${s.steps} advance(s))` }));
  },
};
