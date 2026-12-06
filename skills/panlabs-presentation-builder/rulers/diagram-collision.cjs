// Ruler: collision in a hand-placed diagram (#286, #315). A FAILURE, by the owner's decision --
// «Slides com essas duas características não deveriam ser entregues». It reads every
// .diagram host on the slide: the boxes drawn in it, the wires of its <svg class="wires">
// and any other stroke an <svg> of the host draws.
//
//   boxes overlap      two boxes overlap by more than BOX_OVERLAP px on both axes
//   loose end          a wire end, of each part of a path that has several, with no box within
//                      END_TO_BOX px and no other wire within END_TO_WIRE px
//   across a box       more than CROSS_MIN px of a wire inside a box shrunk by BOX_INSET,
//                      leaving out END_SKIP px at each end, where a wire meets its box
//   through text       more than TEXT_MIN px of a wire, or of any other stroke of the host (a
//                      ring behind the hub), inside a line's ink shrunk by TEXT_INSET, for
//                      text that is not inside a box
//
// A box is any element of the host outside the svg that is painted apart from the slide,
// has a border, or is a .node, at least MIN_BOX px on each side. A ZONE is a .zone, or a
// box that is not a .node and wholly holds another box: wires may cross its edge, it never
// overlaps what it holds, and a wire end inside it is measured from its edge, not from its
// inside. A .node is never a zone, whatever it holds: a tag inside a node does not open the
// node to a wire. The text of a zone, its name among it, is text like any other; the text
// of a .node belongs to the node. A box clipped to a polygon (the decision's diamond) is
// measured by that polygon, not by the box around it.
//
// The page only measures -- the boxes, each part of each wire as points every 2 px along it,
// the other strokes the same way, the ink of each line of text, all in slide px -- and judge
// holds every threshold, so they are named here once. A place says where in the host's own
// coordinates, the ones the source writes in a node's left and top and in a wire's d. Near
// misses are not this ruler's: text resting on a node's border and a wire a few px from the
// end of a label are node-crowd's hints.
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
const corners = (r) => [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom]];
const toSegment = ([x, y], [ax, ay], [bx, by]) => {
  const dx = bx - ax;
  const dy = by - ay;
  const t = dx || dy ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
const toWire = (point, points) => (points.length === 1 ? Math.hypot(point[0] - points[0][0], point[1] - points[0][1])
  : Math.min(...points.slice(1).map((b, i) => toSegment(point, points[i], b))));
const toOutline = (point, poly) => Math.min(...poly.map((a, i) => toSegment(point, a, poly[(i + 1) % poly.length])));
const inPoly = ([x, y], poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
// The part of `subject` inside the convex polygon `clip`, by Sutherland-Hodgman.
const clipTo = (subject, clip) => {
  const turn = clip.reduce((sum, a, i) => sum + a[0] * clip[(i + 1) % clip.length][1] - clip[(i + 1) % clip.length][0] * a[1], 0) >= 0 ? 1 : -1;
  let kept = subject;
  clip.forEach((a, i) => {
    const b = clip[(i + 1) % clip.length];
    const side = (p) => turn * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
    const next = [];
    kept.forEach((p, k) => {
      const q = kept[(k + 1) % kept.length];
      if (side(p) >= 0) next.push(p);
      if ((side(p) >= 0) !== (side(q) >= 0)) {
        const t = side(p) / (side(p) - side(q));
        next.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    });
    kept = next;
  });
  return kept;
};
// How far a point is from a box: 0 inside it, else the larger of the two axis gaps; for a
// box clipped to a polygon, the distance to the polygon; for a zone, the distance to its
// edge from either side, so an end deep inside a zone is as far from it as it is from the
// edge.
const gapTo = (point, b) => {
  const [x, y] = point;
  const r = b.rect;
  if (b.poly) return inPoly(point, b.poly) ? 0 : toOutline(point, b.poly);
  const out = Math.max(r.left - x, 0, x - r.right, r.top - y, 0, y - r.bottom);
  return b.isZone && within(point, r) ? Math.min(x - r.left, r.right - x, y - r.top, r.bottom - y) : out;
};
// The length of a wire that runs inside the region `contains` tells, counting only the
// stretch from `from` to `to` px along it: the sum of the steps whose two ends are inside.
const lengthInside = (points, contains, from = 0, to = Infinity) => {
  let along = 0;
  let inside = 0;
  for (let i = 1; i < points.length; i += 1) {
    const step = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    if (along >= from && along + step <= to && contains(points[i - 1]) && contains(points[i])) inside += step;
    along += step;
  }
  return inside;
};
const lengthOf = (points) => points.slice(1).reduce((sum, b, i) => sum + Math.hypot(b[0] - points[i][0], b[1] - points[i][1]), 0);
const px = (v) => Math.round(v);

// Every collision of one diagram host, as [place, measure].
function collisions({ boxes: drawn, wires, strokes = [], runs }) {
  const found = [];
  const kept = drawn.map((b, k) => ({ ...b, k })).filter((b) => b.rect.right - b.rect.left >= MIN_BOX && b.rect.bottom - b.rect.top >= MIN_BOX);
  const isBox = new Set(kept.map((b) => b.k));
  // A box holds another when the other lies wholly in it: in its polygon, if it has one.
  const holdsBox = (p, q) => (p.poly ? corners(q.rect).every((c) => inPoly(c, p.poly)) : holds(p.rect, q.rect));
  const zones = new Set(kept.filter((b) => b.zone || (!b.node && kept.some((o) => o !== b && holdsBox(b, o)))).map((b) => b.k));
  kept.forEach((b) => { b.isZone = zones.has(b.k); });
  const nests = (a, b) => a.inside.includes(b.k) || b.inside.includes(a.k);
  const shape = (b) => b.poly || corners(b.rect);

  for (let a = 0; a < kept.length; a += 1) {
    for (let b = a + 1; b < kept.length; b += 1) {
      const p = kept[a];
      const q = kept[b];
      if (holdsBox(p, q) || holdsBox(q, p) || nests(p, q)) continue;
      let across = Math.min(p.rect.right, q.rect.right) - Math.max(p.rect.left, q.rect.left);
      let down = Math.min(p.rect.bottom, q.rect.bottom) - Math.max(p.rect.top, q.rect.top);
      if (p.poly || q.poly) {
        const both = across > BOX_OVERLAP && down > BOX_OVERLAP ? clipTo(shape(p), shape(q)) : [];
        across = both.length ? Math.max(...both.map((c) => c[0])) - Math.min(...both.map((c) => c[0])) : 0;
        down = both.length ? Math.max(...both.map((c) => c[1])) - Math.min(...both.map((c) => c[1])) : 0;
      }
      if (across > BOX_OVERLAP && down > BOX_OVERLAP) found.push([`${p.label} and ${q.label}`, `boxes overlap by ${px(across)}×${px(down)} px`]);
    }
  }

  // The text a stroke runs through: a line's ink, outside every box but a zone.
  const through = (w) => {
    const said = new Set();
    for (const r of runs) {
      if (said.has(r.k) || r.inside.some((k) => isBox.has(k) && !zones.has(k))) continue;
      const inside = lengthInside(w.points, (p) => within(p, inset(r.rect, TEXT_INSET.across, TEXT_INSET.down)));
      if (inside > TEXT_MIN) {
        said.add(r.k);
        found.push([`${w.label} through ${r.label}`, `wire runs ${px(inside)} px through the text`]);
      }
    }
  };

  wires.forEach((w, i) => {
    const length = lengthOf(w.points);
    const others = wires.filter((_, j) => j !== i);
    [w.points[0], w.points[w.points.length - 1]].forEach((end, which) => {
      const nearest = Math.min(Infinity, ...kept.map((b) => gapTo(end, b)));
      if (nearest <= END_TO_BOX || others.some((o) => toWire(end, o.points) < END_TO_WIRE)) return;
      const [x, y] = (w.ends || [])[which] || end;
      found.push([`${w.label} ${which ? 'end' : 'start'} at ${px(x)},${px(y)}`,
        `wire ${which ? 'end' : 'start'} touches nothing: the nearest box is ${nearest === Infinity ? 'none' : px(nearest)} px away`]);
    });
    for (const b of kept) {
      if (zones.has(b.k)) continue;
      const inside = lengthInside(w.points, b.poly
        ? (p) => inPoly(p, b.poly) && toOutline(p, b.poly) > BOX_INSET
        : (p) => within(p, inset(b.rect, BOX_INSET, BOX_INSET)), END_SKIP, length - END_SKIP);
      if (inside > CROSS_MIN) found.push([`${w.label} across ${b.label}`, `wire runs ${px(inside)} px inside the box`]);
    }
    through(w);
  });
  strokes.forEach(through);
  return found;
}

module.exports = {
  output: 'failure',
  repair: 'move the nodes and redraw the wires so boxes stand apart, every wire leaves one box and reaches another, and no wire or ring runs across a box or a line of text',

  // In the page: for each .diagram host on this slide, its boxes, wires and lines of text.
  inSlide: function (slide) {
    const STEP = 2;
    const INK = 0.74;
    const EDGE = 0.01;
    const bound = slide.getBoundingClientRect();
    const scale = bound.width / slide.offsetWidth || 1;
    // The screen px one px of an element's font size is drawn at: the slide's scale, or, inside
    // an svg, the matrix of its viewBox, which already holds the slide's (#313, C-036).
    const drawn = (el) => {
      const matrix = el.namespaceURI === 'http://www.w3.org/2000/svg' && el.getScreenCTM ? el.getScreenCTM() : null;
      return matrix ? Math.hypot(matrix.a, matrix.b) || scale : scale;
    };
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
    // A box clipped to a polygon(): its corners in slide px, or null for any other clip.
    const outline = (el, rect) => {
      const clip = /^polygon\((.*)\)$/.exec(getComputedStyle(el).clipPath);
      if (!clip) return null;
      const corners = clip[1].split(/,(?![^(]*\))/).map((pair) => pair.trim().split(/\s+/)).filter((pair) => pair.length === 2);
      const along = (v, from, size) => (/%$/.test(v) ? from + (parseFloat(v) / 100) * size : /px$|^0$/.test(v) ? from + parseFloat(v) : NaN);
      const poly = corners.map(([x, y]) => [along(x, rect.left, rect.right - rect.left), along(y, rect.top, rect.bottom - rect.top)]);
      return poly.length > 2 && poly.every((c) => c.every(Number.isFinite)) ? poly : null;
    };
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
          poly: outline(el, rect),
          node: el.classList.contains('node'),
          zone: el.classList.contains('zone'),
          inside: els.flatMap((other, k) => (other !== el && other.contains(el) ? [k] : [])),
        };
      });
      // A stroke sampled every STEP px between two distances along it, in slide px.
      const trace = (el, from, to) => {
        const matrix = el.getScreenCTM();
        const at = (d) => {
          const p = el.getPointAtLength(d);
          const q = new DOMPoint(p.x, p.y).matrixTransform(matrix);
          return [(q.x - bound.left) / scale, (q.y - bound.top) / scale];
        };
        const points = [];
        for (let d = from; d < to; d += STEP) points.push(at(d));
        points.push(at(to));
        return points;
      };
      // Where each part of a path that has several starts and ends along it: the length of
      // the path cut after each M or m, which a probe path measures, so a relative m counts.
      const parts = (el) => {
        const total = el.getTotalLength();
        const pieces = (el.tagName.toLowerCase() === 'path' && el.getAttribute('d') || '').match(/[Mm][^Mm]*/g) || [];
        if (pieces.length < 2) return [[0, total]];
        const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        el.parentNode.appendChild(probe);
        const cuts = pieces.map((_, i) => { probe.setAttribute('d', pieces.slice(0, i + 1).join(' ')); return probe.getTotalLength(); });
        probe.remove();
        return cuts.map((cut, i) => [i ? cuts[i - 1] + EDGE : 0, i < cuts.length - 1 ? cut - EDGE : total]).filter(([from, to]) => to > from);
      };
      const wireEls = [...host.querySelectorAll('.wires path, .wires line, .wires polyline')].filter(shown);
      const labeled = (el, label) => ({ label: `${name(el)} "${String(label).trim().replace(/\s+/g, ' ').slice(0, 40)}"` });
      const wires = wireEls.flatMap((wire) => {
        const shape = wire.getAttribute('d') || wire.getAttribute('points')
          || ['x1', 'y1', 'x2', 'y2'].map((a) => wire.getAttribute(a)).join(' ');
        const cut = parts(wire);
        return cut.map(([from, to], i) => ({
          ...labeled(wire, cut.length > 1 ? `${shape} (part ${i + 1} of ${cut.length})` : shape),
          points: trace(wire, from, to),
          // The ends again in the wire's own coordinates, the ones its d attribute is written in.
          ends: [from, to].map((d) => { const p = wire.getPointAtLength(d); return [p.x, p.y]; }),
        }));
      });
      // The other strokes an <svg> of the host draws -- the dashed ring behind a hub -- that
      // only text has to be clear of. Icons are glyphs, and a marker or a pattern is not drawn here.
      const rings = [...host.querySelectorAll('svg circle, svg ellipse, svg rect, svg line, svg path, svg polyline, svg polygon')]
        .filter((el) => !wireEls.includes(el) && !el.closest('defs, pattern, marker, clipPath, mask, symbol, svg.icon') && shown(el) && typeof el.getTotalLength === 'function')
        .filter((el) => { const s = getComputedStyle(el); return s.stroke !== 'none' && !clear(s.stroke) && parseFloat(s.strokeWidth) > 0; });
      const strokes = rings.map((el) => {
        const at = ['cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'd', 'points']
          .filter((a) => el.hasAttribute(a)).map((a) => `${a}=${el.getAttribute(a)}`).join(' ');
        return { ...labeled(el, at), points: trace(el, 0, el.getTotalLength()) };
      });
      const owners = [];
      const runs = [];
      const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!node.textContent.trim() || !el || el.closest('script,style,.notes') || !shown(el)) continue;
        let k = owners.indexOf(el);
        if (k < 0) k = owners.push(el) - 1;
        const size = parseFloat(getComputedStyle(el).fontSize) * drawn(el);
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
      hosts.push({ boxes, wires, strokes, runs });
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
