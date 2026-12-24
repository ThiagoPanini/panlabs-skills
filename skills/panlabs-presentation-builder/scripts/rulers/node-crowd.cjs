// Ruler: the near misses of a hand-placed diagram that diagram-collision leaves alone (#315).
// A HINT, in two places, on every .diagram host of the slide:
//   crowded  a line of a .node's text within EDGE px of the node's inner edge, the border
//            left out: three lines in a node sized for two rest on its borders
//   grazing  a wire that passes within WIRE px of the ink of a free label, one that is
//            inside no box, without crossing it -- crossing is diagram-collision's failure:
//            a wire that stops 6 px short of a label reads as the label's own
// Both are the kind of defect the eye caught twice in the proof deck (#269) and that no
// number caught. A node clipped to a polygon, the decision's diamond, is not measured: its
// text has the room of the polygon and not of the box around it, and KIT.md § Nó says how
// many characters fit.
//
// WHERE THE LIMITS COME FROM. On the 58 approved slides the closest line of text is 13.8 px
// from a node's edge (the two-line nodes of context-economy 6) and the closest wire is 12 px
// from a label (context-economy 6, kit-examples 15), and the two defects the eye caught stand
// at 5.2 and 5.7 px. Both limits are 8 px: below every approved slide, above both defects.
const EDGE = 8;
const WIRE = 8;

module.exports = {
  output: 'hint',
  repair: `give the text air: grow the node until its text stands ${EDGE} px or more from the edge, and move the label until the wire passes ${WIRE} px or more from it`,
  EDGE,
  WIRE,

  // In the page: for each .diagram host, the nodes with the gap from their text to their edge,
  // and the wires with the gap to the nearest free label.
  inSlide: function (slide) {
    const STEP = 2;
    const INK = 0.74;
    const bound = slide.getBoundingClientRect();
    const scale = bound.width / slide.offsetWidth || 1;
    const place = (r) => ({ left: (r.left - bound.left) / scale, right: (r.right - bound.left) / scale, top: (r.top - bound.top) / scale, bottom: (r.bottom - bound.top) / scale });
    const name = (el) => el.tagName.toLowerCase() + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
    const said = (el, size = 32) => (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, size);
    const shown = (el) => {
      for (let at = el; at && at !== slide.parentElement; at = at.parentElement) {
        const style = getComputedStyle(at);
        if (style.visibility === 'hidden' || style.display === 'none' || parseFloat(style.opacity) === 0) return false;
      }
      return true;
    };
    const clear = (color) => !color || color === 'transparent' || /^rgba\(.*,\s*0\)$/.test(color);
    const ground = getComputedStyle(slide).backgroundColor;
    const tenth = (v) => Math.round(v * 10) / 10;
    const hosts = [];
    for (const host of slide.querySelectorAll('.diagram')) {
      // Every line of text of the host as a rect, and the element that owns it.
      const runs = [];
      const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!node.textContent.trim() || !el || el.closest('script,style,.notes,svg') || !shown(el)) continue;
        const size = parseFloat(getComputedStyle(el).fontSize) * scale;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) {
          if (r.width < 2 || r.height < 2) continue;
          const trim = Math.max(0, (r.height - size * INK) / 2);
          runs.push({ el, text: said(el, 24), whole: place(r), ink: place({ left: r.left, right: r.right, top: r.top + trim, bottom: r.bottom - trim }) });
        }
      }

      const crowded = [];
      for (const node of host.querySelectorAll('.node')) {
        const style = getComputedStyle(node);
        if (!shown(node) || style.clipPath !== 'none') continue;
        const own = runs.filter((r) => node.contains(r.el));
        if (!own.length) continue;
        const border = parseFloat(style.borderTopWidth) || 0;
        const box = place(node.getBoundingClientRect());
        const gap = Math.min(
          Math.min(...own.map((r) => r.whole.top)) - box.top - border,
          box.bottom - border - Math.max(...own.map((r) => r.whole.bottom)),
          Math.min(...own.map((r) => r.whole.left)) - box.left - border,
          box.right - border - Math.max(...own.map((r) => r.whole.right)),
        );
        let lines = 0;
        let last = -Infinity;
        for (const mid of own.map((r) => (r.whole.top + r.whole.bottom) / 2).sort((a, b) => a - b)) {
          if (mid - last > 6) lines += 1;
          last = mid;
        }
        crowded.push({ place: `${name(node)} "${said(node)}"`, gap: tenth(gap), lines });
      }

      // A free label is a line of text inside no box but a zone: a zone holds its name.
      const boxes = [...host.querySelectorAll('*')].filter((el) => {
        if (el.closest('svg') || el.classList.contains('zone') || !shown(el)) return false;
        const style = getComputedStyle(el);
        return (!clear(style.backgroundColor) && style.backgroundColor !== ground) || parseFloat(style.borderTopWidth) > 0 || el.classList.contains('node');
      });
      const free = runs.filter((r) => !boxes.some((box) => box.contains(r.el)));
      const grazing = [];
      for (const wire of host.querySelectorAll('.wires path, .wires line, .wires polyline')) {
        if (!shown(wire) || !free.length) continue;
        const length = wire.getTotalLength();
        const matrix = wire.getScreenCTM();
        let best = { gap: Infinity };
        for (let d = 0; d <= length + STEP; d += STEP) {
          const p = wire.getPointAtLength(Math.min(d, length));
          const q = new DOMPoint(p.x, p.y).matrixTransform(matrix);
          const x = (q.x - bound.left) / scale;
          const y = (q.y - bound.top) / scale;
          for (const r of free) {
            const gap = Math.max(r.ink.left - x, 0, x - r.ink.right, r.ink.top - y, 0, y - r.ink.bottom);
            if (gap < best.gap) best = { gap, text: r.text };
          }
        }
        const shape = wire.getAttribute('d') || wire.getAttribute('points') || ['x1', 'y1', 'x2', 'y2'].map((a) => wire.getAttribute(a)).join(' ');
        grazing.push({ place: `${name(wire)} "${String(shape).trim().replace(/\s+/g, ' ').slice(0, 30)}" by "${best.text}"`, gap: tenth(best.gap) });
      }
      hosts.push({ crowded, grazing });
    }
    return hosts;
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      for (const host of measured || []) {
        for (const c of host.crowded) {
          if (c.gap < EDGE) entries.push({ slide: n, place: c.place, measure: `crowded: ${c.lines} line(s) of text ${c.gap} px from the node's edge (limit ${EDGE})` });
        }
        for (const g of host.grazing) {
          if (g.gap > 0 && g.gap < WIRE) entries.push({ slide: n, place: g.place, measure: `grazing: the wire passes ${g.gap} px from the label's ink (limit ${WIRE})` });
        }
      }
    }
    return entries;
  },
};
