// The proof of the diagram-collision ruler (#286): in a hand-placed diagram, two boxes
// on each other, a wire end that touches nothing, a wire across a box and a wire through
// a line of text are each a failure that names the slide and what collided.
//
// The cases of #315 are the holes the review of #271 found in it, each one a diagram drawn
// again on slide 6's 1152 × 360 host: a wire across a node that holds a .tag, a wire over the
// name of a zone written inside it, a wire end hanging in the empty middle of a zone, a path
// of two parts whose inner ends hang in the open, and a dashed ring that a label crosses. The
// quiet cases are what the same ruler used to accuse and must not: a wire onto the slanted
// edge of a decision, a node in the empty corner of its bounding box, a label clear of the ring.
//
// The cases of #313 (C-036) are the size of text inside an svg that does not draw at the scale
// of the slide: a label of 10 units in a viewBox that magnifies three times is 30 px tall on the
// screen, and a wire through it is a wire through text; a label of 60 units in a viewBox that
// shrinks to half is 30 px too, and a wire under its baseline is not.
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
// A wire from «Origem» to «Destino» along y = 180, and an svg that holds one label and draws at
// the scale of its viewBox: the label's ink is what the wire does or does not run through.
const SCALED = (viewBox, size, x, y, text) => [
  '<svg class="wires" aria-hidden="true"><path class="arrowhead" d="M240 180 H912"></path></svg>',
  '<div class="node" style="left:0;top:140px;width:240px;height:80px">Origem</div>',
  '<div class="node" style="left:912px;top:140px;width:240px;height:80px">Destino</div>',
  `<svg viewBox="${viewBox}" style="position:absolute;left:300px;top:100px;width:384px;height:120px"><text x="${x}" y="${y}" font-size="${size}" fill="currentColor">${text}</text></svg>`,
].join('\n');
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

// The dashed ring behind a hub, as example 21 draws it: a circle in an <svg> of its own,
// not in .wires, 120 px around the middle of the host.
const RING = '<svg aria-hidden="true" width="1152" height="360" viewBox="0 0 1152 360" fill="none" style="position:absolute;left:0;top:0">'
  + '<circle cx="576" cy="180" r="120" stroke-width="1.5" stroke-dasharray="3 6" style="stroke:var(--rule-strong)"></circle></svg>';

