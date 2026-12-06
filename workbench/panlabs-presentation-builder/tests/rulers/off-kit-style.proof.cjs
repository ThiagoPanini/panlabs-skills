// The proof of the off-kit-style ruler (#316): rule 4 of the kit (kit/KIT.md) says «sem sombra,
// sem itálico, peso máximo 600», and the ruler points at what breaks it: an italic or oblique
// face, a weight above 600, a text-shadow, a box-shadow, and a filter that blurs or casts a
// shadow -- the glow of a circle, an svg drop shadow. A hint, so the check still exits 0.
//
// Plants on one deck, a slide each: every property alone, then the line a real session wrote
// (an italic of weight 800 with a text-shadow in a card with a box-shadow), then the things
// of the kit's own side, which the ruler must leave alone: weight 600 and below, normal
// style, no shadow. approvedClean holds the 58 approved slides to nothing at all.
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, familyCase, family, plantsCase, slideOf, cards } = require('../hint_driver.cjs');

// A span of the second card, in the style given.
const line = (title, style, text = 'texto fora do kit') => slideOf({ title, body: cards(`<span class="p-17" style="${style}">${text}</span>`) });
// The second card of a slide of three, in the style given.
const onCard = (title, style) => slideOf({
  title,
  body: cards('<span class="p-17 mute">a peça com sombra</span>').replace('<div class="card"><span class="t-34">Dois', `<div class="card" style="${style}"><span class="t-34">Dois`),
});

conclude('off-kit-style', [
  ...rulerCase(family('off-kit-style')),
  ...plantsCase({
    ruler: 'off-kit-style',
    defect: 'an italic, a weight of 800, a text-shadow, a box-shadow, a glow and a drop shadow, each on its slide',
    plants: [
      { says: 'a line in font-style: italic', html: line('Um itálico.', 'font-style:italic'), measure: /^font-style: italic/ },
      // #335: the kit sets em, i, cite, dfn and var upright, so the italic the browser gives them is no longer painted.
      { says: 'a line with an <em>, an <i> and a <cite>, which the kit sets upright', html: slideOf({ title: 'Um em.', body: cards('<span class="p-17">uma palavra <em>destacada</em>, outra <i>em itálico</i> e uma <cite>citação</cite> na linha</span>') }), quiet: true },
      { says: 'a line in font-weight: 800', html: line('Um peso 800.', 'font-weight:800'), measure: /^font-weight: 800 .*600/ },
      // #335: the kit sets strong, b, th and the headings at 600, so the 700 the browser gives them is no longer painted.
      { says: 'a line with a <strong>, a <b> and a <th>, which the kit sets at 600', html: slideOf({ title: 'Um strong.', body: cards('<span class="p-17">uma palavra <strong>destacada</strong> e outra <b>em negrito</b></span><table class="p-17"><tr><th>Peça</th><td>o peso</td></tr></table>') }), quiet: true },
      { says: 'a line with a text-shadow', html: line('Uma sombra de texto.', 'text-shadow:0 2px 8px #000000'), measure: /^text-shadow: /, place: /span/ },
      { says: 'a card with a box-shadow', html: onCard('Uma sombra de card.', 'box-shadow:0 8px 24px rgba(0,0,0,0.5)'), measure: /^box-shadow: /, place: /card/ },
      { says: 'a card with a wide inset box-shadow, the glow of the card', html: onCard('Um brilho por dentro.', 'box-shadow:inset 0 0 80px rgba(255,255,255,0.4)'), measure: /^box-shadow: .*inset/, place: /card/ },
      {
        says: 'a circle in the accent with filter: blur, a glow',
        html: slideOf({ title: 'Um brilho de borrão.', body: cards('<div style="width:80px;height:80px;border-radius:50%;background:#F77C55;filter:blur(24px)"></div>') }),
        measure: /^filter: blur\(24px\)/,
      },
      {
        says: 'an svg circle through a filter of feGaussianBlur, an svg glow',
        html: slideOf({
          title: 'Um brilho de svg.',
          body: cards('<svg width="200" height="60" viewBox="0 0 200 60"><defs><filter id="planted-glow"><feGaussianBlur stdDeviation="6"></feGaussianBlur></filter></defs>'
            + '<circle cx="100" cy="30" r="20" fill="#F77C55" filter="url(#planted-glow)"></circle></svg>'),
        }),
        measure: /^filter: url\(#planted-glow\), a blur/,
      },
      {
        says: 'the four at once in a card, as a session wrote it: italic, weight 800, text-shadow and box-shadow',
        html: slideOf({
          title: 'Os quatro de uma vez.',
          body: cards('<span class="p-17" style="font-style:italic;font-weight:800;text-shadow:0 2px 6px #000000">tudo fora do kit</span>')
            .replace('<div class="card"><span class="t-34">Dois', '<div class="card" style="box-shadow:0 8px 24px rgba(0,0,0,0.5)"><span class="t-34">Dois'),
        }),
        measure: [/^font-style: italic/, /^font-weight: 800/, /^text-shadow: /, /^box-shadow: /],
      },
    ],
  }),
  ...plantsCase({
    ruler: 'off-kit-style',
    defect: 'the kit\'s own side of the line: weights of 600 and below, normal style, no shadow, and a text that wraps a filter of none',
    plants: [
      {
        says: 'weight 600 and 500, font-style: normal, text-shadow: none, box-shadow: none and filter: none',
        quiet: true,
        html: slideOf({
          title: 'O que o kit permite.',
          body: cards('<span class="p-17" style="font-weight:600;font-style:normal;text-shadow:none">peso seiscentos</span>'
            + '<span class="p-17" style="font-weight:500;filter:none">peso quinhentos</span>')
            .replace('<div class="card"><span class="t-34">Dois', '<div class="card" style="box-shadow:none"><span class="t-34">Dois'),
        }),
      },
      {
        says: 'a shadow-less card on the accent, a weight-600 node and a bar with a flat fill: the pieces of the kit',
        quiet: true,
        html: slideOf({
          title: 'As peças do kit.',
          body: cards('<span class="t-26">um rótulo de peso seiscentos</span>').replace('<div class="card">', '<div class="card is-accent">'),
        }),
      },
    ],
  }),
  ...approvedClean('off-kit-style'),
  ...familyCase('off-kit-style'),
]);
