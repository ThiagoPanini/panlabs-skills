// The proof of the missing-piece ruler (#317): a card that lacks the piece its neighbours
// carry is a hint on the card, and the check still exits 0.
//
// The plant is the slide the deep review found: three cards, two with an icon, a number
// and a caps label, the third with the icon alone, its corner empty beside "164" and
// "2.286". The controls on the line's own side stay quiet: the same three cards with the
// number and the label put back in the third, and three cards that all lack the number
// (nothing the others have, so nothing to miss). The clean that calibrates this ruler is
// approvedClean: the 58 approved slides.
const { conclude } = require('../proof_driver.cjs');
const { approvedClean, hintCase, quietCase, withSlide, slideOf } = require('../hint_driver.cjs');

const corner = (icon, number) => '<div style="display:flex;justify-content:space-between;align-items:flex-start">'
  + `<i data-icon="${icon}" data-size="40"></i>`
  + (number ? `<div style="text-align:right"><div class="t-num">${number}</div><div class="label-caps" style="margin-top:8px">projetos de 2023</div></div>` : '')
  + '</div>';
const card = (head, title, text) => `<div class="card">${head}<div class="stack gap-8" style="height:150px"><span class="t-34">${title}</span><span class="p-20 mute">${text}</span></div></div>`;
const row = (third) => '<div class="body center"><div class="grid cols-3" style="height:372px">'
  + card(corner('undo-2', '164'), 'Devolve ao autor', 'Texto mal formalizado ou fora da competência.')
  + card(corner('paperclip', '2.286'), 'Apensa a outro', 'Já tramita proposta sobre assunto parecido.')
  + third
  + '</div></div>';
const gapCard = '<div class="card" style="border-style:dashed;border-color:var(--rule-strong)"><span class="tag" style="align-self:flex-start">Lacuna</span><div class="stack gap-8"><span class="t-34">O gasto não foi medido</span><span class="p-20 mute">A soma não está no material.</span></div></div>';
const third = (head) => card(head, 'Manda às comissões', 'As de mérito e a de Constituição e Justiça.');

conclude('missing-piece', [
  ...hintCase({
    ruler: 'missing-piece',
    defect: 'slide 2 has three cards, two with an icon, a number and a label and the third with the icon alone',
    plant: (source) => withSlide(source, 2, slideOf({ title: 'Um card sem a peça.', subtitle: 'O terceiro card perde o número e o rótulo que os outros dois têm.', body: row(third(corner('split'))) })),
    expect: { slide: 2, measure: /^card 3 of 3 has no number and no caps label, which the other 2 cards carry$/ },
  }),
  ...quietCase({
    ruler: 'missing-piece',
    defect: 'slide 2 has three cards that all carry the icon, the number and the label',
    plant: (source) => withSlide(source, 2, slideOf({ title: 'Três cards completos.', subtitle: 'Os três cards trazem o ícone, o número e o rótulo.', body: row(third(corner('split', '73'))) })),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'missing-piece',
    defect: 'slide 2 has three cards that all lack the number: nothing the others have',
    plant: (source) => withSlide(source, 2, slideOf({ title: 'Três cards sem número.', subtitle: 'Nenhum dos três traz número, e nenhum perde nada.', body: row(third(corner('split'))).replace(corner('undo-2', '164'), corner('undo-2')).replace(corner('paperclip', '2.286'), corner('paperclip')) })),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'missing-piece',
    defect: 'slide 2 has three complete cards and a fourth that is a declared gap, with none of the pieces',
    plant: (source) => withSlide(source, 2, slideOf({
      title: 'Três cards e uma lacuna.',
      subtitle: 'O quarto card diz, tracejado, que é uma lacuna: não tem peça nenhuma de propósito.',
      body: '<div class="body center"><div class="grid cols-2" style="height:420px">'
        + card(corner('undo-2', '164'), 'Devolve ao autor', 'Texto mal formalizado.')
        + card(corner('paperclip', '2.286'), 'Apensa a outro', 'Já tramita proposta parecida.')
        + card(corner('split', '73'), 'Manda às comissões', 'As de mérito e a de Justiça.')
        + gapCard + '</div></div>',
    })),
    slide: 2,
  }),
  ...approvedClean('missing-piece'),
]);
