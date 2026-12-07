// Ruler: sibling columns that should read as one row and do not (#317). A HINT, on the
// row's container, in two places only:
//   foot    the columns of a .foot, where the matching blocks of two columns take a
//           different number of lines: one column wraps to two beside neighbours of one
//   cards   the .card of one row, where the matching blocks start more than TOP_SPREAD px
//           apart: a title in two lines pushes its card's text down, and the texts of the
//           row no longer sit on one line
// The columns are paired by order -- the first text block of each, then the second -- and
// only when every column of the row holds the same number of blocks.
//
// Only .foot and .card: on the approved slides the free rows of a diagram or a timeline
// differ in lines and tops by design (kit examples 13, 39, 41, 45), so a wider net alarms
// there. A line of text is a run of words on one baseline; a block is what a text node's
// nearest non-inline ancestor lays out.
const TOP_SPREAD = 4;

module.exports = {
  output: 'hint',
  repair: 'make the columns read as one row: the same number of lines in each matching block of a foot -- shorten the long one -- and the titles of a row of cards on the same line count',
  TOP_SPREAD,

  // In the page: each row of siblings with, per column, its text blocks as { lines, top, text }.
  inSlide: function (slide) {
    const bound = slide.getBoundingClientRect();
    const scale = bound.width / slide.offsetWidth || 1;
    const top = (rect) => (rect.top - bound.top) / scale;
    const shown = (el) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const skipped = (el) => !!el.closest('script, style, .notes, .head, svg');
    const label = (el) => el.tagName.toLowerCase() + (el.classList.length ? `.${[...el.classList].join('.')}` : '');
    const blockOf = (el) => {
      for (let at = el; at && at !== slide; at = at.parentElement) {
        if (!['inline', 'contents'].includes(getComputedStyle(at).display)) return at;
      }
      return slide;
    };

    // Every visible word of the slide's text, by the block that lays it out. A block's
    // lines are its words grouped where a word wraps back to the left and down.
    const words = new Map();
    const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!node.textContent.trim() || skipped(el) || !shown(el)) continue;
      const block = blockOf(el);
      if (!words.has(block)) words.set(block, []);
      for (const m of node.textContent.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
        if (!rects.length) continue;
        const first = rects[0];
        const last = rects[rects.length - 1];
        words.get(block).push({ text: m[0], left: first.left, right: last.right, top: first.top, bottom: first.bottom });
      }
    }
    // A block none of whose words got a painted line -- the value of a <textarea>, an <option> of a
    // closed <select>, the fallback of a <canvas> -- has no line to count: it is left out (#271).
    const blocks = [...words.entries()].filter(([, ws]) => ws.length).map(([el, ws]) => {
      const lines = [];
      for (const w of ws) {
        const line = lines[lines.length - 1];
        const mid = (w.top + w.bottom) / 2;
        const wraps = line && w.left < line.last.right - 0.5 && mid > line.mid + 0.25 * Math.min(w.bottom - w.top, line.height);
        if (!line || wraps || mid > line.bottom) lines.push({ last: w, mid, height: w.bottom - w.top, top: w.top, bottom: w.bottom, words: [w.text] });
        else { line.last = w; line.top = Math.min(line.top, w.top); line.bottom = Math.max(line.bottom, w.bottom); line.words.push(w.text); }
      }
      return { el, lines: lines.length, top: top({ top: lines[0].top }), text: lines.map((l) => l.words.join(' ')).join(' ').slice(0, 30) };
    });

    const rows = [];
    for (const parent of slide.querySelectorAll('.foot, :has(> .card)')) {
      const foot = parent.classList.contains('foot');
      const cells = [...parent.children].filter((c) => shown(c) && (foot || c.classList.contains('card')));
      // Columns on one row: cards that wrapped onto a second row are another row.
      const groups = [];
      for (const cell of cells) {
        const at = top(cell.getBoundingClientRect());
        const group = groups.find((g) => Math.abs(g.top - at) <= 3);
        if (group) group.cells.push(cell); else groups.push({ top: at, cells: [cell] });
      }
      for (const group of groups) {
        if (group.cells.length < 2) continue;
        rows.push({
          kind: foot ? 'foot' : 'cards',
          place: label(parent),
          columns: group.cells.map((cell) => ({ top: top(cell.getBoundingClientRect()), blocks: blocks.filter((b) => cell.contains(b.el)).map(({ lines, top: at, text }) => ({ lines, top: at, text })) })),
        });
      }
    }
    return rows;
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      for (const row of measured || []) {
        const count = row.columns[0].blocks.length;
        if (!count || row.columns.some((c) => c.blocks.length !== count)) continue;
        for (let i = 0; i < count; i += 1) {
          const lines = row.columns.map((c) => c.blocks[i].lines);
          const offsets = row.columns.map((c) => c.blocks[i].top - c.top);
          const spread = Math.max(...offsets) - Math.min(...offsets);
          const place = `${row.place}, block ${i + 1} of each column ("${row.columns[0].blocks[i].text}")`;
          if (row.kind === 'foot' && Math.max(...lines) !== Math.min(...lines)) entries.push({ slide: n, place, measure: `foot columns in ${lines.join(', ')} lines` });
          if (row.kind === 'cards' && spread > TOP_SPREAD) entries.push({ slide: n, place, measure: `cards of one row start this block ${Math.round(spread)} px apart (lines ${lines.join(', ')}; limit ${TOP_SPREAD})` });
        }
      }
    }
    return entries;
  },
};