// Draws slide 6's host again from `inner`: the same 1152 × 360 host, with nothing of the
// smoke deck's diagram left in it, for a defect that needs a clear floor (a zone with its
// name in it, a path of two parts, a ring). The smoke's own diagram stays the clean run.
function redraw(source, inner) {
  const host = /(<div class="diagram" style="width:1152px;height:360px">)[\s\S]*?(<\/div>\n<\/div>\n<aside class="notes">)/;
  let seen = 0;
  const at = source.replace(/<section class="slide"[^>]*data-head="Diagrama"[^>]*>[\s\S]*?<\/section>/, (slide) => {
    seen += 1;
    return slide.replace(host, (_, open, close) => `${open}\n${inner}\n${close}`);
  });
  if (!seen || at === source) throw new Error(`slide 6 no longer holds a 1152 × 360 .diagram host: re-anchor redraw() in ${RULER}.proof.cjs`);
  return at;
}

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
  ...rulerCase({
    ruler: RULER,
    output: 'failures',
    defect: 'slide 6 runs a wire through the middle of a node that holds a .tag: a node with a painted child is still a node, never a zone (#315)',
    plant: (source) => redraw(source, [
      '<svg class="wires" aria-hidden="true"><path class="arrowhead" d="M240 172 H912"></path></svg>',
      '<div class="node" style="left:0;top:136px;width:240px;height:88px">Pedido lido</div>',
      '<div class="node" style="left:456px;top:136px;width:240px;height:88px">Decide a forma<span class="tag" style="align-self:flex-start;margin-top:6px">novo</span></div>',
      '<div class="node" style="left:912px;top:136px;width:240px;height:88px">Constrói</div>',
    ].join('\n')),
    expect: { slide: 6, measure: /^wire runs \d+ px inside the box$/ },
  }),
  ...rulerCase({
    ruler: RULER,
    output: 'failures',
    defect: 'slide 6 runs a wire over the name of a zone, written inside the zone as KIT.md § Zona teaches (#315)',
    plant: (source) => redraw(source, [
      '<svg class="wires" aria-hidden="true"><path class="arrowhead" d="M240 23 H800 V30"></path></svg>',
      '<div class="node" style="left:0;top:0;width:240px;height:60px">Pedido lido</div>',
      '<div class="zone" style="left:500px;top:0;width:652px;height:360px"><span class="label-caps" style="position:absolute;left:20px;top:15px;line-height:16px">Zona de leitura</span></div>',
      '<div class="node" style="left:700px;top:30px;width:200px;height:70px">Lê</div>',
      '<div class="node" style="left:920px;top:260px;width:200px;height:70px">Escreve</div>',
    ].join('\n')),
    expect: { slide: 6, measure: /^wire runs \d+ px through the text$/ },
  }),
  ...rulerCase({
    ruler: RULER,
    output: 'failures',
    defect: 'slide 6 ends a wire in the empty middle of a zone, 80 px from the nearest node (#315)',
    plant: (source) => redraw(source, [
      '<svg class="wires" aria-hidden="true"><path class="arrowhead" d="M240 180 H800"></path></svg>',
      '<div class="node" style="left:0;top:136px;width:240px;height:88px">Pedido lido</div>',
      '<div class="zone" style="left:500px;top:0;width:652px;height:360px"></div>',
      '<div class="node" style="left:540px;top:30px;width:200px;height:70px">Lê</div>',
      '<div class="node" style="left:920px;top:260px;width:200px;height:70px">Escreve</div>',
    ].join('\n')),
    expect: { slide: 6, measure: /^wire end touches nothing: the nearest box is \d+ px away$/ },
  }),
  ...rulerCase({
    ruler: RULER,
    output: 'failures',
    defect: 'slide 6 draws one <path> of two parts, M…H420 M…H912, whose inner ends hang 280 px apart in the open (#315)',
    plant: (source) => redraw(source, [
      '<svg class="wires" aria-hidden="true"><path class="arrowhead" d="M240 180 H420 M700 180 H912"></path></svg>',
      '<div class="node" style="left:0;top:136px;width:240px;height:88px">Pedido lido</div>',
      '<div class="node" style="left:912px;top:136px;width:240px;height:88px">Constrói</div>',
    ].join('\n')),
    expect: { slide: 6, measure: /^wire (start|end) touches nothing: the nearest box is \d+ px away$/ },
  }),
  ...rulerCase({
    ruler: RULER,
    output: 'failures',
    defect: 'slide 6 sets a label across the dashed ring of a hub, a circle in an <svg> that is not .wires (#315)',
    plant: (source) => redraw(source, [RING, '<div class="node is-accent" style="left:516px;top:150px;width:120px;height:60px">Centro</div>',
      '<div class="placed" style="left:640px;top:70px;width:200px"><span class="t-24" style="display:block">Modelos</span><span class="meta" style="display:block;margin-top:3px">21 peças</span></div>'].join('\n')),
    expect: { slide: 6, measure: /^wire runs \d+ px through the text$/ },
  }),
  ...quietCase({
    defect: 'slide 6 sets the same label outside the ring of the hub, 60 px to the right, as example 21 now does',
    plant: (source) => redraw(source, [RING, '<div class="node is-accent" style="left:516px;top:150px;width:120px;height:60px">Centro</div>',
      '<div class="placed" style="left:700px;top:70px;width:200px"><span class="t-24" style="display:block">Modelos</span><span class="meta" style="display:block;margin-top:3px">21 peças</span></div>'].join('\n')),
  }),
  ...quietCase({
    defect: 'slide 6 draws an arrow onto the slanted edge of a decision, and a node in the empty corner of its bounding box',
    plant: (source) => redraw(source, [
      '<svg class="wires" aria-hidden="true"><path class="arrowhead" d="M240 140 H506"></path><path class="arrowhead" d="M716 180 H912"></path></svg>',
      '<div class="node" style="left:0;top:96px;width:240px;height:88px">Pedido lido</div>',
      '<div class="node decision" style="left:436px;top:100px;width:280px;height:160px">Há conflito?</div>',
      '<div class="node" style="left:912px;top:136px;width:240px;height:88px">Constrói</div>',
      '<div class="node" style="left:660px;top:60px;width:200px;height:60px">Anota</div>',
    ].join('\n')),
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
  ...rulerCase({
    ruler: RULER,
    output: 'failures',
    defect: 'slide 6 runs a wire 6 px under the middle of a label of 10 units in a viewBox that magnifies three times: 30 px of text on the screen (#313)',
    plant: (source) => redraw(source, SCALED('0 0 128 40', 10, 4, 28, 'Planted label')),
    expect: { slide: 6, measure: /^wire runs \d+ px through the text$/ },
  }),
  ...quietCase({
    defect: 'slide 6 runs a wire 12 px under the middle of a label of 60 units in a viewBox that shrinks to half: 30 px on the screen, ink apart from the wire (#313)',
    plant: (source) => redraw(source, SCALED('0 0 768 240', 60, 20, 157, 'Reduced label')),
  }),
];
conclude(RULER, failures);
