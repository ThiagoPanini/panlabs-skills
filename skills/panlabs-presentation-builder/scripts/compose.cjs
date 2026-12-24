// The composition report (#331): what the browser painted on each slide, said in text, so the
// self-review reads a thousand tokens where a photo costs twenty thousand. It is not a ruler:
// it judges nothing and never moves the verdict. check.cjs runs it on every slide in its final
// state, writes the lines to slides[].composition in check.json and prints them before the
// verdict. The rulers point at what is wrong; this says how the slide is laid out, for the
// defect no ruler has a limit for -- a caption that breaks before «de vaga», a row whose
// third card runs a line longer, a body that hangs 107 px under its subtitle.
//
// Per slide it says, from what the browser laid out and never from the markup:
//   vertical  where the head ends (the last line of the title and the subtitle), where the
//             body's ink starts and ends and how far that is from the head and from the slide's
//             bottom margin, and where the source line starts
//   wrapped   every block of HTML text that wraps into two lines or more: its class and size,
//             the word each line ends on, the words of the last line, and how wide the last
//             line is against the widest
//   rows      blocks of the same class whose first lines start at the same height and whose
//             line counts differ -- the card that runs a line longer than its neighbours
//   one-line  blocks of one line are only counted
// Text in an svg (a chart's labels, a diagram's captions) is not read here: the chart-labels
// and diagram rulers own it.
//
// inSlide runs IN THE PAGE (it cannot name a constant of this module), and `lines` runs in
// Node on what it returned.
const WRAPPED_MAX = 10;

// How many words of a last line are spelled out before it is cut in the middle.
const WORDS_SHOWN = 6;

