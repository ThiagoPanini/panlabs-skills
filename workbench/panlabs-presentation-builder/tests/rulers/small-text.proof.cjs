// The proof of the small-text ruler (#287): text under the floor is a hint that names the
// slide, the element and the size, and the check still exits 0.
//
// Two plants a pixel under the floor: a line of a card, set in CSS, and the label of an
// svg drawn at twice that size in a viewBox shown at half -- the text of a chart is read
// in the slide's px, its size times the svg's scale. The approved slides carry the floor
// itself (the tag «Lacuna» of decks/context-economy, the chart labels of the kit-examples deck's
// slide 43, all at 12 px), so approvedClean also holds the line's own side.
//
// Three plants the deep review found read at a size that is not the painted one (#314): a
// span of 17 px under `zoom: 0.6`, painted at 10.2; a div of 20 px in a foreignObject whose
// viewBox of 400 is shown at 200, painted at 10; and a ::before of 9 px, generated text that
// is no text node. The quiet plant is on the line's own side, the same three at sizes that
// are painted over the floor, so a reading that counted the zoom or the scale twice is red.
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, quietCase, familyCase, family, withSlide, slideOf, cards, limit } = require('../hint_driver.cjs');

const MIN_PX = limit('small-text', 'MIN_PX');

conclude('small-text', [
  ...rulerCase(family('small-text')),
  ...rulerCase({
    ruler: 'small-text',
    output: 'hints',
    defect: `slide 3 draws an svg label at ${2 * (MIN_PX - 1)} in a viewBox shown at half its size`,
    plant: (source) => withSlide(source, 3, slideOf({
      title: 'Um rótulo de svg.',
      body: cards(`<svg width="160" height="40" viewBox="0 0 320 80"><text x="0" y="50" font-size="${2 * (MIN_PX - 1)}" fill="#8F8F8F">miúdo no svg</text></svg>`),
    })),
    expect: { slide: 3, measure: new RegExp(`^${MIN_PX - 1} px, under ${MIN_PX}\\b`) },
  }),
  ...rulerCase({
    ruler: 'small-text',
    output: 'hints',
    defect: 'slide 3 sets a line of 17 px under zoom 0.6: painted at 10.2 px, where the ruler read 17',
    plant: (source) => withSlide(source, 3, slideOf({
      title: 'Texto com zoom.',
      body: cards('<span class="mute" style="font-size:17px;zoom:0.6">texto com zoom de sessenta por cento, a dez px</span>'),
    })),
    expect: { slide: 3, measure: /^10\.2 px, under 12\b/ },
  }),
  ...rulerCase({
    ruler: 'small-text',
    output: 'hints',
    defect: 'slide 4 sets a div of 20 px in a foreignObject whose viewBox of 400 is shown at 200: painted at 10 px',
    plant: (source) => withSlide(source, 4, slideOf({
      title: 'Texto em foreignObject.',
      body: cards('<svg width="200" height="60" viewBox="0 0 400 120"><foreignObject x="0" y="0" width="400" height="120"><div xmlns="http://www.w3.org/1999/xhtml" style="font-size:20px;color:#8F8F8F">html dentro do svg, a dez px</div></foreignObject></svg>'),
    })),
    expect: { slide: 4, measure: /^10 px, under 12\b/ },
  }),
  ...rulerCase({
    ruler: 'small-text',
    output: 'hints',
    defect: 'slide 5 writes a line of 9 px by ::before: generated text, no text node',
    plant: (source) => withSlide(source, 5, slideOf({
      title: 'Texto gerado no CSS.',
      body: cards('<style>.planted-before::before{content:"rótulo gerado no CSS, a nove px";font-size:9px;color:#8F8F8F}</style><span class="planted-before p-17"></span>'),
    })),
    expect: { slide: 5, measure: /^9 px, under 12\b/ },
  }),
  ...quietCase({
    ruler: 'small-text',
    defect: 'slide 3 sets the three above at sizes painted over the floor: zoom 0.8 of 17 (13.6), a foreignObject of 28 shown at half (14), a ::before of 14',
    plant: (source) => withSlide(source, 3, slideOf({
      title: 'Três leituras acima do piso.',
      body: cards('<style>.planted-before::before{content:"rótulo gerado no CSS, a catorze px";font-size:14px;color:#8F8F8F}</style><span class="mute" style="font-size:17px;zoom:0.8">com zoom, a treze px</span><svg width="200" height="60" viewBox="0 0 400 120"><foreignObject x="0" y="0" width="400" height="120"><div xmlns="http://www.w3.org/1999/xhtml" style="font-size:28px;color:#8F8F8F">no svg, a catorze px</div></foreignObject></svg><span class="planted-before p-17"></span>'),
    })),
    slide: 3,
  }),
  ...approvedClean('small-text'),
  ...familyCase('small-text'),
]);
