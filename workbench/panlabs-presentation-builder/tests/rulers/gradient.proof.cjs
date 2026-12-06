// The proof of the gradient ruler (#287, #316): any gradient is a hint that names the slide, the
// element and what paints it, and the check still exits 0.
//
// Two plants, the two ways a gradient reaches a slide: a card whose background is a CSS
// linear-gradient, and an svg rect filled with a <linearGradient>. Both are grey, so only
// this ruler has reason to speak. The approved slides paint the kit's hatch and dots as
// svg <pattern>s, which approvedClean holds as not gradients.
//
// THE GRADIENT THAT WORE ANOTHER NAME (#316). The ruler read the standard functions in the
// computed style and the <linearGradient> an svg shape paints with, and left four ways
// through: the legacy -webkit-gradient(), an svg picture that holds a <linearGradient> and
// reaches the slide as a data: URI in a background-image or in an <img>, and the glow of a
// shadow or a blur, which is the off-kit-style ruler's now. The plants of the first three
// share one deck, a slide each; a picture with no gradient, and a flat one, stay quiet.
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, familyCase, family, plantsCase, withSlide, slideOf, cards } = require('../hint_driver.cjs');

const FADE = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="40"><defs><linearGradient id="g" x1="0" x2="1">'
  + '<stop offset="0" stop-color="#1C1C1C"/><stop offset="1" stop-color="#5A5A5A"/></linearGradient></defs><rect width="200" height="40" fill="url(#g)"/></svg>';
const FLAT = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="40"><rect width="200" height="40" fill="#5A5A5A"/></svg>';
const base64 = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
const encoded = (svg) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const PICTURE = /svg image with a <linearGradient>/;

// The second card of a slide of three, in the style given.
const onCard = (title, style) => slideOf({
  title,
  body: cards('<span class="p-17 mute">a peça com fundo</span>').replace('<div class="card"><span class="t-34">Dois', `<div class="card" style="${style}"><span class="t-34">Dois`),
});

conclude('gradient', [
  ...rulerCase(family('gradient')),
  ...rulerCase({
    ruler: 'gradient',
    output: 'hints',
    defect: 'slide 4 fills an svg rect with a <linearGradient>',
    plant: (source) => withSlide(source, 4, slideOf({
      title: 'Um gradiente de svg.',
      body: cards('<svg width="200" height="40" viewBox="0 0 200 40"><defs><linearGradient id="planted-fade" x1="0" x2="1">'
        + '<stop offset="0" stop-color="#1C1C1C"></stop><stop offset="1" stop-color="#5A5A5A"></stop></linearGradient></defs>'
        + '<rect width="200" height="40" fill="url(#planted-fade)"></rect></svg>'),
    })),
    expect: { slide: 4, measure: /url\(#planted-fade\), a <linearGradient>/ },
  }),
  ...plantsCase({
    ruler: 'gradient',
    defect: 'a -webkit-gradient(), svg pictures with a gradient inside, and the pictures with none (C-047)',
    plants: [
      { says: 'a card whose background-image is the legacy -webkit-gradient()', html: onCard('Um gradiente legado.', 'background-image:-webkit-gradient(linear,left top,right top,from(#1C1C1C),to(#5A5A5A))'), measure: /-webkit-gradient\(/, place: /background-image/ },
      { says: 'a card whose background-image is a prefixed -webkit-linear-gradient()', html: onCard('Um gradiente com prefixo.', 'background-image:-webkit-linear-gradient(left,#1C1C1C,#5A5A5A)'), measure: /gradient\(/, place: /background-image/ },
      { says: 'a card whose background-image is an svg in base64 with a <linearGradient>', html: onCard('Um svg em base64.', `background-image:url(${base64(FADE)})`), measure: PICTURE, place: /background-image/ },
      { says: 'a card whose background-image is an svg in a url-encoded data: URI', html: onCard('Um svg codificado.', `background-image:url('${encoded(FADE)}')`), measure: PICTURE, place: /background-image/ },
      {
        says: 'an <img> whose src is an svg with a <linearGradient>',
        html: slideOf({ title: 'Um svg numa imagem.', body: cards(`<img alt="" width="200" height="40" src="${base64(FADE)}">`) }),
        measure: PICTURE,
        place: /img/,
      },
      { says: 'a card whose background-image is an svg picture with no gradient in it', quiet: true, html: onCard('Um svg chapado.', `background-image:url(${base64(FLAT)})`) },
      {
        says: 'an <img> of a flat svg: nothing to point at',
        quiet: true,
        html: slideOf({ title: 'Um svg chapado numa imagem.', body: cards(`<img alt="" width="200" height="40" src="${encoded(FLAT)}">`) }),
      },
    ],
  }),
  ...approvedClean('gradient'),
  ...familyCase('gradient'),
]);
