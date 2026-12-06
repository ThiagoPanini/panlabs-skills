// Ruler: text over text (#286). Two lines of text that sit on each other are a FAILURE,
// by the owner's decision -- «Slides com essas duas características não deveriam ser
// entregues» -- so overlap stops being a device of composition.
//
// Measured on the ink, not the element: every text node's line rects, each trimmed to
// about cap height around its middle, since a line box is taller than its glyphs, at the
// size the line is DRAWN -- the slide's scale, and an svg's own on top of it (#313, C-036).
// The text a stylesheet writes (#314) is text too, and no text node: a ::before or ::after
// with a string for its content is read by standing a span of its own computed style in its
// place for a moment (a Range reaches no pseudo-element), and its rects are runs like any
// other. Two runs collide when they overlap by more than MIN_WIDTH px across and by more
// than MIN_DEPTH px of ink down: a pixel or two is the touch of type set tight, three or four
// is a descender cutting an ascender, and the eye sees it (#313, C-017: a third of the line
// let two 32 px lines 16 px apart through). Every pair of runs is measured, wherever the two
// sit: two lines of one paragraph whose line-height is smaller than its letters, a child
// pulled over its parent, and the number a stylesheet sets over the line beneath it collide
// like any two (#313, C-018). The kit's own line-heights, 0.86 to 0.9, leave the ink of
// consecutive lines apart, so no pair needs an exemption.
//
// The page only measures and returns every pair of runs that overlap at all; judge holds
// the thresholds, so they are named here once. What is only close -- a word touching
// another, a line set tight under the one above -- stays with the self-review.
const MIN_WIDTH = 3;
const MIN_DEPTH = 2;

module.exports = {
  output: 'failure',
  repair: 'move or shorten one of the two lines so no text sits on another -- give each its own room',

  // In the page: every pair of text runs on this slide whose ink rects overlap, in slide px.
  inSlide: function (slide) {
    const bound = slide.getBoundingClientRect();
    const scale = bound.width / slide.offsetWidth || 1;
    const label = (owner) => {
      const el = owner.host || owner;
      const said = owner.host ? owner.text : el.innerText || el.textContent || '';
      return el.tagName.toLowerCase()
        + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '')
        + `${owner.name || ''} "${said.trim().replace(/\s+/g, ' ').slice(0, 32)}"`;
    };
    const shown = (el) => {
      for (let at = el; at && at !== slide.parentElement; at = at.parentElement) {
        const style = getComputedStyle(at);
        if (style.visibility === 'hidden' || style.display === 'none' || parseFloat(style.opacity) === 0) return false;
      }
      return true;
    };
    // How many screen px one px of the element's font size is drawn at: the slide's scale,
    // or, inside an svg, the matrix that carries its user units to the screen (a viewBox
    // that magnifies or shrinks, turned or not), which already holds the slide's.
    const drawn = (el) => {
      const matrix = el.namespaceURI === 'http://www.w3.org/2000/svg' && el.getScreenCTM ? el.getScreenCTM() : null;
      return matrix ? Math.hypot(matrix.a, matrix.b) || scale : scale;
    };
    // One run per line of each text node (or generated text): an owner is its element, or
    // the pseudo-element it stands for, and the lines of one owner are runs of one `k`.
    const owners = [];
    const runs = [];
    const push = (k, size, rects) => {
      let row = 0;
      for (const r of rects) {
        if (r.width < 2 || r.height < 2) continue;
        const trim = Math.max(0, (r.height - size * 0.74) / 2);
        row += 1;
        runs.push({
          k, row,
          left: (r.left - bound.left) / scale, right: (r.right - bound.left) / scale,
          top: (r.top + trim - bound.top) / scale, bottom: (r.bottom - trim - bound.top) / scale,
        });
      }
    };
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!node.textContent.trim() || !el || el.closest('script,style,.notes') || !shown(el)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      push(owners.push(el) - 1, parseFloat(getComputedStyle(el).fontSize) * drawn(el), range.getClientRects());
    }
    // The generated text: the host is told to drop its own pseudo-element while the probe,
    // a span with the pseudo's computed style, takes its place at the head or the tail.
    const quiet = document.createElement('style');
    quiet.textContent = '[data-probe="before"]::before,[data-probe="after"]::after{content:none!important}';
    document.head.appendChild(quiet);
    try {
      for (const el of [slide, ...slide.querySelectorAll('*')]) {
        if (el instanceof SVGElement || el.closest('script,style,.notes')) continue;
        for (const which of ['before', 'after']) {
          const cs = getComputedStyle(el, `::${which}`);
          const text = [...String(cs.content || '').matchAll(/"((?:[^"\\]|\\.)*)"|attr\(([^)]+)\)/g)]
            .map((m) => (m[2] === undefined ? m[1].replace(/\\(.)/g, '$1') : el.getAttribute(m[2].trim()) || '')).join('');
          if (!text.trim() || cs.display === 'none') continue;
          const size = parseFloat(cs.fontSize) * scale;
          const probe = document.createElement('span');
          for (const prop of cs) if (prop !== 'content' && !/^(animation|transition)/.test(prop)) probe.style.setProperty(prop, cs.getPropertyValue(prop));
          probe.textContent = text;
          el.setAttribute('data-probe', which);
          el.insertBefore(probe, which === 'before' ? el.firstChild : null);
          if (shown(probe)) {
            const range = document.createRange();
            range.selectNodeContents(probe);
            push(owners.push({ host: el, name: `::${which}`, text }) - 1, size, range.getClientRects());
          }
          probe.remove();
          el.removeAttribute('data-probe');
        }
      }
    } finally {
      quiet.remove();
    }
    const pairs = [];
    for (let a = 0; a < runs.length; a += 1) {
      for (let b = a + 1; b < runs.length; b += 1) {
        const p = runs[a];
        const q = runs[b];
        const width = Math.min(p.right, q.right) - Math.max(p.left, q.left);
        const depth = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
        if (width <= 0 || depth <= 0) continue;
        pairs.push({
          a: label(owners[p.k]), b: label(owners[q.k]), key: `${p.k}|${q.k}`, own: p.k === q.k, rows: [p.row, q.row],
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
        if (!(pair.width > MIN_WIDTH && pair.depth > MIN_DEPTH) || said.has(pair.key)) continue;
        said.add(pair.key);
        entries.push({
          slide: n,
          place: pair.own ? `${pair.a}, its lines ${pair.rows[0]} and ${pair.rows[1]}` : `${pair.a} and ${pair.b}`,
          measure: `overlap ${Math.round(pair.width)}×${Math.round(pair.depth)} px, ${Math.round((100 * pair.depth) / pair.line)}% of the smaller line`,
        });
      }
    }
    return entries;
  },
};
