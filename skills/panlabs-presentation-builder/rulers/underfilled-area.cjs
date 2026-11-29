// Ruler: a content area left mostly empty (#287). kit/kit.css: the content area starts
// right under the subtitle and is filled, never a small block with a void around it. A
// HINT, up to three per slide, all placed on the body:
//   height  what the body paints spans under HEIGHT_MIN % of its height
//   width   ... under WIDTH_MIN % of its width
//   foot    over FOOT_ABOVE px empty above the content with under FOOT_BELOW px below it:
//           the content sits at the foot, the subtitle floating over a gap
// The approved slides set the lines: the kit's example 16-numbers-gap fills 66% of the
// height, which is why HEIGHT_MIN came down to 62.
//
// Only a slide with a title and a .body is measured: a cover, a transition or a quote
// has no content area to fill. What the body paints is the union of the boxes of its
// visible elements that paint: an element that owns text, has a background, a border or
// a background image, an image, a canvas or a video, and every shape of an svg.
const HEIGHT_MIN = 62;
const WIDTH_MIN = 65;
const FOOT_ABOVE = 70;
const FOOT_BELOW = 20;

module.exports = {
  output: 'hint',
  repair: 'fill the content area: grow the figure, spread the pieces over the body, or use .body.center for one figure -- never a small block with a void around it',
  HEIGHT_MIN,
  WIDTH_MIN,
  FOOT_ABOVE,
  FOOT_BELOW,

  // In the page: the body's box and the box of what it paints, in px.
  inSlide: function (slide) {
    const body = slide.querySelector('.body');
    if (!body || !slide.querySelector('.title')) return null;
    const shapes = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'image', 'use']);
    const area = body.getBoundingClientRect();
    let top = Infinity; let bottom = -Infinity; let left = Infinity; let right = -Infinity;
    for (const el of body.querySelectorAll('*')) {
      const tag = el.tagName.toLowerCase();
      let paints;
      if (el instanceof SVGElement) paints = shapes.has(tag);
      else {
        const s = getComputedStyle(el);
        paints = ['img', 'canvas', 'video'].includes(tag)
          || [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())
          || s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none'
          || ['Top', 'Right', 'Bottom', 'Left'].some((side) => parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Style`] !== 'none');
      }
      if (!paints || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom); left = Math.min(left, r.left); right = Math.max(right, r.right);
    }
    if (!(bottom > top)) return null;
    return { place: `${body.tagName.toLowerCase()}.${[...body.classList].join('.')}`, height: (bottom - top) / area.height, width: (right - left) / area.width, above: top - area.top, below: area.bottom - bottom };
  },

  judge({ slides }) {
    const entries = [];
    const pct = (x) => `${Math.round(x * 100)}%`;
    for (const { n, measured: m } of slides) {
      if (!m) continue;
      const gaps = `${Math.round(m.above)} px empty above, ${Math.round(m.below)} below`;
      if (m.height * 100 < HEIGHT_MIN) entries.push({ slide: n, place: m.place, measure: `the content fills ${pct(m.height)} of the body's height, under ${HEIGHT_MIN}% (${gaps})` });
      if (m.width * 100 < WIDTH_MIN) entries.push({ slide: n, place: m.place, measure: `the content fills ${pct(m.width)} of the body's width, under ${WIDTH_MIN}%` });
      if (m.above > FOOT_ABOVE && m.below < FOOT_BELOW) entries.push({ slide: n, place: m.place, measure: `the content sits at the foot: ${gaps} (over ${FOOT_ABOVE} above with under ${FOOT_BELOW} below)` });
    }
    return entries;
  },
};
