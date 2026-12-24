// Ruler: a slide that paints nothing (#317). A <section class="slide"> that holds only its
// presenter note -- or only a wrapper with no text, image or shape in it -- reaches the
// stage as the header strip over a bare background: "FALAS 11 / 12" on black. The
// assembler has nothing to warn about (the note exists), and underfilled-area skips a
// slide with no .title and no .body on purpose, to spare a cover, a transition and a
// quote. So this one asks only whether anything is painted outside the strip -- never for
// a .title or a .body -- and a slide where nothing is, is a FAILURE: in any composition
// it is the most visible defect there is.
//
// What counts as painted: a visible text, an image, a canvas, a video, a shape of an svg
// with a fill or a stroke, and a box with a background or a border. The header strip
// (.head) and the presenter note do not count: the strip is on every slide.
module.exports = {
  output: 'failure',
  repair: 'put the slide\'s content in the section -- a title and a body, or at least a line of text or a figure -- or take the empty section out of the deck: a slide that paints only the header strip has nothing to show',

  // In the page: how many painted things the slide holds outside its header strip.
  inSlide: function (slide) {
    const shapes = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'image', 'use']);
    const shown = (el) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    let painted = 0;
    const skip = (el) => el.closest('.head, .notes, script, style');
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (node.textContent.trim() && !skip(el) && shown(el)) painted += 1;
    }
    for (const el of slide.querySelectorAll('*')) {
      if (skip(el) || !shown(el)) continue;
      const tag = el.tagName.toLowerCase();
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      if (el instanceof SVGElement) {
        const s = getComputedStyle(el);
        const fills = s.fill !== 'none' && parseFloat(s.fillOpacity) > 0;
        const strokes = s.stroke !== 'none' && parseFloat(s.strokeWidth) > 0 && parseFloat(s.strokeOpacity) > 0;
        if (shapes.has(tag) && (fills || strokes || tag === 'image')) painted += 1;
      } else if (['img', 'canvas', 'video'].includes(tag)) {
        painted += 1;
      } else {
        const s = getComputedStyle(el);
        const edge = ['Top', 'Right', 'Bottom', 'Left'].some((side) => parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Style`] !== 'none');
        if (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none' || edge) painted += 1;
      }
    }
    return { painted };
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      if (measured && measured.painted === 0) entries.push({ slide: n, place: 'the slide', measure: 'the slide paints nothing but its header strip' });
    }
    return entries;
  },
};
