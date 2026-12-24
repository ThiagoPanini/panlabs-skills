// Ruler: a card without the piece its neighbours have (#317). A HINT, on the grid that
// holds the cards. Three or more .card under one parent, and one of them lacks a piece --
// the number (.t-num, .t-num-xl), the icon (svg.icon), the caps label (.label-caps) -- that
// every one of the others carries: the row loses its rhythm and the corner of the odd card
// stays empty (#317: two cards with an icon, a number and "PROJETOS DE 2023", the third
// with the icon alone).
//
// It points; the self-review judges. A number the card cannot have as a fact is a gap, and
// the piece for it is .missing; a number that was only left out is put back. A card that
// says aloud that it is a gap -- it holds the .missing piece, or its border is dashed, the
// way the gap card of the approved context-economy 12 is drawn -- carries no piece by design
// and is left out of the comparison. Two cards of three are not "the majority" of anything:
// the ruler needs the piece in every other card, so a row of cards that differ on purpose
// says nothing.
const MIN_CARDS = 3;

module.exports = {
  output: 'hint',
  repair: 'give the card the piece its neighbours have, or say why it has none: a number that is a gap becomes the .missing piece, and one that was only left out goes back in',
  MIN_CARDS,

  // In the page: each parent with at least MIN_CARDS cards, and for each card whether it is a
  // declared gap and which of the pieces it holds ({ number, icon, 'caps label' }, each true or false).
  inSlide: function (slide) {
    const pieces = { number: '.t-num, .t-num-xl', icon: 'svg.icon', 'caps label': '.label-caps' };
    const shown = (el) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const label = (el) => el.tagName.toLowerCase() + (el.classList.length ? `.${[...el.classList].join('.')}` : '');
    const groups = [];
    for (const parent of slide.querySelectorAll(':has(> .card)')) {
      const cards = [...parent.children].filter((c) => c.classList.contains('card') && shown(c));
      if (cards.length < 3) continue; // MIN_CARDS: a page function cannot see the module's constants
      groups.push({
        place: label(parent),
        cards: cards.map((card) => ({
          gap: card.matches('.missing') || Boolean(card.querySelector('.missing')) || getComputedStyle(card).borderTopStyle === 'dashed',
          held: Object.fromEntries(Object.entries(pieces).map(([name, selector]) => [name, [...card.querySelectorAll(selector)].some(shown)])),
        })),
      });
    }
    return groups;
  },

  judge({ slides }) {
    const entries = [];
    for (const { n, measured } of slides) {
      for (const group of measured || []) {
        const total = group.cards.length;
        // The cards that are not a declared gap, each with its place in the row.
        const kept = group.cards.map((card, at) => ({ ...card, at })).filter((card) => !card.gap);
        if (kept.length < MIN_CARDS) continue;
        const lacking = kept.map(() => []);
        for (const name of Object.keys(kept[0].held)) {
          const without = kept.map((card, i) => (card.held[name] ? -1 : i)).filter((i) => i >= 0);
          if (without.length === 1) lacking[without[0]].push(name);
        }
        lacking.forEach((names, i) => {
          if (!names.length) return;
          const at = kept[i].at + 1;
          entries.push({ slide: n, place: `${group.place}, card ${at} of ${total}`, measure: `card ${at} of ${total} has no ${names.join(' and no ')}, which the other ${kept.length - 1} cards carry` });
        });
      }
    }
    return entries;
  },
};
