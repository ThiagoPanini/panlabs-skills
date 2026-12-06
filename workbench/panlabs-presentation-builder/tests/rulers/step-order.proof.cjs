// The proof of the step-order ruler (#330): a connection that comes in before the node it
// reaches is a hint that names the slide, the connection and both steps.
//
// Two plants, the two connections the kit draws, on the smoke deck's two slides with a
// diagram: slide 5's flow loses the data-step of its two arrows, so each one is on the slide
// at beat zero while the node it reaches waits (the slip the kit's example never makes, and
// the one a session makes the most); slide 6's wire into "Constrói" takes step 1 while the
// node takes step 2, the arrow that points at nothing in the step between (the hypothesis of
// C-062, planted). The deck itself is clean: its arrows take their node's step.
const { rulerCase, changeSlide, conclude } = require('../proof_driver.cjs');

const failures = [
  ...rulerCase({
    ruler: 'step-order',
    output: 'hints',
    defect: "slide 5's arrows carry no step, while the nodes they reach come in at steps 1 and 2",
    plant: (source) => changeSlide(source, 5, (slide) => slide.replace(/<i class="arrow" data-step="\d" data-step-in="focus"><\/i>/g, '<i class="arrow"></i>')),
    expect: { slide: 5, measure: /^the arrow comes in at beat zero, before «Decidir», the node it reaches, at step 1/ },
  }),
  ...rulerCase({
    ruler: 'step-order',
    output: 'hints',
    defect: 'slide 6 brings the wire into "Constrói" in at step 1 and the node itself at step 2',
    plant: (source) => changeSlide(source, 6, (slide) => slide
      .replace('<path class="arrowhead" d="M616 90 H792"></path>', '<path class="arrowhead" data-step="1" d="M616 90 H792"></path>')
      .replace('<div class="node" style="left:792px;top:46px;width:360px;height:88px">Constrói</div>',
        '<div class="node" data-step="2" style="left:792px;top:46px;width:360px;height:88px">Constrói</div>')),
    expect: { slide: 6, measure: /^the wire comes in at step 1, before «Constrói», the node it reaches, at step 2/ },
    clean: false,
  }),
];
conclude('step-order', failures);