module.exports = {
  WRAPPED_MAX,

  inSlide: function (slide) {
    const bound = slide.getBoundingClientRect();
    const scale = bound.width / slide.offsetWidth || 1;
    const place = (r) => ({ l: (r.left - bound.left) / scale, r: (r.right - bound.left) / scale, t: (r.top - bound.top) / scale, b: (r.bottom - bound.top) / scale });
    const shown = (el) => {
      for (let at = el; at && at !== slide.parentElement; at = at.parentElement) {
        const style = getComputedStyle(at);
        if (style.visibility === 'hidden' || style.display === 'none' || parseFloat(style.opacity) === 0) return false;
      }
      return true;
    };
    const skip = (el) => !!el.closest('script,style,.notes,.head,svg');
    // The block that lays a piece of text out: the nearest ancestor that is not inline.
    const blockOf = (el) => {
      for (let at = el; at && at !== slide; at = at.parentElement) {
        const display = getComputedStyle(at).display;
        if (display !== 'inline' && display !== 'contents') return at;
      }
      return slide;
    };
    const classes = (el) => (el.classList && el.classList.length ? [...el.classList] : []);
    const label = (el) => el.tagName.toLowerCase() + classes(el).slice(0, 2).map((c) => `.${c}`).join('');

    // Every visible word of the slide's HTML text with its box, grouped by the block that holds it.
    const byBlock = new Map();
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!el || skip(el) || !node.textContent.trim() || !shown(el)) continue;
      const block = blockOf(el);
      if (!byBlock.has(block)) byBlock.set(block, []);
      for (const m of node.textContent.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
        if (!rects.length) continue;
        const first = place(rects[0]);
        const last = place(rects[rects.length - 1]);
        byBlock.get(block).push({ text: m[0], l: first.l, r: last.r, t: first.t, b: first.b, size: parseFloat(getComputedStyle(el).fontSize) });
      }
    }

    // The words of a block, in reading order, cut into the lines the browser painted: a word
    // opens a line when it starts left of where the last one ended and lower than half of it.
    const cut = (words) => {
      const out = [];
      for (const w of words) {
        const h = w.b - w.t;
        const cur = out[out.length - 1];
        const prev = cur && cur.words[cur.words.length - 1];
        const cy = (w.t + w.b) / 2;
        if (!cur || (w.l < prev.r - 0.5 && cy > cur.cy + 0.25 * Math.min(h, cur.h)) || cy > cur.b) {
          out.push({ words: [w], t: w.t, b: w.b, l: w.l, r: w.r, cy, h });
        } else {
          cur.words.push(w);
          cur.t = Math.min(cur.t, w.t);
          cur.b = Math.max(cur.b, w.b);
          cur.r = Math.max(cur.r, w.r);
        }
      }
      return out;
    };
    // A block with no word that got a painted rectangle has no line to report: it is left out.
    const blocks = [...byBlock.entries()].filter(([, words]) => words.length).map(([el, words]) => {
      const lines = cut(words);
      return { el, lines, size: Math.max(...words.map((w) => w.size)), top: lines[0].t, bottom: lines[lines.length - 1].b };
    });

    const wrapped = [];
    let one = 0;
    for (const b of blocks) {
      if (b.lines.length < 2) { one += 1; continue; }
      const widest = Math.max(...b.lines.map((l) => l.r - l.l));
      const last = b.lines[b.lines.length - 1];
      wrapped.push({
        label: label(b.el),
        size: Math.round(b.size),
        lines: b.lines.length,
        ends: b.lines.slice(0, -1).map((l) => l.words[l.words.length - 1].text),
        last: last.words.map((w) => w.text),
        lastPct: Math.round((100 * (last.r - last.l)) / widest),
        top: Math.round(b.top),
      });
    }

    // Siblings: blocks of one class that start at the same height, in groups whose first
    // lines are within 4 px of each other.
    const rows = [];
    const byClass = new Map();
    for (const b of blocks) {
      const key = b.el.tagName + classes(b.el).join('.');
      if (!byClass.has(key)) byClass.set(key, []);
      byClass.get(key).push(b);
    }
    for (const group of byClass.values()) {
      group.sort((x, y) => x.top - y.top);
      let row = [];
      const close = () => {
        if (row.length > 1 && new Set(row.map((b) => b.lines.length)).size > 1) rows.push({ label: label(row[0].el), counts: row.map((b) => b.lines.length), top: Math.round(row[0].top) });
        row = [];
      };
      for (const b of group) {
        if (row.length && b.top - row[0].top > 4) close();
        row.push(b);
      }
      close();
    }

    // The vertical bands, in slide px. The body's ink is its text lines, its images and svgs,
    // and the boxes that paint a background or a border.
    const bodyEl = slide.querySelector('.body');
    // The head is the title and the subtitle of a slide that has them: a cover or a transition has none.
    const head = blocks.filter((b) => b.el.matches('.title, .subtitle') && !(bodyEl && bodyEl.contains(b.el))).map((b) => b.bottom);
    const ink = [];
    if (bodyEl) {
      const area = bodyEl.getBoundingClientRect();
      for (const b of blocks) if (bodyEl.contains(b.el)) ink.push({ t: b.top, b: b.bottom });
      for (const el of bodyEl.querySelectorAll('*')) {
        if (!shown(el)) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || (r.width * r.height) / (area.width * area.height) > 0.9) continue;
        const style = getComputedStyle(el);
        const filled = /^(img|canvas|video)$/i.test(el.tagName) || (el.tagName.toLowerCase() === 'svg' && !el.parentElement.closest('svg'))
          || /rgba?\((?!\s*\d+,\s*\d+,\s*\d+,\s*0\))/.test(style.backgroundColor) && style.backgroundColor !== 'rgba(0, 0, 0, 0)'
          || ['Top', 'Bottom', 'Left', 'Right'].some((s) => parseFloat(style[`border${s}Width`]) > 0 && style[`border${s}Style`] !== 'none');
        if (filled) { const p = place(r); ink.push({ t: p.t, b: p.b }); }
      }
    }
    const source = slide.querySelector('.source');
    const sourceBox = source && shown(source) ? place(source.getBoundingClientRect()) : null;
    const margin = slide.offsetHeight - parseFloat(getComputedStyle(slide).paddingBottom);
    const all = blocks.flatMap((b) => [b.top, b.bottom]);

    return {
      headEnd: head.length ? Math.round(Math.max(...head)) : null,
      inkTop: ink.length ? Math.round(Math.min(...ink.map((i) => i.t))) : null,
      inkBottom: ink.length ? Math.round(Math.max(...ink.map((i) => i.b))) : null,
      sourceTop: sourceBox ? Math.round(sourceBox.t) : null,
      textTop: all.length ? Math.round(Math.min(...all)) : null,
      textBottom: all.length ? Math.round(Math.max(...all)) : null,
      margin: Math.round(margin),
      wrapped, rows, one,
    };
  },

  // In Node: what inSlide returned, as the lines a session reads.
  lines: function (m) {
    const out = [];
    const parts = [];
    if (m.headEnd !== null) parts.push(`head ends y${m.headEnd}`);
    if (m.inkTop !== null) {
      const gap = m.headEnd !== null ? `, ${m.inkTop - m.headEnd} px under the head` : '';
      parts.push(`body ink y${m.inkTop}-${m.inkBottom}${gap}, ${m.margin - m.inkBottom} px above the bottom margin`);
    } else if (m.textTop !== null) {
      parts.push(`text y${m.textTop}-${m.textBottom}, ${m.margin - m.textBottom} px above the bottom margin`);
    }
    if (m.sourceTop !== null) parts.push(`source line at y${m.sourceTop}${m.inkBottom !== null ? `, ${m.sourceTop - m.inkBottom} px under the ink` : ''}`);
    if (parts.length) out.push(parts.join(' · '));
    const said = (words) => (words.length <= WORDS_SHOWN ? words.join(' ') : `${words.slice(0, 2).join(' ')} … ${words.slice(-3).join(' ')}`);
    for (const b of m.wrapped.slice(0, WRAPPED_MAX)) {
      out.push(`${b.label} ${b.size}px: ${b.lines} lines, breaks after [${b.ends.map((w) => `…${w}`).join(' | ')}], last «${said(b.last)}» (${b.last.length} word${b.last.length === 1 ? '' : 's'}, ${b.lastPct}% of the widest)`);
    }
    if (m.wrapped.length > WRAPPED_MAX) out.push(`… and ${m.wrapped.length - WRAPPED_MAX} more wrapped blocks`);
    for (const r of m.rows) out.push(`row of ${r.label} at y${r.top}: lines ${r.counts.join('/')}`);
    out.push(`${m.one} one-line block${m.one === 1 ? '' : 's'}`);
    return out;
  },
};
