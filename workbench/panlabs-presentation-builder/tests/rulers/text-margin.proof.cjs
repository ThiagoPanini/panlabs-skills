// The proof of the text-margin ruler (#327): a line of text or a painted box past the safe
// margin of the slide, and still inside the 1280 x 720 frame, is a hint that names the slide,
// the line and how far, and the check still exits 0 -- out-of-frame fails only what leaves
// the frame, so these plants never trip it.
//
// Three plants: a source line about 20 px past the right margin (the defect the cold runs let
// through, C2 slide 07 and C3 slide 08; it stays 40 px inside the frame, since a line that
// ends past the frame is out-of-frame's failure, #312), one about 5 px past it, and a card whose box runs
// 12 px past it. Two plants sit on the right side of the line and the ruler must leave them
// alone: the same source line 2 px short of the margin, and a card that ends on it.
// approvedClean holds the line from the other side: the 58 approved slides list nothing.
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, quietCase, withSlide, slideOf } = require('../hint_driver.cjs');

// The source line of a slide whose body is one short paragraph, `margin` px from the left
// edge of the content: the line is wider than the 1152 px of the content, and how far it
// goes past is the text it carries.
const withSource = (text, margin = 0) => slideOf({
  title: 'Uma linha de fonte.',
  body: `<div class="body center"><p class="p-24">Corpo qualquer.</p></div>\n<p class="source" style="margin-left:${margin}px">${text}</p>`,
});

const LONG = 'Eletrificados leves emplacados, por marca e modelo · ABVE, via A Tarde, Mecânica Online e eixos · lido em 30.11.2026 · e mais';

conclude('text-margin', [
  ...rulerCase({
    ruler: 'text-margin',
    output: 'hints',
    defect: 'slide 2 sets a source line that runs about 20 px past the right margin',
    plant: (source) => withSlide(source, 2, withSource(`${LONG} etc.`)),
    expect: { slide: 2, measure: /^\d+(\.\d)? px past the safe margin/ },
  }),
  ...rulerCase({
    ruler: 'text-margin',
    output: 'hints',
    defect: 'slide 2 sets a source line that runs a few px past the right margin',
    plant: (source) => withSlide(source, 2, withSource(LONG, 28)),
    expect: { slide: 2, measure: /^[3-9](\.\d)? px past the safe margin/ },
  }),
  ...rulerCase({
    ruler: 'text-margin',
    output: 'hints',
    defect: 'slide 2 sets a card whose box runs 12 px past the right margin',
    plant: (source) => withSlide(source, 2, slideOf({
      title: 'Um card além da margem.',
      body: '<div class="body"><div class="card" style="margin-right:-12px"><span class="t-34">Passa da margem</span></div></div>',
    })),
    expect: { slide: 2, measure: /^12 px past the safe margin/ },
  }),
  ...quietCase({
    ruler: 'text-margin',
    defect: 'slide 2 sets the same source line 2 px short of the right margin',
    plant: (source) => withSlide(source, 2, withSource(LONG, 24)),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'text-margin',
    defect: 'slide 2 sets a card whose box ends exactly on the right margin',
    plant: (source) => withSlide(source, 2, slideOf({
      title: 'Um card na margem.',
      body: '<div class="body"><div class="card"><span class="t-34">Na margem</span></div></div>',
    })),
    slide: 2,
  }),
  ...approvedClean('text-margin'),
]);
