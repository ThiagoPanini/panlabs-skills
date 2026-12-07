// The proof of the node-crowd ruler (#315): the two near misses the eye caught in the proof
// deck and no number caught -- a node whose text rests on its borders, and a wire that
// passes a few px from a label -- are each a hint on the diagram, and the check still exits 0.
//
// Two plants, one per place the ruler looks, each a diagram of two nodes joined by a wire
// with a label above it: the left node holds three lines of text in 75 px (the text stands
// 5.1 px from the edge, the lines of the node's 18 px text 21.6 px tall each) and the label sits clear of the wire, then the left node holds them
// in 100 px (17.6 px) and the label sits 5.7 px above the wire. The quiet case is both
// repairs at once, the node grown to 100 px and the label lifted to 11.7 px -- the two
// exits the ruler's repair names. The clean that calibrates this ruler is approvedClean:
// the 58 approved slides, where the closest line of text is 13.8 px from a node's edge and
// the closest wire 12 px from a label.
const { conclude } = require('../proof_driver.cjs');
const { approvedClean, hintCase, quietCase, withSlide, slideOf } = require('../hint_driver.cjs');

const TEXT = 'Avaliação e promoção<br>iguais nas duas<br>turmas';

// A diagram of two nodes and the wire between them: the left node `height` px tall and the
// label `lift` px above the wire, a lift that is the label's top, not the gap to its ink.
const diagram = (height, lift) => {
  const y = 136 + height / 2;
  return '<div class="body"><div class="diagram" style="width:1152px;height:360px">\n'
    + `<svg class="wires" aria-hidden="true"><path d="M280 ${y} L480 ${y}"></path></svg>\n`
    + `<div class="node" style="left:0;top:136px;width:280px;height:${height}px">${TEXT}</div>\n`
    + `<div class="node" style="left:480px;top:${y - 40}px;width:220px;height:80px">Destino</div>\n`
    + `<div class="label" style="left:330px;top:${y - lift}px">rótulo da ligação</div>\n`
    + '</div></div>';
};
const slide = (height, lift, subtitle) => (source) => withSlide(source, 2, slideOf({ title: 'Um diagrama de dois nós.', subtitle, body: diagram(height, lift) }));

conclude('node-crowd', [
  ...hintCase({
    ruler: 'node-crowd',
    defect: 'slide 2 has a node of three lines in 75 px, the text 5.1 px from its edge',
    plant: slide(75, 24, 'O nó da esquerda guarda três linhas em 75 px, rentes à borda.'),
    expect: { slide: 2, measure: /^crowded: 3 line\(s\) of text -?\d+(\.\d)? px from the node's edge \(limit 8\)$/ },
  }),
  ...hintCase({
    ruler: 'node-crowd',
    defect: 'slide 2 has a wire that passes 5.7 px under the ink of a label that stands free',
    plant: slide(100, 18, 'A ligação passa rente ao rótulo, sem cruzá-lo.'),
    expect: { slide: 2, measure: /^grazing: the wire passes \d+(\.\d)? px from the label's ink \(limit 8\)$/ },
  }),
  ...quietCase({
    ruler: 'node-crowd',
    defect: 'slide 2 has the node grown to 100 px and the label lifted to 11.7 px, the two exits the repair names',
    plant: slide(100, 24, 'O nó cresceu e o rótulo subiu: há ar dos dois lados.'),
    slide: 2,
  }),
  ...approvedClean('node-crowd'),
]);
