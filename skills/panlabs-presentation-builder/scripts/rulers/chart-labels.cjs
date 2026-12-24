// Ruler: what the eye catches in a drawn chart and no other ruler measures (#328, from the
// prototype of the deep review of #271). A HINT: it points at the chart and the mark, and the
// self-review judges. The other rulers treat the text of an svg as any text; this one relates
// each text to its mark.
//
// It reads only what charts.py painted: every data mark carries its tooltip (data-tip-label,
// data-tip), so each mark's name and value can be looked for among the chart's own <text>s, and
// the form is read from the start of the svg's aria-label, in the deck's language. Kinds:
//
//   dropped    a mark whose name, or whose value, is painted nowhere in its chart -- or only as a
//              stub of fewer than MIN_STUB letters before an ellipsis («N…»). Only the forms that
//              label every mark; line and spark label a few points on purpose, and the line owes
//              a value to each point only when it writes the others'
//   side       the value texts of one bars or range chart sit on different sides of their bars
//              (measured from the axis when the marks share one); a highlight and a column of
//              values flush on the right edge are the drawer's design, and left out. The values
//              of a line written some above their points, some below
//   adrift     a value that does not sit at its mark: beside a horizontal bar, more than ADRIFT em
//              from its end or off its row; a share part tied to its number by the drawer's
//              hairline; a column value not over its column; a diverging single bar left of the
//              axis whose value is written right of it; a name written above its bar as near the
//              bar above (AMBIG)
//   crowded    two texts of one chart on the same row with less than CROWD em between them (more
//              than text-overlap tolerates is its failure, not this hint)
//   gap        bars and diverging: the largest band between two bars that no text covers, over
//              GAP bar thicknesses (two bars in a tall box read as two loose blocks)
//
// What the assembler says of a drawing (charts.py, UNSAID) is the author's warning at assembly;
// this is the guard at render, which also reads a figure that holds an <svg> of its own and what
// the drawer's estimate of a width got wrong.
//
// Calibrated on the 58 approved slides (no entry), the chart corpus (every entry on a case that
// draws the defect) and the cold runs of the deep review: CROWD sits over the shares the eye
// refused (0.30 em; 0.46 em) and under the approved, which have no pair under 1.5 em; ADRIFT
// clears a zero-width bar's value (2.6 em); GAP sits over the approved (0.8) and the runs the eye
// kept (1.3, 1.4) and under the bars the eye refused (3.1 and 2.8). The page measures every
// candidate with its number; judge holds the thresholds. The form is read from the aria-label in
// Portuguese or in English, the two languages the drawer writes (charts.py, WORDS).
const MIN_STUB = 3;
const ADRIFT = 3.0;
const CROWD = 0.5;
const GAP = 1.5;   // rows: the gap between two bars, in bar thicknesses
const AMBIG = 1.5; // a name above its bar: the next bar must sit this many times farther than its own
const NAMED = new Set(['bars', 'columns', 'waterfall', 'share', 'range', 'diverging', 'slope']);
const SIDED = new Set(['bars', 'range']);

