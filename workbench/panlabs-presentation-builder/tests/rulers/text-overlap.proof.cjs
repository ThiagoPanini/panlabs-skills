// The proof of the text-overlap ruler (#286): two lines of text laid one over the other
// are a failure that names the slide and both lines, and a near miss is not.
//
// One plant accuses: two lines on slide 7 set 8 px apart, so their ink overlaps by about
// two thirds of a line. One render carries the near misses, each on its own slide so a
// wrong accusation names which one: on slide 7 two lines 20 px apart (the ink overlaps by
// about a sixth of a line), on slide 8 two words that overlap by 2 px. Neither crosses the
// threshold, and the ruler must stay silent on both.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { rulerCase, conclude, plantInSlide, renderCheck, entriesOf, SKILL, SMOKE } = require('../proof_driver.cjs');

const RULER = 'text-overlap';
const line = (top, text) => `<div class="planted" style="position:absolute;left:64px;top:${top}px;font-size:32px;line-height:40px">${text}</div>`;

// A planted deck the ruler must list nothing on: what is near the threshold stays with
// the eye, never with the check.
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
    defect: 'slide 7 sets two lines 8 px apart, one over the other',
    plant: (source) => plantInSlide(source, 7, line(140, 'Planted upper line') + line(148, 'Planted lower line')),
    expect: { slide: 7, measure: /^overlap \d+×\d+ px, (6[0-9]|7[0-9])% of the smaller line$/ },
  }),
  ...quietCase({
    defect: 'slide 7 sets two lines 20 px apart; slide 8 sets two words 2 px into each other',
    plant: (source) => plantInSlide(plantInSlide(source, 7, line(140, 'Planted upper line') + line(160, 'Planted lower line')), 8,
      '<div class="planted" style="position:absolute;left:64px;top:140px;display:flex;font-size:32px;line-height:40px"><span>Planted</span><span style="margin-left:-2px">touching</span></div>'),
  }),
];
conclude(RULER, failures);
