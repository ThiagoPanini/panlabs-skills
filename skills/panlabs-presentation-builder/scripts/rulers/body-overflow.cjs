// Ruler: text that leaves its own .body (#326). The area between the header strip and the foot is
// the .body's, and a block of text taller than it spills over both neighbours: the top of the
// capitals crosses the header rule and the descenders cross the foot rule, onto the foot's
// own text. The central message of the proof deck's doctrine, 133 characters in a
// .t-statement over a two-column foot, set six lines of 92 px (552 px) in a body of about 520:
// a «q» touched the foot's label, and the check said nothing, because text-overlap trims each
// line to its capitals and out-of-frame asks about the slide's edge, never about the body.
//
// Measured on the block, not on the ink: for every block of visible text inside the .body (the
// nearest ancestor of the text that is not inline), its box against the .body's box. The glyphs
// of a large line stand outside its line box, so the box is the honest measure and a tolerance
// keeps a line's own overhang from being read as a defect. A failure: colliding with the rules
// the shell draws is visible at once, in any composition.
//
// A slide with no .body (a slide built by hand around the shell) is not measured; the blocks
// that are absolutely placed in a .diagram are inside the .body like any other.
const LIMIT = 8;

module.exports = {
  output: 'failure',
  limit: LIMIT,
  repair: 'make the text fit its body: cut the sentence, or drop the foot or the size it sets -- a .t-statement takes six lines of 92 px without a foot and five with one (assets/kit/KIT.md § Papéis de texto says how many characters that is); the header rule and the foot are not room for text',

  // In the page: every block of text whose box leaves the .body's box, in slide px.
  inSlide: function (slide) {
    const body = slide.querySelector('.body');
    if (!body) return { over: [] };
    const bound = slide.getBoundingClientRect();
    const scale = bound.width / slide.offsetWidth || 1;
    const area = body.getBoundingClientRect();
    const shown = (el) => {
      for (let at = el; at && at !== slide.parentElement; at = at.parentElement) {
        const style = getComputedStyle(at);
        if (style.visibility === 'hidden' || style.display === 'none' || parseFloat(style.opacity) === 0) return false;
      }
      return true;
    };
    const label = (el) => el.tagName.toLowerCase()
      + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '')
      + ` "${(el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 32)}"`;
    const blocks = new Set();
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      let el = node.parentElement;
      if (!node.textContent.trim() || !el || el.closest('script,style,.notes,svg') || !shown(el)) continue;
      while (el !== body && getComputedStyle(el).display.startsWith('inline')) el = el.parentElement;
      if (el !== body) blocks.add(el);
    }
    const over = [];
    for (const el of blocks) {
      const r = el.getBoundingClientRect();
      if (!r.height) continue;
      const top = (area.top - r.top) / scale;
      const bottom = (r.bottom - area.bottom) / scale;
      if (top > 0 || bottom > 0) {
        over.push({ place: label(el), top: Math.max(0, top), bottom: Math.max(0, bottom), height: r.height / scale, room: area.height / scale });
      }
    }
    return { over };
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      for (const o of (measured && measured.over) || []) {
        if (o.top <= LIMIT && o.bottom <= LIMIT) continue;
        const sides = [o.top > LIMIT && `${Math.round(o.top)} px over the header rule`, o.bottom > LIMIT && `${Math.round(o.bottom)} px under the body, onto the foot`].filter(Boolean).join(' and ');
        entries.push({ slide: n, place: o.place, measure: `the text is ${Math.round(o.height)} px tall in a body of ${Math.round(o.room)} px: ${sides}` });
      }
    }
    return entries;
  },
};
