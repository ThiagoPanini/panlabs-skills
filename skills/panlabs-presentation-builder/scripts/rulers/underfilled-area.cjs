// Ruler: a content area left mostly empty (#287, rewritten in #317). assets/kit/kit.css: the
// content area starts right under the subtitle and is filled, never a small block with a
// void around it. A HINT, up to four per slide, all placed on the body unless said:
//   height     what the body paints spans under HEIGHT_MIN % of its height
//   width      ... under WIDTH_MIN % of its width
//   hangs low  the content starts HANG_ABOVE px or more under the top of the body and
//              HANG_LOPSIDED px further from the top than its foot is from the foot's
//              edge: the content hangs at the bottom with the void on top, the subtitle
//              floating over a gap. A figure centred in the body leaves the same void on
//              both sides and is not this one
//   gap        on a declared chart: its marks leave a hole inside it over CHART_GAP_MAX %
//              of its height -- two bars in a tall box, the void between them, which the
//              extent of the box would still call full
// and one on the slide when it has a title and no .body: the content area is not marked,
// so nothing can be measured.
// The approved slides set the lines: the kit's example 16-numbers-gap fills 66% of the
// height, which is why HEIGHT_MIN came down to 62.
//
// WHAT THE BODY PAINTS is what is inked, not what is boxed (#317). It was the union of the
// boxes of everything with a text, a background, a border or a shape, so a card stretched
// to the body with one word in it, a panel the size of the body, an svg whose rect has
// fill="none" and the columns of a slide with two dividers all read as a full body: the
// void was inside the frame. Now the ink is: each line of a text (the box of its glyph
// run, from Range.getClientRects, not the box of the paragraph), an image, a canvas, a
// video, a shape of an svg with a fill or a stroke, and a box with a background or a border
// that holds nothing else inked -- a bar, a rule, an empty figure. A box that frames other
// ink is a frame, and what it adds depends on how full it is: a frame with a background (a
// card, a panel, a node) counts as a whole when its ink spans FRAME_FILL of its height,
// and only by its ink when it does not -- a card stretched over the body with one word is
// not content; a frame with only a border (a column with a divider, a row of .rows) never
// counts, what is inside it does. The approved slides set FRAME_FILL: the emptiest of their
// frames is a row at 20%, and the stretched card of the plant is at 9%.
//
// Only a slide with a title is measured: a cover, a transition or a quote has no title and
// no content area to fill.
const HEIGHT_MIN = 62;
const WIDTH_MIN = 65;
const HANG_ABOVE = 40;
const HANG_LOPSIDED = 24;
const FRAME_FILL = 0.15;
const CHART_GAP_MAX = 35;

// One repair per kind of hint: what a repair names, the ruler must accept (its proof plants
// each exit). It said .body.center for every kind, and a strip of numbers centred in a body
// kept its height hint -- the session obeyed the line and spent a pass. check.cjs prints the
// ruler's `repair` and writes it on every entry, so the kinds are joined in one short line.
const REPAIRS = {
  height: 'grow the figure or spread the pieces over the body',
  width: 'widen the block or put a piece beside it',
  'hangs low': 'start the content right under the subtitle, or centre it with .body.center',
  gap: 'give the chart more marks to fill the height between them',
  'no body': 'put the content in a .body and say how it is arranged (.center, .spread, .row or a .grid)',
};

// A share of the body, one decimal, rounded DOWN: 61.998% is "61.9%", never "62.0%" beside
// a line of "under 62%".
const pct = (x) => `${(Math.floor(x * 1000) / 10).toFixed(1)}%`;

