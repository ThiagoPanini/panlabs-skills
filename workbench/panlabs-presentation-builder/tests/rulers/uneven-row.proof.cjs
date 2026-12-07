// The proof of the uneven-row ruler (#317): sibling columns that should read as one row
// and do not are a hint on the row, and the check still exits 0.
//
// Two plants, one per place the ruler looks: the foot of a slide whose middle column wraps
// to two lines beside neighbours of one, and a row of cards whose middle title breaks in
// two and pushes its text 31 px below the others'. A control on the line's own side -- a
// foot with every column in one line -- must stay quiet. The clean that calibrates this
// ruler is approvedClean: the 58 approved slides, where the free rows of a diagram or a
// timeline differ in lines and tops by design and are the reason the ruler looks only at
// .foot and .card.
//
// And one from the review of the code (#271): a text the browser holds and does not paint -- the
// value of a <textarea>, an <option> of a closed <select>, the fallback of a <canvas> -- is a
// text node with no line box. The ruler opened a block for it before it had a word, and read
// the first line of an empty block: «Cannot read properties of undefined (reading 'top')», the
// check exited 4 and the deck went out with no verdict. A slide that holds them stays quiet.
const { conclude } = require('../proof_driver.cjs');
const { approvedClean, hintCase, quietCase, withSlide, slideOf } = require('../hint_driver.cjs');

const foot = (middle) => '<div class="body center"><p class="t-40">O corpo do slide.</p></div>\n<div class="foot">\n'
  + '<div><p class="label-caps">O que foi medido</p><p class="p-20" style="margin-top:8px">Avaliação e promoção iguais.</p></div>\n'
  + `<div><p class="label-caps">O que fica</p><p class="p-20" style="margin-top:8px">${middle}</p></div>\n`
  + '<div><p class="label-caps">Quem decide</p><p class="p-20" style="margin-top:8px">O time, esta semana.</p></div>\n</div>';

const row = (middleTitle) => '<div class="body grid cols-3">'
  + '<div class="card" style="justify-content:flex-start"><p class="t-26">Confiança</p><p class="p-20 mute" style="margin-top:12px">12% dos líderes confiam plenamente.</p></div>'
  + `<div class="card" style="justify-content:flex-start"><p class="t-26">${middleTitle}</p><p class="p-20 mute" style="margin-top:12px">84% iriam ao escritório pelos colegas.</p></div>`
  + '<div class="card" style="justify-content:flex-start"><p class="t-26">Outras áreas</p><p class="p-20 mute" style="margin-top:12px">25% menos tempo com outras áreas.</p></div></div>';

// Text the browser keeps and does not paint as lines; each one a form control or a replaced box set in the deck's own face.
const UNPAINTED = '<div class="body center" style="gap:24px;align-items:flex-start">'
  + '<textarea style="font:inherit;width:520px;height:90px">Um texto num campo de texto.</textarea>'
  + '<select style="font:inherit"><option>Uma opção da lista</option></select>'
  + '<canvas width="240" height="60">Texto de reserva do canvas.</canvas></div>';

conclude('uneven-row', [
  ...hintCase({
    ruler: 'uneven-row',
    defect: 'slide 2 has a foot whose middle column wraps to two lines beside two columns of one',
    plant: (source) => withSlide(source, 2, slideOf({ title: 'Um pé desigual.', subtitle: 'A coluna do meio do pé quebra em duas linhas; as vizinhas, em uma.', body: foot('Decidir quando se encontra e com quem conversa no time inteiro.') })),
    expect: { slide: 2, measure: /^foot columns in 1, 2, 1 lines$/ },
  }),
  ...hintCase({
    ruler: 'uneven-row',
    defect: 'slide 2 has a row of cards whose middle title breaks in two and pushes its text down',
    plant: (source) => withSlide(source, 2, slideOf({ title: 'Cards desalinhados.', subtitle: 'O título do card do meio quebra em duas linhas e empurra o texto.', body: row('Encontro presencial combinado') })),
    expect: { slide: 2, measure: /^cards of one row start this block \d+ px apart/ },
  }),
  ...quietCase({
    ruler: 'uneven-row',
    defect: 'slide 2 has a foot with every column in one line',
    plant: (source) => withSlide(source, 2, slideOf({ title: 'Um pé igual.', subtitle: 'As três colunas do pé ficam em uma linha cada.', body: foot('Decidir quando se encontra.') })),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'uneven-row',
    defect: 'slide 2 has a row of cards whose titles all sit on one line',
    plant: (source) => withSlide(source, 2, slideOf({ title: 'Cards alinhados.', subtitle: 'Os três títulos ficam em uma linha, e os textos na mesma altura.', body: row('Encontro presencial') })),
    slide: 2,
  }),
  ...quietCase({
    ruler: 'uneven-row',
    defect: 'slide 2 holds a <textarea> with text, a <select> and a <canvas> with fallback text: text the browser keeps and paints no line of',
    plant: (source) => withSlide(source, 2, slideOf({ title: 'Um campo de texto.', subtitle: 'O texto do campo não tem linha pintada.', body: UNPAINTED })),
    slide: 2,
  }),
  ...approvedClean('uneven-row'),
]);
