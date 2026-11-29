// The proof of the title-one-line ruler (#285): the title and the subtitle each fit one
// line, so either one that breaks onto a second line or runs past the content width is a
// failure that names the slide and which of the two.
//
// Three plants: slide 2's title broken onto a second line, slide 3's title run past the
// content width (the kit sets both nowrap, so a long one never breaks, it overflows), and
// a subtitle on slide 4 that runs past it too.
const { rulerCase, conclude, plantInSlide } = require('../proof_driver.cjs');

// Rewrites the n-th <section class="slide"> of a deck source with `edit`.
function editSlide(source, n, edit) {
  let seen = 0;
  const at = source.replace(/<section class="slide[^"]*"[^>]*>[\s\S]*?<\/section>/g, (slide) => {
    seen += 1;
    return seen === n ? edit(slide) : slide;
  });
  if (seen < n) throw new Error(`the source has ${seen} slide(s), none numbered ${n} to plant in`);
  return at;
}

const LONG = 'Um título que não cabe numa linha só, porque fala de tudo o que o slide mostra e mais';

const failures = [
  ...rulerCase({
    ruler: 'title-one-line',
    output: 'failures',
    defect: "slide 2's title breaks onto a second line",
    plant: (source) => editSlide(source, 2, (slide) => slide.replace(/(<h2 class="title">)([^<]*)(<\/h2>)/, '$1Grade<br>de cards.$3')),
    expect: { slide: 2, measure: /title is \d+ px tall/ },
  }),
  ...rulerCase({
    ruler: 'title-one-line',
    output: 'failures',
    defect: "slide 3's title runs past the content width",
    plant: (source) => editSlide(source, 3, (slide) => slide.replace(/(<h2 class="title">)([^<]*)(<\/h2>)/, `$1${LONG}$3`)),
    expect: { slide: 3, measure: /title is \d+ px wide/ },
  }),
  ...rulerCase({
    ruler: 'title-one-line',
    output: 'failures',
    defect: 'a subtitle on slide 4 runs past the content width',
    plant: (source) => plantInSlide(source, 4, `<p class="subtitle">${LONG}, e ainda tudo o que ele deixa de fora por falta de espaço no quadro</p>`),
    expect: { slide: 4, measure: /subtitle is \d+ px wide/ },
  }),
];
conclude('title-one-line', failures);
