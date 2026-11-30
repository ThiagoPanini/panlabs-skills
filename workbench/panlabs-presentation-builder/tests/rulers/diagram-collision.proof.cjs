// The proof of the diagram-collision ruler (#286): in a hand-placed diagram, two boxes
// on each other, a wire end that touches nothing, a wire across a box and a wire through
// a line of text are each a failure that names the slide and what collided.
//
// Every plant goes into the smoke deck's own diagram, slide 6: a host of 1152 × 360 with
// four nodes, two labels, a zone around the node «Constrói» and four wires. The smoke deck
// is the clean run, so that zone, with two wires crossing its edge, is already proof that a
// zone holding a box exempts the wires that cross it.
//
// One plant per failure, each in its own copy. Then one render carries the near misses the
// ruler must leave to the self-review: a zone holding two nodes with three wires crossing
// its edge, a wire end 16 px from a node (the arrows between the zones of the kit-examples deck's
// slide 41 stop at 16 px), a label resting on a node's border from outside, a node whose
// text touches its own border, and a label that ends 6 px short of a wire.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { rulerCase, conclude, renderCheck, entriesOf, SKILL, SMOKE } = require('../proof_driver.cjs');

const RULER = 'diagram-collision';
const LAST_WIRE = '<path class="arrowhead is-accent dashed" d="M656 300 H972 V136"></path>';
const LAST_BOX = '<div class="zone" style="left:780px;top:20px;width:372px;height:140px"></div>';
const BUILT = 'style="left:792px;top:46px;width:360px;height:88px">Constrói';

// Puts `addition` right after `anchor`, which must occur exactly once: a plant that finds
// no anchor would leave the deck clean and prove nothing.
function after(source, anchor, addition) {
  const parts = source.split(anchor);
  if (parts.length !== 2) throw new Error(`the smoke deck holds ${parts.length - 1} copies of ${anchor}, not one: re-anchor ${RULER}.proof.cjs on slide 6 as it now is`);
  return parts.join(anchor + addition);
}
const wire = (source, d, cls = 'to') => after(source, LAST_WIRE, `\n<path class="${cls}" d="${d}"></path>`);
const box = (source, html) => after(source, LAST_BOX, `\n${html}`);

// A planted deck the ruler must list nothing on: what is near a collision stays with the
// eye, never with the check.
function quietCase({ defect, plant }) {
  const failures = [];
  const real = fs.readFileSync(SMOKE, 'utf8');
  console.log(`   planting near misses: ${defect}`);
  const planted = plant(real);
  const dir = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), `${RULER}-proof-`));
  const run = planted === real ? null : renderCheck(SKILL, path.join(dir, 'near'), planted);
  const noise = run ? [...entriesOf(run.result, 'failures'), ...entriesOf(run.result, 'hints')].filter((e) => e.ruler === RULER) : [];
  const ok = Boolean(run && run.result) && !noise.length;
  console.log(ok ? `   ✓ quiet: ${RULER} lists nothing on the near misses`
    : `   ✗ quiet: ${RULER} lists nothing on the near misses\n     → ${!run ? `make the plant in ${RULER}.proof.cjs change the source it returns`
      : !run.result ? `make check.cjs finish on the near misses: ${run.out.trim().split('\n').slice(-1)[0]}`
        : `recalibrate rulers/${RULER}.cjs: it accuses a near miss (${noise.slice(0, 2).map((e) => `slide ${e.slide} ${e.place} ${e.measure}`).join('; ')})`}`);
  if (!ok) failures.push('quiet');
  return failures;
}

const failures = [
  ...rulerCase({
    ruler: RULER,
    output: 'failures',
    defect: 'slide 6 places a node that overlaps «Uma pergunta só» by 84 × 30 px',
    plant: (source) => box(source, '<div class="node" style="left:180px;top:200px;width:200px;height:80px">Planted node</div>'),
    expect: { slide: 6, measure: /^boxes overlap by \d+×\d+ px$/ },
  }),
  ...rulerCase({
    ruler: RULER,
    output: 'failures',
    defect: 'slide 6 draws a wire from «Pedido lido» that stops 166 px below it, short of every box',
    plant: (source) => wire(source, 'M120 134 V300'),
    expect: { slide: 6, measure: /^wire end touches nothing: the nearest box is \d+ px away$/ },
  }),
  ...rulerCase({
    ruler: RULER,
    output: 'failures',
    defect: 'slide 6 draws a wire from «Pedido lido» to «Constrói» straight through the decision node',
    plant: (source) => wire(source, 'M240 110 H792'),
    expect: { slide: 6, measure: /^wire runs \d+ px inside the box$/ },
  }),
  ...rulerCase({
    ruler: RULER,
    output: 'failures',
    defect: 'slide 6 sets a label on the wire into «Constrói»',
    plant: (source) => box(source, '<div class="label" style="left:700px;top:80px">planted</div>'),
    expect: { slide: 6, measure: /^wire runs \d+ px through the text$/ },
  }),
  ...quietCase({
    defect: 'slide 6 gains a zone around two nodes, a wire end 16 px from a node, two labels and a text on a border',
    plant: (source) => {
      let s = box(source, [
        '<div class="zone" style="left:284px;top:0;width:384px;height:358px"></div>',
        '<div class="label" style="left:20px;top:134px;line-height:16px">encostado</div>',
        '<div class="label" style="left:400px;top:200px;width:70px;text-align:right">seis</div>',
      ].join('\n'));
      s = wire(s, 'M296 300 H120 V150');
      return after(s, BUILT, '').replace(BUILT, BUILT.replace('height:88px', 'height:88px;padding:0'));
    },
  }),
];
conclude(RULER, failures);
