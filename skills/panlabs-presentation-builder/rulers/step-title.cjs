// Ruler: a slide built by steps that opens without its title or without its body (#283,
// #330). The slide never arrives empty: at beat zero -- the slide as it first appears,
// before any advance -- its title is in view whole, and something of its body is painted.
// A title given a step of its own, held by a block that has one, or cut in two by a span
// that has one, is hidden or a ghost at beat zero, and that is a FAILURE on the slide; so is
// a slide built by steps with no title at all, and one whose body holds nothing before the
// first advance. A slide with no steps is not looked at.
//
// The title is the slide's .title, or its first h1 or h2 when it has none (a cover, a part
// opener). In view: painted at 90% opacity or more, its opacity taken along every ancestor
// up to the slide, and counted letter by letter: half a title in a span that waits for a
// step is half a title. The body is the slide's .body; what it paints is text, an image or
// the shape of a drawing, at more than a ghost's 10% (a block that enters by light is a
// ghost at 22% and is on the slide), never an icon or a wire, which carry no content.
const IN_VIEW = 0.9;

// One repair per way a slide built by steps opens wrong; the line the check prints joins
// them, as underfilled-area's does, and each names what the other two do not.
const REPAIRS = {
  title: 'take data-step off the title, off any part of it and off any block that holds it -- a slide built by steps opens with its whole title, and the steps reveal what comes under it',
  'no title': 'give the slide a .title, or take its steps off -- a slide built by steps opens on its title',
  'empty body': 'leave a block of the body with no data-step, so the slide arrives with part of its content and the steps reveal the rest',
};

module.exports = {
  output: 'failure',
  repair: Object.entries(REPAIRS).map(([kind, line]) => `${kind}: ${line}`).join('; '),
  repairs: REPAIRS,

  // In the page: the title and how much of it is painted, and whether the body paints anything.
  inSlide: function (slide) {
    // How much of an element is painted: its opacity along every ancestor up to the slide,
    // 0 when one of them is not shown.
    const paint = (start) => {
      let opacity = 1;
      for (let el = start; el && el !== slide.parentNode; el = el.parentElement) {
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') return 0;
        opacity *= Number(style.opacity);
      }
      return opacity;
    };
    const title = slide.querySelector('.title') || slide.querySelector('h1, h2');
    let named = null;
    let opacity = 0;
    let dimmest = 0;
    let part = '';
    if (title) {
      named = title.tagName.toLowerCase() + (title.classList.length ? `.${[...title.classList].join('.')}` : '');
      const letters = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
      let all = 0;
      let lit = 0;
      dimmest = 1;
      for (let node = letters.nextNode(); node; node = letters.nextNode()) {
        const count = node.nodeValue.replace(/\s+/g, '').length;
        if (!count) continue;
        const here = paint(node.parentElement);
        all += count;
        lit += count * here;
        if (here < dimmest) { dimmest = here; part = node.nodeValue.trim().slice(0, 40); }
      }
      if (all) opacity = lit / all;
      else { opacity = paint(title); dimmest = opacity; }
    }
    // The body paints something when a text, an image or a shape in it is on the slide.
    const body = slide.querySelector('.body');
    let painted = null;
    if (body) {
      const SHAPES = 'path, rect, circle, ellipse, line, polyline, polygon, text';
      const inks = (el) => {
        if (el.closest('i, .wires')) return false;
        const own = [...el.childNodes].some((n) => n.nodeType === 3 && /\S/.test(n.nodeValue));
        if (own || el.matches('img, canvas, video')) return true;
        return el.matches('svg') && Boolean(el.querySelector(SHAPES));
      };
      painted = [...body.querySelectorAll('*')].some((el) => {
        if (!inks(el)) return false;
        const box = el.getBoundingClientRect();
        if (!box.width || !box.height) return false;
        if (!el.matches('svg')) return paint(el) > 0.1;
        return [...el.querySelectorAll(SHAPES)].some((shape) => paint(shape) > 0.1);
      });
    }
    return {
      title: named,
      opacity: Math.round(opacity * 100) / 100,
      dimmest: Math.round(dimmest * 100) / 100,
      part,
      body: painted,
    };
  },

  judge({ slides }) {
    const found = [];
    for (const s of slides.filter((slide) => slide.steps > 0 && slide.zero)) {
      const z = s.zero;
      if (!z.title) {
        found.push({ slide: s.n, place: 'the slide', measure: `built by steps with no title to open on (${s.steps} advance(s))` });
      } else if (z.opacity < IN_VIEW || z.dimmest < IN_VIEW) {
        const whole = `the title is at ${Math.round(z.opacity * 100)}% at beat zero (in view: ${IN_VIEW * 100}% or more)`;
        // A title that is not one tone says which part waits: «de cards.» is at 0%.
        found.push({ slide: s.n, place: z.title, measure: z.dimmest < z.opacity ? `${whole}: «${z.part}» is at ${Math.round(z.dimmest * 100)}%` : whole });
      }
      if (z.body === false) {
        found.push({ slide: s.n, place: '.body', measure: `the body is empty at beat zero: nothing in it is painted before the first of ${s.steps} advance(s)` });
      }
    }
    return found;
  },
};
