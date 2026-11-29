// Ruler: collision in a hand-placed diagram (#286). A FAILURE, by the owner's decision --
// «Slides com essas duas características não deveriam ser entregues». It reads every
// .diagram host on the slide: the boxes drawn in it and the wires of its <svg class="wires">.
//
//   boxes overlap      two boxes overlap by more than BOX_OVERLAP px on both axes
//   loose end          a wire end with no box within END_TO_BOX px and no other wire
//                      within END_TO_WIRE px
//   across a box       more than CROSS_MIN px of a wire inside a box shrunk by BOX_INSET,
//                      leaving out END_SKIP px at each end, where a wire meets its box
//   through text       more than TEXT_MIN px of a wire inside a line's ink shrunk by
//                      TEXT_INSET, for text that is not inside a box
//
// A box is any element of the host outside the svg that is painted apart from the slide,
// has a border, or is a .node, at least MIN_BOX px on each side. A box that wholly holds
// another is a ZONE: wires may cross its edge, and it never overlaps what it holds.
//
// The page only measures -- the boxes, each wire as points every 2 px along it, the ink of
// each line of text, all in slide px -- and judge holds every threshold, so they are named
// here once. A place says where in the host's own coordinates, the ones the source writes
// in a node's left and top and in a wire's d. Near misses are not measured: text resting on
// a node's border, a wire a few px from the end of a label. The self-review catches those
// by eye.
const BOX_OVERLAP = 2;
const END_TO_BOX = 20;
const END_TO_WIRE = 5;
const END_SKIP = 10;
const BOX_INSET = 4;
const CROSS_MIN = 4;
const TEXT_INSET = { across: 1, down: 2 };
const TEXT_MIN = 2;
const MIN_BOX = 12;
const HOLD_SLACK = 1;

const holds = (p, q) => p.left <= q.left + HOLD_SLACK && p.top <= q.top + HOLD_SLACK
  && p.right >= q.right - HOLD_SLACK && p.bottom >= q.bottom - HOLD_SLACK;
