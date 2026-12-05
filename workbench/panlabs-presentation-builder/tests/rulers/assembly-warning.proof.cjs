// The proof of the assembly-warning ruler (#329): a warning box the assembler left on a
// slide is a failure, placed on that slide, with the box's own words as the measure.
//
// Two plants, the two kinds of box the assembler draws: an icon the Lucide set does not
// have on slide 2, and a chart declaration it cannot draw (an unknown form) on slide 4.
const { rulerCase, conclude, plantInSlide } = require('../proof_driver.cjs');

const failures = [
  ...rulerCase({
    ruler: 'assembly-warning',
    output: 'failures',
    defect: 'slide 2 asks for an icon the Lucide set does not have',
    plant: (source) => plantInSlide(source, 2, '<i data-icon="rocket-launch" data-size="40"></i>'),
    expect: { slide: 2, measure: /ícone desconhecido: rocket-launch/ },
  }),
  ...rulerCase({
    ruler: 'assembly-warning',
    output: 'failures',
    defect: 'slide 4 declares a chart in a form that does not exist',
    plant: (source) => plantInSlide(source, 4, '<figure class="chart"><script type="application/json">{ "form": "pizza", "width": 520, "height": 300, "data": [["Um", 12], ["Dois", 48]] }</script></figure>'),
    expect: { slide: 4, measure: /gráfico não desenhado · pizza/ },
    clean: false,
  }),
];
conclude('assembly-warning', failures);