module.exports = {
  output: 'hint',
  repair: `fill the content area, never a small block with a void around it -- ${Object.entries(REPAIRS).map(([kind, line]) => `${kind}: ${line}`).join('; ')}`,
  repairs: REPAIRS,
  HEIGHT_MIN,
  WIDTH_MIN,
  HANG_ABOVE,
  HANG_LOPSIDED,
  FRAME_FILL,
  CHART_GAP_MAX,

  // In the page: the body's box, the boxes of its ink and of its frames, and the holes of its
  // charts, in px from the body's top left; { noBody: true } for a slide with a title and no
  // .body; null for a slide with no title.
  inSlide: function (slide) {
    if (!slide.querySelector('.title')) return null;
    const body = slide.querySelector('.body');
    if (!body) return { noBody: true };
    const area = body.getBoundingClientRect();
    const shapes = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'image', 'use']);
    const shown = (el) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const box = (r) => ({ top: r.top - area.top, bottom: r.bottom - area.top, left: r.left - area.left, right: r.right - area.left });
    // The boxes of the ink under `root`: lines of text, images, svg shapes with a fill or a stroke.
    const inkOf = (root) => {
      const found = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!node.textContent.trim() || el.closest('svg') || !shown(el)) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) if (r.width && r.height) found.push(box(r));
      }
      for (const el of root.querySelectorAll('*')) {
        const tag = el.tagName.toLowerCase();
        let paints = false;
        if (el instanceof SVGElement) {
          if (shapes.has(tag) && shown(el)) {
            const s = getComputedStyle(el);
            paints = tag === 'image' || (s.fill !== 'none' && parseFloat(s.fillOpacity) > 0)
              || (s.stroke !== 'none' && parseFloat(s.strokeWidth) > 0 && parseFloat(s.strokeOpacity) > 0);
          }
        } else paints = ['img', 'canvas', 'video'].includes(tag) && shown(el);
        const r = el.getBoundingClientRect();
        if (paints && r.width && r.height) found.push(box(r));
      }
      return found;
    };
    const ink = inkOf(body);
    // The boxes with a surface: one with no ink inside is a mark (a bar, a rule, an empty
    // figure) and counts as ink; one with ink inside is a frame, and the judge decides.
    const frames = [];
    for (const el of body.querySelectorAll('*')) {
      if (el instanceof SVGElement || !shown(el)) continue;
      const s = getComputedStyle(el);
      const fill = s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none';
      const edge = ['Top', 'Right', 'Bottom', 'Left'].some((side) => parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Style`] !== 'none');
      const r = el.getBoundingClientRect();
      if ((!fill && !edge) || !r.width || !r.height) continue;
      const inside = inkOf(el);
      if (!inside.length) ink.push(box(r));
      else if (fill) frames.push({ ...box(r), span: Math.max(...inside.map((b) => b.bottom)) - Math.min(...inside.map((b) => b.top)) });
    }
    // The hole inside each declared chart: the tallest stretch of its height with no ink.
    const holes = [];
    for (const figure of body.querySelectorAll('figure.chart')) {
      const svg = figure.querySelector('svg');
      const bands = inkOf(figure).map((b) => [b.top, b.bottom]).sort((a, b) => a[0] - b[0]);
      let hole = 0;
      let end = -Infinity;
      for (const [from, to] of bands) { if (end > -Infinity && from > end) hole = Math.max(hole, from - end); end = Math.max(end, to); }
      if (svg && hole > 0) holes.push({ hole, height: svg.getBoundingClientRect().height });
    }
    return { place: `${body.tagName.toLowerCase()}.${[...body.classList].join('.')}`, height: area.height, width: area.width, ink, frames, holes };
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured: m } of slides) {
      if (!m) continue;
      if (m.noBody) {
        entries.push({ slide: n, place: 'the slide', measure: 'the slide has a title and no .body: the content area is not marked, so it cannot be measured' });
        continue;
      }
      // What the body paints: the ink, and the frames the ink fills enough to count whole.
      const boxes = [...m.ink, ...m.frames.filter((f) => f.span / (f.bottom - f.top) >= FRAME_FILL)];
      if (boxes.length) {
        const top = Math.min(...boxes.map((b) => b.top));
        const bottom = Math.max(...boxes.map((b) => b.bottom));
        const filledHeight = (bottom - top) / m.height;
        const filledWidth = (Math.max(...boxes.map((b) => b.right)) - Math.min(...boxes.map((b) => b.left))) / m.width;
        const above = top;
        const below = m.height - bottom;
        const gaps = `${Math.round(above)} px empty above, ${Math.round(below)} below`;
        if (filledHeight * 100 < HEIGHT_MIN) entries.push({ slide: n, place: m.place, measure: `the content fills ${pct(filledHeight)} of the body's height, under ${HEIGHT_MIN}% (${gaps})` });
        if (filledWidth * 100 < WIDTH_MIN) entries.push({ slide: n, place: m.place, measure: `the content fills ${pct(filledWidth)} of the body's width, under ${WIDTH_MIN}%` });
        if (above >= HANG_ABOVE && above - below >= HANG_LOPSIDED) entries.push({ slide: n, place: m.place, measure: `the content hangs low: ${gaps} (limit: ${HANG_ABOVE} px above and ${HANG_LOPSIDED} more than below)` });
      }
      for (const c of m.holes) {
        if (c.hole / c.height * 100 > CHART_GAP_MAX) entries.push({ slide: n, place: 'figure.chart', measure: `the chart leaves ${Math.round(c.hole)} px empty between its marks, ${pct(c.hole / c.height)} of its height, over ${CHART_GAP_MAX}%` });
      }
    }
    return entries;
  },
};
