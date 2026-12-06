// The proof of the off-accent-hue ruler (#287, #316): a saturated colour off the terracotta is a
// hint that names the slide, the element and the colour, and the check still exits 0.
//
// One green, #2E9E4F, planted three ways, each the only green on its slide: the
// background of a card, the colour of a line of text, and the stroke of an svg path. Then
// the line's own side: a slide that paints the terracotta in the same three places, and
// greys -- opaque and translucent -- beside it, must leave the ruler silent.
//
// THE PAINT THAT A CHROMA LINE OF 26 LET THROUGH (#316). The ruler multiplied the chroma
// by the alpha and spoke from 26, and on the kit's near-black ground a card tinted green,
// red or blue at an alpha of .1 to .15 measures 19 to 26: two cards visibly green and red
// sat under the line, and so did a navy ground. It now measures what is painted, the colour
// composed over what lies under it. And it reads the paint that no earlier line read: the
// colours of a gradient in a background-image, the text-fill colour, a filter that turns
// hue, the background of the outer <svg>, a native control's own colour, and only the stops
// of a gradient that something paints with. Plants on one deck below, a slide each.
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, familyCase, family, quietCase, plantsCase, withSlide, slideOf, cards } = require('../hint_driver.cjs');

const GREEN = /^rgb\(46, 158, 79\) at hue 138°/;

// The second card of a slide of three, in the style given.
const onCard = (title, style, odd = '<span class="p-17 mute">a peça fora do acento</span>', cls = 'card') => slideOf({
  title,
  body: cards(odd).replace('<div class="card"><span class="t-34">Dois', `<div class="${cls}" style="${style}"><span class="t-34">Dois`),
});
const svgBox = (inner, style = '') => `<svg width="200" height="40" viewBox="0 0 200 40"${style ? ` style="${style}"` : ''}>${inner}</svg>`;