module.exports = {
  output: 'hint',
  repair: 'give the chart the room its labels need -- a wider box, fewer or shorter names, or the number in the prose -- and look at the photo: a label the drawer dropped, moved or squeezed is not on the slide',
  LIMITS: { MIN_STUB, ADRIFT, CROWD, GAP, AMBIG },

  inSlide: function (slide) {
    // Nothing outside this function reaches the page: only its own text is sent there.
    const FORMS = [['Gráfico de barras', 'bars'], ['Gráfico de colunas', 'columns'], ['Gráfico de linha', 'line'],
      ['Gráfico de participação', 'share'], ['Gráfico de inclinação', 'slope'], ['Gráfico em cascata', 'waterfall'],
      ['Gráfico divergente', 'diverging'], ['Gráfico de faixas', 'range'], ['Minigráfico', 'spark'], ['Gráfico de área', 'line'],
      ['Bar chart', 'bars'], ['Column chart', 'columns'], ['Line chart', 'line'], ['Share chart', 'share'],
      ['Slope chart', 'slope'], ['Waterfall chart', 'waterfall'], ['Diverging chart', 'diverging'], ['Range chart', 'range'],
      ['Sparkline', 'spark'], ['Area chart', 'line']];
    const r1 = (v) => Math.round(v * 10) / 10;
    // The numbers a text writes, in the deck's language: 1.234,5 or 1,234.5, with a sign or not.
    const nums = (s) => (String(s).match(/[−-]?\d{1,3}(?:[.,]\d{3})+(?:[.,]\d+)?|[−-]?\d+(?:[.,]\d+)?/g) || [])
      .map((t) => {
        const body = t.replace(/^[−-]/, '');
        const lastDot = body.lastIndexOf('.'); const lastComma = body.lastIndexOf(',');
        const sep = Math.max(lastDot, lastComma);
        const tail = sep < 0 ? '' : body.slice(sep + 1);
        // a separator followed by three digits, and a thousands group before it, is thousands
        const thousands = sep >= 0 && tail.length === 3 && /^\d{1,3}([.,]\d{3})+$/.test(body);
        const digits = thousands ? body.replace(/[.,]/g, '') : (sep < 0 ? body : `${body.slice(0, sep).replace(/[.,]/g, '')}.${tail}`);
        return Math.abs(parseFloat(digits));
      });
    const same = (a, b) => Math.abs(a - b) <= 0.006 * Math.max(Math.abs(a), Math.abs(b)) + 1e-9;
    const charts = [];
    let k = 0;
    for (const svg of slide.querySelectorAll('figure.chart svg[aria-label]')) {
      k += 1;
      const aria = svg.getAttribute('aria-label') || '';
      const hit = FORMS.find(([p]) => aria.startsWith(p));
      if (!hit || !svg.querySelector('[data-tip]')) continue;
      const form = hit[1];
      const texts = [...svg.querySelectorAll('text')].filter((t) => t.textContent.trim()).map((t) => {
        const b = t.getBBox();
        const fs = parseFloat(getComputedStyle(t).fontSize);
        const trim = Math.max(0, (b.height - 0.74 * fs) / 2);
        return { s: t.textContent.trim(), fs, x0: b.x, x1: b.x + b.width, y0: b.y + trim, y1: b.y + b.height - trim };
      });
      const joined = texts.map((t) => t.s).join(' ').replace(/\s+/g, ' ');
      const marks = [...svg.querySelectorAll('[data-tip]')].filter((m) => {
        const cs = getComputedStyle(m);
        return m.getAttribute('pointer-events') !== 'all' && (cs.fill !== 'none' || cs.stroke !== 'none');
      }).map((m) => {
        const b = m.getBBox();
        const style = m.getAttribute('style') || '';
        const label = m.getAttribute('data-tip-label') || '';
        return { label, name: (form === 'diverging' || form === 'slope') ? label.split(' · ')[0] : label,
          value: m.getAttribute('data-tip') || '', hi: /--accent/.test(style),
          x0: b.x, y0: b.y, x1: b.x + b.width, y1: b.y + b.height };
      });
      // the name: painted whole (a wrapped name is consecutive texts), clipped, or not at all
      const nameState = (name) => {
        const n = name.replace(/\s+/g, ' ').trim();
        if (!n) return { state: 'ok' };
        if (texts.some((t) => t.s === n) || joined.includes(n)) return { state: 'ok' };
        for (let i = 0; i < texts.length; i += 1) {
          for (const s of [texts[i].s, i + 1 < texts.length ? `${texts[i].s} ${texts[i + 1].s}` : null]) {
            if (!s || !s.endsWith('…')) continue;
            const stub = s.slice(0, -1).trim();
            if (stub && n.startsWith(stub)) return { state: stub.replace(/[^\p{L}\p{N}]/gu, '').length < 3 ? 'stub' : 'clipped', stub: s };
          }
        }
        return { state: 'missing' };
      };
      const dist = (t, m) => Math.hypot(Math.max(0, m.x0 - t.x1, t.x0 - m.x1), Math.max(0, m.y0 - t.y1, t.y0 - m.y1));
      const seen = marks.map((m) => {
        const want = nums(m.value);
        const cands = want.length ? texts.filter((t) => { const have = nums(t.s); return want.every((w) => have.some((h) => same(w, h))); }) : [];
        cands.sort((a, b) => dist(a, m) - dist(b, m));
        const v = cands[0] || null;
        return { ...m, nm: nameState(m.name), v, d: v ? dist(v, m) : null };
      });
      // the axis: the edge most marks share, if half of them or more share it
      const axisOf = (lo, hi) => {
        for (const key of [lo, hi]) {
          const counts = new Map();
          for (const m of seen) { const e = Math.round(m[key]); counts.set(e, (counts.get(e) || 0) + 1); }
          const [edge, c] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] || [0, 0];
          if (c >= 2 && c >= seen.length / 2) return { key, edge };
        }
        return null;
      };
      const horizontal = (f) => f === 'bars' || f === 'range' || f === 'diverging';
      const axis = horizontal(form) ? axisOf('x0', 'x1') : null;
      // a column of values: two or more value texts flush on one right edge, by design (bars
      // with the name above the bar write the value at the box's right edge)
      const rights = seen.filter((m) => m.v).map((m) => m.v.x1);
      const edge = Math.max(...rights);
      const flush = rights.filter((x) => Math.abs(x - edge) <= 1.5).length;
      const column = flush >= 2 && flush >= rights.length / 2 ? edge : null;
      // the share's hairline: the drawer's own admission that a text could not sit over its part
      const hairs = form === 'share' ? [...svg.querySelectorAll('path:not([data-tip])')]
        .filter((p) => /--rule-strong/.test(p.getAttribute('style') || ''))
        .map((p) => parseFloat((/^M\s*([-\d.]+)/.exec(p.getAttribute('d') || '') || [])[1])) : [];
      const out = seen.map((m) => {
        let side = null; let gap = null; let off = null;
        if (m.v && horizontal(form)) {
          const t = m.v;
          if (t.x0 >= m.x1 - 2) { side = 'after'; gap = t.x0 - m.x1; } else if (t.x1 <= m.x0 + 2) { side = 'before'; gap = m.x0 - t.x1; } else { side = 'on'; gap = 0; }
          if (axis && side !== 'on') {
            // a mark whose start sits on the axis grows away from it: its far end is x1
            const farIsRight = Math.abs(m.x0 - axis.edge) <= 1.5 ? true : Math.abs(m.x1 - axis.edge) <= 1.5 ? false : (m.x0 + m.x1) / 2 > axis.edge;
            side = (side === 'after') === farIsRight ? 'out' : 'in';
          }
          const cy = (t.y0 + t.y1) / 2;
          off = cy < m.y0 - 2 || cy > m.y1 + 2;
        } else if (m.v && (form === 'share' || form === 'columns')) {
          gap = Math.min(m.v.x1, m.x1) - Math.max(m.v.x0, m.x0); // horizontal overlap with its part; <= 0 is past it
        }
        const row = seen.filter((o) => Math.abs((o.y0 + o.y1) / 2 - (m.y0 + m.y1) / 2) <= 2).length;
        const col = column !== null && m.v && Math.abs(m.v.x1 - column) <= 1.5;
        const tied = form === 'share' && m.v && hairs.some((x) => Math.abs(x - (m.v.x0 + 1)) <= 3);
        // line: which side of its point the value is written
        let vside = null;
        if (m.v && form === 'line') vside = (m.v.y0 + m.v.y1) / 2 < (m.y0 + m.y1) / 2 ? 'above' : 'below';
        // the name's text (whole, or the first line of a wrapped one) and how far it sits from its own
        // mark and from the nearest other mark: a name as near the neighbour as its own is ambiguous
        let nown = null; let nnext = null;
        const nt = texts.find((t) => t.s === m.name.trim()) || texts.find((t) => t.s.length >= 3 && m.name.trim().startsWith(t.s));
        if (nt && form === 'bars') {
          const vd = (t, o) => Math.max(0, o.y0 - t.y1, t.y0 - o.y1);
          nown = r1(vd(nt, m));
          const others = seen.filter((o) => o !== m && Math.abs((o.y0 + o.y1) / 2 - (m.y0 + m.y1) / 2) > 2);
          if (others.length) nnext = r1(Math.min(...others.map((o) => vd(nt, o))));
        }
        return { label: m.label, name: m.name, hi: m.hi, single: row === 1, col, tied, nm: m.nm.state, stub: m.nm.stub || null,
          vside, nown, nnext, box: [r1(m.x0), r1(m.y0), r1(m.x1), r1(m.y1)],
          value: m.value, vtext: m.v ? m.v.s : null, fs: m.v ? m.v.fs : null, side, gap: gap === null ? null : r1(gap), off };
      });
      // two texts on the same row, nearer than they would be in prose
      const crowd = [];
      for (let i = 0; i < texts.length; i += 1) {
        for (let j = i + 1; j < texts.length; j += 1) {
          const a = texts[i]; const b = texts[j];
          const down = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
          if (down <= 0.5 * Math.min(a.y1 - a.y0, b.y1 - b.y0)) continue;
          const gap = Math.max(b.x0 - a.x1, a.x0 - b.x1);
          const fs = Math.min(a.fs, b.fs);
          if (gap < 1.5 * fs) crowd.push({ a: a.s.slice(0, 24), b: b.s.slice(0, 24), gap: r1(gap), fs });
        }
      }
      // the rows of a horizontal-bar chart: the gap between consecutive bands against the bar's thickness
      const rows = [];
      if (form === 'bars' || form === 'diverging') {
        const bands = [];
        for (const m of seen) {
          const b = bands.find((o) => Math.abs(o.y0 - m.y0) <= 2 && Math.abs(o.y1 - m.y1) <= 2);
          if (!b) bands.push({ y0: m.y0, y1: m.y1 });
        }
        bands.sort((a, b) => a.y0 - b.y0);
        for (let i = 1; i < bands.length; i += 1) {
          const a = bands[i - 1].y1; const b = bands[i].y0;
          // the largest run of the gap that no text covers: a name written between two bars is not void
          const cover = texts.map((t) => [Math.max(a, t.y0 - 4), Math.min(b, t.y1 + 4)]).filter(([u, v]) => v > u).sort((x, y) => x[0] - y[0]);
          let free = 0; let at = a;
          for (const [u, v] of cover) { free = Math.max(free, u - at); at = Math.max(at, v); }
          free = Math.max(free, b - at);
          rows.push({ gap: r1(b - a), free: r1(free), thick: r1(Math.min(bands[i].y1 - bands[i].y0, bands[i - 1].y1 - bands[i - 1].y0)) });
        }
      }
      charts.push({ k, form, size: [svg.viewBox.baseVal.width, svg.viewBox.baseVal.height], rows, marks: out, crowd });
    }
    return charts;
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      for (const c of measured || []) {
        const where = `chart ${c.k} (${c.form} ${c.size.join('x')})`;
        if (NAMED.has(c.form)) {
          const names = [...new Set(c.marks.filter((m) => m.nm === 'missing' || m.nm === 'stub').map((m) => (m.stub ? `${m.name} as «${m.stub}»` : m.name)))];
          if (names.length) entries.push({ slide: n, place: where, kind: 'dropped', measure: `${names.length} name(s) not painted or cut to a stub: ${names.slice(0, 5).join('; ')}` });
          const vals = c.marks.filter((m) => !m.vtext).map((m) => `${m.label} = ${m.value}`);
          if (vals.length) entries.push({ slide: n, place: where, kind: 'dropped', measure: `${vals.length} of ${c.marks.length} value(s) painted nowhere: ${vals.slice(0, 5).join('; ')}` });
        }
        if (SIDED.has(c.form)) {
          // a highlight may be written on the other side on purpose (range writes it first at the left)
          const sided = c.marks.filter((m) => m.side && m.side !== 'on' && !m.hi && !m.col);
          const by = new Map();
          for (const m of sided) by.set(m.side, [...(by.get(m.side) || []), m]);
          if (by.size > 1) {
            const [major, minor] = [...by.entries()].sort((a, b) => b[1].length - a[1].length);
            entries.push({ slide: n, place: where, kind: 'side', measure: `${minor[1].length} value(s) ${minor[0]} their bar while ${major[1].length} sit ${major[0]}: ${minor[1].map((m) => `«${m.vtext}»${m.hi ? ' (highlight)' : ''}`).join(', ')}` });
          }
          for (const m of c.marks) {
            if (m.col) continue;
            if (m.side && (m.gap > ADRIFT * m.fs || m.off)) entries.push({ slide: n, place: where, kind: 'adrift', measure: `«${m.vtext}» ${m.gap} px from its bar (${(m.gap / m.fs).toFixed(1)} em; limit ${ADRIFT} em)${m.off ? ', off its row' : ''}` });
          }
        }
        if (c.form === 'diverging') {
          // the drawer writes a diverging value in a column at the right edge, by design; what the
          // eye refuses is a bar left of the axis whose value sits right of it
          for (const m of c.marks) {
            if (m.single && m.side === 'in' && !m.col) entries.push({ slide: n, place: where, kind: 'adrift', measure: `«${m.vtext}» is written across the axis, ${m.gap} px from its bar «${m.label}»` });
          }
        }
        if (c.form === 'share') {
          const tied = c.marks.filter((m) => m.tied);
          if (tied.length) entries.push({ slide: n, place: where, kind: 'adrift', measure: `${tied.length} of ${c.marks.length} part(s) tied to their numbers by a hairline: ${tied.map((m) => `«${m.vtext}» (${m.label})`).join(', ')}` });
        }
        if (c.form === 'columns') {
          for (const m of c.marks) {
            if (m.vtext && m.gap !== null && m.gap <= 0) entries.push({ slide: n, place: where, kind: 'adrift', measure: `«${m.vtext}» does not stand over its column «${m.label}» (overlap ${m.gap} px)` });
          }
        }
        if (c.form === 'line') {
          const pts = c.marks.filter((m) => !m.hi);
          const up = pts.filter((m) => m.vside === 'above'); const down = pts.filter((m) => m.vside === 'below');
          if (up.length && down.length) {
            const minor = up.length < down.length ? up : down;
            entries.push({ slide: n, place: where, kind: 'side', measure: `${minor.length} point value(s) ${minor[0].vside} their point while ${pts.length - minor.length} sit ${minor[0].vside === 'above' ? 'below' : 'above'}: ${minor.map((m) => `«${m.vtext}» (${m.label})`).join(', ')}` });
          }
          if (pts.some((m) => m.vtext)) {
            const lost = pts.filter((m) => !m.vtext);
            if (lost.length) entries.push({ slide: n, place: where, kind: 'dropped', measure: `${lost.length} of ${pts.length} point value(s) painted nowhere while the others are: ${lost.map((m) => `${m.label} = ${m.value}`).join('; ')}` });
          }
        }
        if (c.rows && c.rows.length) {
          const worst = c.rows.reduce((a, r) => (r.free / r.thick > a.free / a.thick ? r : a));
          if (worst.free > GAP * worst.thick) entries.push({ slide: n, place: where, kind: 'gap', measure: `${worst.free} px of empty band between two bars of ${worst.thick} px (${(worst.free / worst.thick).toFixed(1)} thicknesses; limit ${GAP}; gap ${worst.gap} px)` });
        }
        if (c.form === 'bars') {
          // a name farther than its value's size from its own bar is not a name written over it (repeated labels match the wrong text)
          const amb = c.marks.filter((m) => m.nown > 0 && m.fs && m.nown <= m.fs && m.nnext !== null && m.nnext < AMBIG * m.nown);
          if (amb.length) entries.push({ slide: n, place: where, kind: 'adrift', measure: `${amb.length} name(s) as near another bar as their own: ${amb.slice(0, 3).map((m) => `«${m.name}» ${m.nown} px from its bar, ${m.nnext} px from the next`).join('; ')}` });
        }
        for (const p of c.crowd) {
          if (p.gap > -3 && p.gap < CROWD * p.fs) entries.push({ slide: n, place: where, kind: 'crowded', measure: `«${p.a}» and «${p.b}» ${p.gap} px apart on one row (${(p.gap / p.fs).toFixed(2)} em; limit ${CROWD} em)` });
        }
      }
    }
    return entries.map(({ slide, place, kind, measure }) => ({ slide, place: `${place} · ${kind}`, measure }));
  },
};
