// Ruler: a slide with too many words (#287). assets/kit/KIT.md, «Pouco texto»: the slide is
// carried by the figure, not by text. A slide that shows over WORDS_MAX words is a HINT;
// the self-review judges what to cut. The approved slides top out at 96 words among the
// kit's examples (23-showcase-type) and 110 in the deck that proved the kit, so 110 does
// not point and 111 does.
//
// It counts what the browser paints, by text box (#333): title, subtitle, body, foot and source
// line, and the words a chart draws, which only the render sees, header strip aside. A word is
// a run that starts with a letter or a digit -- the count of count.py's slide-words, which
// counts the source before assembly and agrees with this one on every slide with no chart (the
// proof holds the two to it). The slide's innerText is not the count, because it runs boxes
// together: twelve inline-block tags with no space between them read as one word, and they are
// painted as twelve. So the text is walked node by node, and what the browser paints is what
// counts:
//   - a box (any element that is not plain inline text: a block, a flex item, an inline-block,
//     a <br>, an image, an svg or one of its <text>) ends the run of text around it, so two
//     boxes side by side are two words, however the source runs them together;
//   - a tag that only styles a run (35<span>k</span>, an <em> in a word) and an optional break
//     (<wbr>) leave one word, as they are painted;
//   - what is not painted is not counted: display:none, visibility:hidden, a hidden
//     element, noscript, and an svg's title and desc.
// The ceiling is drawn once, in slide-words.json beside this file, which count.py reads
// too (the review of #271 found it written in both). Two pieces of a flex stack count as two
// words.
const { WORDS_MAX } = require('./slide-words.json');

module.exports = {
  output: 'hint',
  repair: `cut the slide to ${WORDS_MAX} words or fewer: keep what proves the title, move the rest to another slide or drop it`,
  WORDS_MAX,

  // In the page: the words this slide shows, header strip aside. This runs in the page, so it
  // names its own constants.
  inSlide: function (slide) {
    const head = slide.querySelector(':scope > .head');
    const unread = new Set(['script', 'style', 'template', 'noscript', 'title', 'desc', 'metadata']);
    const runsOn = new Set(['tspan', 'textPath']);
    const replaced = new Set(['img', 'svg', 'canvas', 'video', 'iframe', 'object', 'embed', 'br', 'hr', 'input', 'textarea', 'select', 'button']);
    const pieces = [];
    const walk = (node, visible) => {
      if (node.nodeType === 3) {
        if (visible) pieces.push(node.data);
        return;
      }
      if (node.nodeType !== 1 || node === head) return;
      const name = node.localName;
      if (unread.has(name)) return;
      const css = getComputedStyle(node);
      if (css.display === 'none') return;
      const svg = node instanceof SVGElement;
      const box = svg ? !runsOn.has(name) : (replaced.has(name) || !['inline', 'contents'].includes(css.display));
      const painted = css.visibility === 'visible';
      if (box) pieces.push('\n');
      for (const child of node.childNodes) walk(child, painted);
      if (box) pieces.push('\n');
    };
    walk(slide, true);
    return (pieces.join('').match(/[\p{L}\p{N}][\p{L}\p{N}.,:×%-]*/gu) || []).length;
  },

  judge({ slides }) {
    return slides.filter(({ measured }) => measured > WORDS_MAX)
      .map(({ n, measured }) => ({ slide: n, place: 'the slide', measure: `${measured} words, over ${WORDS_MAX}` }));
  },
};
