// The proof of the small-text ruler (#287): text under the floor is a hint that names the
// slide, the element and the size, and the check still exits 0.
//
// Two plants a pixel under the floor: a line of a card, set in CSS, and the label of an
// svg drawn at twice that size in a viewBox shown at half -- the text of a chart is read
// in the slide's px, its size times the svg's scale. The approved slides carry the floor
// itself (the tag «Lacuna» of decks/context-economy, the chart labels of the kit-examples deck's
// slide 43, all at 12 px), so approvedClean also holds the line's own side.
const { rulerCase, conclude } = require('../proof_driver.cjs');
const { approvedClean, familyCase, family, withSlide, slideOf, cards, limit } = require('../hint_driver.cjs');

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
  ...approvedClean('small-text'),
  ...familyCase('small-text'),
]);