const inset = (r, x, y) => ({ left: r.left + x, right: r.right - x, top: r.top + y, bottom: r.bottom - y });
const within = ([x, y], r) => x > r.left && x < r.right && y > r.top && y < r.bottom;
// How far a point is from a box, the larger of the two axis gaps: 0 inside it.
const gap = ([x, y], r) => Math.max(r.left - x, 0, x - r.right, r.top - y, 0, y - r.bottom);
const toSegment = ([x, y], [ax, ay], [bx, by]) => {
  const dx = bx - ax;
  const dy = by - ay;
  const t = dx || dy ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
const toWire = (point, points) => (points.length === 1 ? Math.hypot(point[0] - points[0][0], point[1] - points[0][1])
  : Math.min(...points.slice(1).map((b, i) => toSegment(point, points[i], b))));
// The length of a wire that runs inside `rect`, counting only the stretch from `from` to
// `to` px along it: the sum of the steps whose two ends are both inside.
const lengthInside = (points, rect, from = 0, to = Infinity) => {
  let along = 0;
  let inside = 0;
  for (let i = 1; i < points.length; i += 1) {
    const step = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    if (along >= from && along + step <= to && within(points[i - 1], rect) && within(points[i], rect)) inside += step;
    along += step;
  }
  return inside;
};
const lengthOf = (points) => points.slice(1).reduce((sum, b, i) => sum + Math.hypot(b[0] - points[i][0], b[1] - points[i][1]), 0);
const px = (v) => Math.round(v);

// Every collision of one diagram host, as [place, measure].
function collisions({ boxes: drawn, wires, runs }) {
  const found = [];
  const kept = drawn.map((b, k) => ({ ...b, k })).filter((b) => b.rect.right - b.rect.left >= MIN_BOX && b.rect.bottom - b.rect.top >= MIN_BOX);
  const isBox = new Set(kept.map((b) => b.k));
  const zones = new Set(kept.filter((b) => kept.some((o) => o !== b && holds(b.rect, o.rect))).map((b) => b.k));
  const nests = (a, b) => a.inside.includes(b.k) || b.inside.includes(a.k);

  for (let a = 0; a < kept.length; a += 1) {
    for (let b = a + 1; b < kept.length; b += 1) {
      const p = kept[a];
      const q = kept[b];
      if (holds(p.rect, q.rect) || holds(q.rect, p.rect) || nests(p, q)) continue;
      const across = Math.min(p.rect.right, q.rect.right) - Math.max(p.rect.left, q.rect.left);
      const down = Math.min(p.rect.bottom, q.rect.bottom) - Math.max(p.rect.top, q.rect.top);
      if (across > BOX_OVERLAP && down > BOX_OVERLAP) found.push([`${p.label} and ${q.label}`, `boxes overlap by ${px(across)}×${px(down)} px`]);
    }
  }

  wires.forEach((w, i) => {
    const length = lengthOf(w.points);
    const others = wires.filter((_, j) => j !== i);
    [w.points[0], w.points[w.points.length - 1]].forEach((end, which) => {
      const nearest = Math.min(Infinity, ...kept.map((b) => gap(end, b.rect)));
      if (nearest <= END_TO_BOX || others.some((o) => toWire(end, o.points) < END_TO_WIRE)) return;
      const [x, y] = (w.ends || [])[which] || end;
      found.push([`${w.label} ${which ? 'end' : 'start'} at ${px(x)},${px(y)}`,
        `wire ${which ? 'end' : 'start'} touches nothing: the nearest box is ${nearest === Infinity ? 'none' : px(nearest)} px away`]);
    });
    for (const b of kept) {
      if (zones.has(b.k)) continue;
      const inside = lengthInside(w.points, inset(b.rect, BOX_INSET, BOX_INSET), END_SKIP, length - END_SKIP);
      if (inside > CROSS_MIN) found.push([`${w.label} across ${b.label}`, `wire runs ${px(inside)} px inside the box`]);
    }
    const said = new Set();
    for (const r of runs) {
      if (said.has(r.k) || r.inside.some((k) => isBox.has(k))) continue;
      const inside = lengthInside(w.points, inset(r.rect, TEXT_INSET.across, TEXT_INSET.down));
      if (inside > TEXT_MIN) {
        said.add(r.k);
        found.push([`${w.label} through ${r.label}`, `wire runs ${px(inside)} px through the text`]);
      }
    }
  });
  return found;
}

module.exports = {
  output: 'failure',
  repair: 'move the nodes and redraw the wires so boxes stand apart, every wire leaves one box and reaches another, and no wire runs across a box or a line of text',

  // In the page: for each .diagram host on this slide, its boxes, wires and lines of text.
  inSlide: function (slide) {
    const STEP = 2;
    const INK = 0.74;
    const bound = slide.getBoundingClientRect();
    const scale = bound.width / slide.offsetWidth || 1;
    const place = (r) => ({ left: (r.left - bound.left) / scale, right: (r.right - bound.left) / scale, top: (r.top - bound.top) / scale, bottom: (r.bottom - bound.top) / scale });
    const name = (el) => el.tagName.toLowerCase() + (el.classList && el.classList.length ? `.${[...el.classList].join('.')}` : '');
    const said = (el) => (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 32);
    const shown = (el) => {
      for (let at = el; at && at !== slide.parentElement; at = at.parentElement) {
        const style = getComputedStyle(at);
        if (style.visibility === 'hidden' || style.display === 'none' || parseFloat(style.opacity) === 0) return false;
      }
      return true;
    };
    const clear = (color) => !color || color === 'transparent' || /^rgba\(.*,\s*0\)$/.test(color);
    const ground = getComputedStyle(slide).backgroundColor;
    const hosts = [];
    for (const host of slide.querySelectorAll('.diagram')) {
      const origin = place(host.getBoundingClientRect());
      const els = [...host.querySelectorAll('*')].filter((el) => {
        if (el.closest('svg') || !shown(el)) return false;
        const style = getComputedStyle(el);
        return (!clear(style.backgroundColor) && style.backgroundColor !== ground) || parseFloat(style.borderTopWidth) > 0 || el.classList.contains('node');
      });
      const boxes = els.map((el) => {
        const rect = place(el.getBoundingClientRect());
        const text = said(el);
        return {
          label: text ? `${name(el)} "${text}"` : `${name(el)} at ${Math.round(rect.left - origin.left)},${Math.round(rect.top - origin.top)}`,
          rect,
          inside: els.flatMap((other, k) => (other !== el && other.contains(el) ? [k] : [])),
        };
      });
      const wires = [...host.querySelectorAll('.wires path, .wires line, .wires polyline')].filter(shown).map((wire) => {
        const length = wire.getTotalLength();
        const matrix = wire.getScreenCTM();
        const at = (d) => {
          const p = wire.getPointAtLength(d);
          const q = new DOMPoint(p.x, p.y).matrixTransform(matrix);
          return [(q.x - bound.left) / scale, (q.y - bound.top) / scale];
        };
        const points = [];
        for (let d = 0; d < length; d += STEP) points.push(at(d));
        points.push(at(length));
        const shape = wire.getAttribute('d') || wire.getAttribute('points')
          || ['x1', 'y1', 'x2', 'y2'].map((a) => wire.getAttribute(a)).join(' ');
        // The ends again in the wire's own coordinates, the ones its d attribute is written in.
        const ends = [0, length].map((d) => { const p = wire.getPointAtLength(d); return [p.x, p.y]; });
        return { label: `${name(wire)} "${String(shape).trim().replace(/\s+/g, ' ').slice(0, 40)}"`, points, ends };
      });
      const owners = [];
      const runs = [];
      const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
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
          const trim = Math.max(0, (r.height - size * INK) / 2);
          runs.push({
            k,
            label: `${name(el)} "${said(el)}"`,
            rect: place({ left: r.left, right: r.right, top: r.top + trim, bottom: r.bottom - trim }),
            inside: els.flatMap((box, j) => (box.contains(el) ? [j] : [])),
          });
        }
      }
      hosts.push({ boxes, wires, runs });
    }
    return hosts;
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      const said = new Set();
      for (const host of measured || []) {
        for (const [place, measure] of collisions(host)) {
          if (said.has(place)) continue;
          said.add(place);
          entries.push({ slide: n, place, measure });
        }
      }
    }
    return entries;
  },
};
