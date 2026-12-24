// Ruler: text or a painted box past the slide's safe margin, still inside the frame (#327).
// kit.css pads the slide 64 px on each side and 48 px at the foot, so content starts at
// x 64 and ends at x 1216 and y 672. out-of-frame fails only what passes the 1280 x 720
// frame; a source line 22 to 31 px past the margin went out twice in cold runs (C2 slide
// 07, C3 slide 08) and only the eye caught it. A HINT: it points at the line or the box and
// says how far.
//
// Measured on each line of text -- the rects of every text node, one per line -- and on
// every element that paints (a background, a border, an image, an svg, a canvas, a video).
// The margin is read from the slide's own padding, so the kit's CSS stays the one place it
// is set. Left out: the header strip, which the assembler writes in the margin on purpose;
// the notes; and a box as wide or as tall as the slide, which is a ground, not a piece. The
// approved slides set the line: none of the 58 reaches OVER px past it.
const OVER = 2;

module.exports = {
  output: 'hint',
  repair: 'bring the line or the piece back inside the slide margin -- shorten the text or narrow the piece, never move it toward the edge',
  OVER,

  // In the page: every line of text and every painted box that passes the margin at all,
  // with how far, in slide px, and the margin it was measured against.
  inSlide: function (slide) {
    const bound = slide.getBoundingClientRect();
    const scale = bound.width / slide.offsetWidth || 1;
    const style = getComputedStyle(slide);
    const margin = {
      left: parseFloat(style.paddingLeft),
      right: slide.offsetWidth - parseFloat(style.paddingRight),
      bottom: slide.offsetHeight - parseFloat(style.paddingBottom),
    };
    const shown = (el) => {
      for (let at = el; at && at !== slide.parentElement; at = at.parentElement) {
        const s = getComputedStyle(at);
        if (s.visibility === 'hidden' || s.display === 'none' || parseFloat(s.opacity) === 0) return false;
      }
      return true;
    };
    const label = (el) => el.tagName.toLowerCase() + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
    const found = [];
    const note = (place, r) => {
      const box = { l: (r.left - bound.left) / scale, r: (r.right - bound.left) / scale, t: (r.top - bound.top) / scale, b: (r.bottom - bound.top) / scale };
      const over = Math.max(margin.left - box.l, box.r - margin.right, box.b - margin.bottom);
      if (over > 0) found.push({ place, over: Math.round(over * 10) / 10, box: [box.l, box.t, box.r, box.b].map(Math.round) });
    };

    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!el || !node.textContent.trim() || el.closest('script,style,.notes,.head,svg') || !shown(el)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        if (r.width < 1 || r.height < 1) continue;
        // One rect per line the node paints: the place names the block and how the node starts.
        note(`${label(el)} "${node.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)}"`, r);
      }
    }

    const clear = (color) => !color || color === 'transparent' || /^rgba\(.*,\s*0\)$/.test(color);
    for (const el of slide.querySelectorAll('*')) {
      if (el.closest('.head,.notes,script,style') || (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') || !shown(el)) continue;
      const s = getComputedStyle(el);
      const paints = !clear(s.backgroundColor) || s.backgroundImage !== 'none'
        || ['Top', 'Right', 'Bottom', 'Left'].some((side) => parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Style`] !== 'none')
        || ['img', 'svg', 'canvas', 'video'].includes(el.tagName.toLowerCase());
      if (!paints) continue;
      const r = el.getBoundingClientRect();
      // A box nearly as wide or as tall as the slide is its own ground, not a piece set on it.
      if (!r.width || !r.height || r.width / scale >= 1270 || r.height / scale >= 710) continue;
      note(label(el), r);
    }
    return { margin, found };
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      if (!measured) continue;
      const { margin, found } = measured;
      for (const f of found) {
        if (f.over > OVER) {
          entries.push({
            slide: n,
            place: f.place,
            measure: `${f.over} px past the safe margin (content runs from x ${margin.left} to ${margin.right} and ends at y ${margin.bottom}; box ${f.box.join(',')}; limit ${OVER})`,
          });
        }
      }
    }
    return entries;
  },
};
