// Ruler: a title or a subtitle on more than one line, or past the box it was given (#285,
// #314). Each one is a single line in its own box, so one that breaks onto a second line,
// or runs past the box the composition gave it, or past the content area, is a FAILURE.
//
// The kit sets both nowrap, so a long one does not break: it runs past its box. The lines
// are counted from the line boxes the browser painted (a Range over the contents), so a
// line broken by hand (a <br>, a block inside) or a title with the wrap released counts
// whatever its size -- a title shrunk to 26 px is judged on its lines, not on a height.
// The width is judged against the element's own box, scrollWidth over clientWidth: the
// box is the room the composition gave it, a column of 540 px as much as the content's
// 1152, and the content area stays as the ceiling for a box that is itself wider.
//
// The title is the slide's .title, or its first h2 when the slide has none -- the h2 that
// forgot its class (step-title reads it as the title, too); an h1 is a cover, a part or a
// close, set on several lines by design, and is left alone, and so is an h2 that carries a
// display role of the kit (t-statement, t-close ...): the phrase of a slide with no title.
//
// The header strip is the third line it holds (#335): the label the assembler writes from
// data-head sits beside the counter in one line of 1152 px, and a label of 147 characters broke
// the strip in two, set the counter «07 /» over «08» and dropped the title 18 px below its
// neighbours, with no ruler to say so. The kit now keeps both on one line, so a long label runs
// past the strip instead, and it is judged the same way: lines, then its own box.
const LIMITS = {
  // The widest either may run whatever its box: the content area is 1152 px, plus one of rounding.
  width: 1153,
  // How far a title may overrun its own box before it is a failure: the browser rounds.
  overrun: 1,
};

module.exports = {
  output: 'failure',
  repair: 'cut the title, the subtitle or the header label (data-head) until it fits one line in its own box, and move what was cut to the slide body or to the presenter note -- the title keeps the kit\'s size, so do not shrink the letter to make it fit; the header label is a short name, the part or the deck',

  // In the page: the lines each title and subtitle sets, and how wide it runs against its box.
  inSlide: function (slide) {
    const stageScale = slide.getBoundingClientRect().width / slide.offsetWidth || 1;
    const found = [];
    const titles = [...slide.querySelectorAll('.title')];
    const targets = titles.map((el) => ({ role: 'title', el }));
    if (!titles.length) {
      // An h2 that carries a display role (t-statement, t-close, t-40 ...) is the phrase of a slide
      // that has no title, set on as many lines as the kit gives it: it did not forget its class (#271).
      const bare = [...slide.querySelectorAll('h2')].find((h) => ![...h.classList].some((c) => /^t-/.test(c)));
      if (bare) targets.push({ role: 'title', el: bare });
    }
    for (const el of slide.querySelectorAll('.subtitle')) targets.push({ role: 'subtitle', el });
    const strip = slide.querySelector('.head');
    if (strip) targets.push({ role: 'header strip', el: strip });
    for (const { role, el } of targets) {
      const box = el.getBoundingClientRect();
      if (box.width === 0 && box.height === 0) continue;
      // The lines: the painted rects of the contents, a new line each time the middle of a
      // rect sits lower than the middle of the line's first by more than half the letter. The
      // middle, not the top: a unit set small on the same baseline (`R$ mi` at 13 px beside a
      // 44 px title) has its top 30 px under the big letter's and its middle 11 px, and the
      // next line is a whole line-height down either way (#271).
      const range = document.createRange();
      range.selectNodeContents(el);
      const half = (parseFloat(getComputedStyle(el).fontSize) * stageScale) / 2;
      const middle = (r) => (r.top + r.bottom) / 2;
      const rects = [...range.getClientRects()].filter((r) => r.width > 0).sort((a, b) => a.top - b.top);
      let lines = rects.length ? 1 : 0;
      for (let i = 1, at = rects.length ? middle(rects[0]) : 0; i < rects.length; i++) {
        if (middle(rects[i]) - at > half) { lines++; at = middle(rects[i]); }
      }
      found.push({
        role,
        lines,
        height: Math.round(box.height * 10) / 10,
        width: Math.max(el.scrollWidth, Math.round(box.width)),
        own: Math.round(el.clientWidth),
        text: el.textContent.trim().replace(/\s+/g, ' '),
      });
    }
    return found;
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      for (const { role, lines, height, width, own, text } of measured || []) {
        const place = `the ${role} "${text.slice(0, 40)}${text.length > 40 ? '…' : ''}"`;
        if (lines > 1) {
          entries.push({ slide: n, place, measure: `${role} is on ${lines} lines, more than one (${Math.round(height)} px tall)` });
        } else if (width > own + LIMITS.overrun) {
          entries.push({ slide: n, place, measure: `${role} is ${width} px wide, past its own box of ${own} px by ${width - own} px` });
        } else if (width > LIMITS.width) {
          entries.push({ slide: n, place, measure: `${role} is ${width} px wide, past the content width (limit ${LIMITS.width})` });
        }
      }
    }
    return entries;
  },
};
