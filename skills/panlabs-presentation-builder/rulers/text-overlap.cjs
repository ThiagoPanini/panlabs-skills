// Ruler: text over text (#286). Two lines of text that sit on each other are a FAILURE,
// by the owner's decision -- «Slides com essas duas características não deveriam ser
// entregues» -- so overlap stops being a device of composition.
//
// Measured on the ink, not the element: every text node's line rects, each trimmed to
// about cap height around its middle, since a line box is taller than its glyphs. Two runs
// collide when they overlap by more than MIN_WIDTH px across and by more than MIN_DEPTH of
// the smaller line's ink height down. A run never collides with one of its own element,
// nor with one whose element holds or is held by its own (a <strong> inside its <p>).
//
// The page only measures and returns every pair of runs that overlap at all; judge holds
// the thresholds, so they are named here once. What is near the threshold -- a word
// touching another, a line close under the one above -- stays with the self-review.
const MIN_WIDTH = 3;
const MIN_DEPTH = 0.34;

module.exports = {
  output: 'failure',
  repair: 'move or shorten one of the two lines so no text sits on another -- give each its own room',

  // In the page: every pair of text runs on this slide whose ink rects overlap, in slide px.
  inSlide: function (slide) {
    const bound = slide.getBoundingClientRect();
    const scale = bound.width / slide.offsetWidth || 1;
    const label = (el) => el.tagName.toLowerCase()
      + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '')
      + ` "${(el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 32)}"`;
    const shown = (el) => {
      for (let at = el; at && at !== slide.parentElement; at = at.parentElement) {
        const style = getComputedStyle(at);
        if (style.visibility === 'hidden' || style.display === 'none' || parseFloat(style.opacity) === 0) return false;
      }
      return true;
    };
    const owners = [];
    const runs = [];
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!node.textContent.trim() || !el || el.closest('script,style,.notes') || !shown(el)) continue;
      let k = owners.indexOf(el);
      if (k < 0) k = owners.push(el) - 1;
      const size = parseFloat(getComputedStyle(el).fontSize) * scale;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        if (r.width < 2 || r.height < 2) continue;
        const trim = Math.max(0, (r.height - size * 0.74) / 2);
        runs.push({
          k,
          left: (r.left - bound.left) / scale, right: (r.right - bound.left) / scale,
          top: (r.top + trim - bound.top) / scale, bottom: (r.bottom - trim - bound.top) / scale,
        });
      }
    }
    const pairs = [];
    for (let a = 0; a < runs.length; a += 1) {
      for (let b = a + 1; b < runs.length; b += 1) {
        const p = runs[a];
        const q = runs[b];
        if (p.k === q.k || owners[p.k].contains(owners[q.k]) || owners[q.k].contains(owners[p.k])) continue;
        const width = Math.min(p.right, q.right) - Math.max(p.left, q.left);
        const depth = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
        if (width <= 0 || depth <= 0) continue;
        pairs.push({
          a: label(owners[p.k]), b: label(owners[q.k]), key: `${p.k}|${q.k}`,
          width, depth, line: Math.min(p.bottom - p.top, q.bottom - q.top),
        });
      }
    }
    return pairs;
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      const said = new Set();
      for (const pair of measured || []) {
        if (!(pair.width > MIN_WIDTH && pair.depth > pair.line * MIN_DEPTH) || said.has(pair.key)) continue;
        said.add(pair.key);
        entries.push({
          slide: n,
          place: `${pair.a} and ${pair.b}`,
          measure: `overlap ${Math.round(pair.width)}×${Math.round(pair.depth)} px, ${Math.round((100 * pair.depth) / pair.line)}% of the smaller line`,
        });
      }
    }
    return entries;
  },
};
