// Ruler: a title or a subtitle on more than one line (#285). Each one is a single line,
// so a title taller than one line of its size, or either one wider than the content
// area, is a FAILURE.
//
// The kit sets both nowrap, so a long one does not break: it runs past its box. The
// height catches a line broken by hand (a <br>, a block inside); the width -- the
// content's, not the box's -- catches the one that runs long.
const LIMITS = {
  // The tallest a one-line title (44 px at 1.1) and subtitle (22 px at 1.3) may be.
  titleHeight: 60,
  subtitleHeight: 36,
  // The widest either may run: the content area is 1152 px, plus one of rounding.
  width: 1153,
};

module.exports = {
  output: 'failure',
  repair: 'cut the title or the subtitle until it fits one line, and move what was cut to the slide body or to the presenter note',

  // In the page: the height of each title and subtitle, and the width of what it holds.
  inSlide: function (slide) {
    const found = [];
    for (const role of ['title', 'subtitle']) {
      for (const el of slide.querySelectorAll(`.${role}`)) {
        const box = el.getBoundingClientRect();
        if (box.width === 0 && box.height === 0) continue;
        found.push({
          role,
          height: Math.round(box.height * 10) / 10,
          width: Math.max(el.scrollWidth, Math.round(box.width)),
          text: el.textContent.trim().replace(/\s+/g, ' '),
        });
      }
    }
    return found;
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      for (const { role, height, width, text } of measured || []) {
        const place = `the ${role} "${text.slice(0, 40)}${text.length > 40 ? '…' : ''}"`;
        const tallest = role === 'title' ? LIMITS.titleHeight : LIMITS.subtitleHeight;
        if (height > tallest) entries.push({ slide: n, place, measure: `${role} is ${Math.round(height)} px tall, more than one line (limit ${tallest})` });
        if (width > LIMITS.width) entries.push({ slide: n, place, measure: `${role} is ${width} px wide, past the content width (limit ${LIMITS.width})` });
      }
    }
    return entries;
  },
};