conclude('off-accent-hue', [
  ...rulerCase({ ...family('off-accent-hue'), expect: { slide: 6, measure: GREEN } }),
  ...rulerCase({
    ruler: 'off-accent-hue',
    output: 'hints',
    defect: 'slide 6 sets a line of text in green',
    plant: (source) => withSlide(source, 6, slideOf({ title: 'Um texto verde.', body: cards('<span class="p-17" style="color:#2E9E4F">texto fora do acento</span>') })),
    expect: { slide: 6, measure: GREEN },
  }),
  ...rulerCase({
    ruler: 'off-accent-hue',
    output: 'hints',
    defect: 'slide 6 strokes an svg path in green',
    plant: (source) => withSlide(source, 6, slideOf({
      title: 'Um traço verde.',
      body: cards('<svg width="200" height="40" viewBox="0 0 200 40"><path d="M0 20H200" fill="none" stroke="#2E9E4F" stroke-width="2"></path></svg>'),
    })),
    expect: { slide: 6, measure: GREEN },
  }),
  ...quietCase({
    ruler: 'off-accent-hue',
    defect: 'slide 6 paints the terracotta as a background, a text and an svg stroke, with greys beside it',
    plant: (source) => withSlide(source, 6, slideOf({
      title: 'O acento e os cinzas.',
      body: '<div class="body grid cols-3">'
        + '<div class="card is-accent"><span class="t-34">Um</span><span class="p-17">o card no acento</span></div>'
        + '<div class="card"><span class="t-34 accent">Dois</span><span class="p-17" style="color:#6B6B6B">o texto no acento</span></div>'
        + '<div class="card" style="background:rgba(255,255,255,0.07)"><span class="t-34">Três</span>'
        + '<svg width="200" height="40" viewBox="0 0 200 40"><path d="M0 10H200" fill="none" stroke="#F77C55" stroke-width="2"></path>'
        + '<path d="M0 30H200" fill="none" stroke="#8F8F8F" stroke-width="2"></path></svg></div></div>',
    })),
    slide: 6,
  }),
  // C-046: the tint a card or a ground takes at a low alpha, and the pale text, which the line of 26 let through.
  ...plantsCase({
    ruler: 'off-accent-hue',
    defect: 'a card tinted green, red and blue at an alpha of .1 to .15, a navy ground and a pale green text (C-046)',
    plants: [
      { says: 'a card in rgba(34, 197, 94, .15), the green of a good/bad pair', html: onCard('Um card tingido de verde.', 'background:rgba(34,197,94,0.15)'), measure: /^rgba\(34, 197, 94, 0\.15\) at hue 14[23]°/, place: /background/ },
      { says: 'a card in rgba(239, 68, 68, .15), the red of the pair', html: onCard('Um card tingido de vermelho.', 'background:rgba(239,68,68,0.15)'), measure: /^rgba\(239, 68, 68, 0\.15\) at hue 0°/, place: /background/ },
      { says: 'a card in rgba(59, 130, 246, .1), a blue', html: onCard('Um card tingido de azul.', 'background:rgba(59,130,246,0.1)'), measure: /^rgba\(59, 130, 246, 0\.1\) at hue 21[78]°/, place: /background/ },
      {
        says: 'a navy ground, #0B1220, under the slide',
        html: slideOf({ title: 'Um fundo azul-marinho.', body: cards('<span class="p-17 mute">o fundo do slide</span>') }).replace('<section class="slide"', '<section class="slide" style="background:#0B1220"'),
        measure: /^rgb\(11, 18, 32\) at hue 220°/,
      },
      { says: 'a line of text in #CFE8D4, a pale green', html: slideOf({ title: 'Um texto verde claro.', body: cards('<span class="p-17" style="color:#CFE8D4">texto verde claro</span>') }), measure: /^rgb\(207, 232, 212\) at hue 132°/, place: /color/ },
      {
        says: 'the terracotta at .15, a faint tint of #12141A under the line, and a translucent white over the accent: all quiet',
        quiet: true,
        html: onCard('O acento translúcido.', 'background:rgba(247,124,85,0.15)', '<span class="p-17" style="background:#12141A">um cinza com um traço de azul</span>'),
      },
    ],
  }),
  // C-045 and C-051: the paint the ruler did not read, and the stop nothing paints with.
  ...plantsCase({
    ruler: 'off-accent-hue',
    defect: 'a green in a gradient, a text-fill colour, a hue-rotate, the background of an <svg>, a native <progress>, and a gradient that is used or not (C-045, C-051)',
    plants: [
      { says: 'a card whose only green is a background-image gradient', html: onCard('Um fundo em gradiente.', 'background:linear-gradient(#0F4733,#0F4733)'), measure: /^rgb\(15, 71, 51\) at hue 159°/, place: /background-image/ },
      { says: 'a text painted green by -webkit-text-fill-color', html: slideOf({ title: 'Um preenchimento verde.', body: cards('<span class="p-17" style="color:#FFFFFF;-webkit-text-fill-color:#2E9E4F">texto verde</span>') }), measure: GREEN, place: /text-fill-color/ },
      { says: 'the accent card turned green by filter: hue-rotate', html: onCard('Um filtro que gira o matiz.', 'filter:hue-rotate(120deg)', undefined, 'card is-accent'), measure: /hue-rotate\(120deg\)/, place: /filter/ },
      { says: 'the outer <svg> whose background is green', html: slideOf({ title: 'Um svg com fundo verde.', body: cards(svgBox('<path d="M0 20H200" fill="none" stroke="#8F8F8F" stroke-width="2"></path>', 'background:#2E9E4F')) }), measure: GREEN, place: /svg/ },
      { says: 'a native <progress>, which paints in the system accent', html: slideOf({ title: 'Um controle nativo.', body: cards('<progress value="40" max="100" style="width:200px"></progress>') }), measure: /native <progress>/, place: /progress/ },
      {
        says: 'an svg rect painted with a gradient of green stops',
        html: slideOf({
          title: 'Um gradiente de svg verde.',
          body: cards(svgBox('<defs><linearGradient id="planted-green" x1="0" x2="1"><stop offset="0" stop-color="#2E9E4F"></stop><stop offset="1" stop-color="#2E9E4F"></stop></linearGradient></defs>'
            + '<rect width="200" height="40" fill="url(#planted-green)"></rect>')),
        }),
        measure: GREEN,
        place: /stop-color/,
      },
      {
        says: 'a gradient of green stops that no shape paints with (C-051): nothing is painted green',
        quiet: true,
        html: slideOf({
          title: 'Um gradiente que ninguém usa.',
          body: cards(svgBox('<defs><linearGradient id="dead-green" x1="0" x2="1"><stop offset="0" stop-color="#2E9E4F"></stop><stop offset="1" stop-color="#2E9E4F"></stop></linearGradient></defs>'
            + '<rect width="200" height="40" fill="#8F8F8F"></rect>')),
        }),
      },
      {
        says: 'a filter of drop-shadow in the accent, and hue-rotate(0deg), and a progress with the accent as accent-color: all quiet',
        quiet: true,
        html: slideOf({ title: 'O acento nos controles.', body: cards('<progress value="40" max="100" style="width:200px;accent-color:#F77C55"></progress>').replace('<div class="card"><span class="t-34">Um', '<div class="card" style="filter:hue-rotate(0deg)"><span class="t-34">Um') }),
      },
    ],
  }),
  ...approvedClean('off-accent-hue'),
  ...familyCase('off-accent-hue'),
]);
