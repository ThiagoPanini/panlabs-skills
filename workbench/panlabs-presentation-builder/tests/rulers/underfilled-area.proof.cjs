// The proof of the underfilled-area ruler (#287): a content area left mostly empty is a
// hint on the body of its slide, and the check still exits 0.
//
// Three plants, one per line the ruler draws: a low card at the top of the body (height),
// a narrow card down its whole height (width), and a card pushed to the bottom under a
// gap (foot). The plants go through hintCase, not rulerCase: rulerCase's clean is the
// smoke deck, and the smoke's slide 4 -- a strip of numbers centred in a body three
// times its height -- is underfilled, so the ruler rightly points at it. The clean that
// calibrates this ruler is approvedClean: the 58 approved slides, the kit-examples deck's slide 16
// at 66% of the height among them.
const { conclude } = require('../proof_driver.cjs');
const { approvedClean, familyCase, family, hintCase, withSlide, slideOf } = require('../hint_driver.cjs');

conclude('underfilled-area', [
  ...hintCase(family('underfilled-area')),
  ...hintCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 holds one narrow card down the whole height of its body',
    plant: (source) => withSlide(source, 2, slideOf({
      title: 'Um bloco estreito.',
      body: '<div class="body row"><div class="card" style="width:500px"><span class="t-34">Estreito</span></div></div>',
    })),
    expect: { slide: 2, measure: /width/ },
  }),
  ...hintCase({
    ruler: 'underfilled-area',
    defect: 'slide 2 pushes its card to the bottom of the body, under a gap',
    plant: (source) => withSlide(source, 2, slideOf({
      title: 'Um bloco no pé.',
      body: '<div class="body" style="display:flex;flex-direction:column;justify-content:flex-end"><div class="card" style="height:300px"><span class="t-34">No pé</span></div></div>',
    })),
    expect: { slide: 2, measure: /sits at the foot/ },
  }),
  ...approvedClean('underfilled-area'),
  ...familyCase('underfilled-area'),
]);
