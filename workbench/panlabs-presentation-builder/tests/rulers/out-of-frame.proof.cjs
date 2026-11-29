// The proof of the out-of-frame ruler (#285): what passes the 1280 x 720 frame, what a
// box cuts, and SVG text whose ink leaves its svg are failures that name the slide and
// the piece.
//
// Three plants, one per measure: a box on slide 2 that runs past the frame's right edge,
// a box on slide 3 one line tall holding three, and an SVG text on slide 4 set below its
// own svg. And one case that must stay clean, the reason the text is measured on the
// ink: a 72 px figure at the top of an svg on slide 6, its line box above the svg and
// every glyph inside.
const path = require('path');
const fs = require('fs');
const os = require('os');
const { rulerCase, conclude, plantInSlide, renderCheck, entriesOf, SKILL, SMOKE } = require('../proof_driver.cjs');

// The case that must not accuse: planted, checked, and nothing from the ruler on its
// slide, with the check exiting 0.
function quietCase({ ruler, defect, plant, slide }) {
  const dir = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), `${ruler}-quiet-`));
  const failures = [];
  const check = (ok, message, repair) => {
    console.log(ok ? `   ✓ ${message}` : `   ✗ ${message}\n     → ${repair}`);
    if (!ok) failures.push(message);
    return ok;
  };
  const real = fs.readFileSync(SMOKE, 'utf8');
  console.log(`   planting, to stay quiet: ${defect}`);
  const planted = plant(real);
  if (check(planted !== real, 'planted: the source carries the case', `make the plant in ${ruler}.proof.cjs change the source it returns`)) {
    const run = renderCheck(SKILL, path.join(dir, 'planted'), planted);
    const noise = [...entriesOf(run.result, 'failures'), ...entriesOf(run.result, 'hints')].filter((e) => e.ruler === ruler && e.slide === slide);
    check(run.result && !noise.length && run.code === 0,
      `quiet: ${ruler} lists nothing on slide ${slide}, and the check exits ${run.code}`,
      run.result
        ? `measure rulers/${ruler}.cjs on the ink, not the line box: it accused ${noise.slice(0, 2).map((e) => `${e.place} ${e.measure}`).join('; ')}`
        : `make check.cjs finish and write photos/check.json: ${String(run.out).trim().split('\n').slice(-3).join(' | ')}`);
  }
  return failures;
}

const failures = [
  ...rulerCase({
    ruler: 'out-of-frame',
    output: 'failures',
    defect: "a box on slide 2 runs past the frame's right edge",
    plant: (source) => plantInSlide(source, 2, '<div style="position:absolute; left:1200px; top:300px; width:160px; height:40px; background:currentColor"></div>'),
    expect: { slide: 2, measure: /\d+(\.\d)? px past the 1280 x 720 frame/ },
  }),
  ...rulerCase({
    ruler: 'out-of-frame',
    output: 'failures',
    defect: 'a box on slide 3 one line tall holds three',
    plant: (source) => plantInSlide(source, 3, '<div style="width:300px; height:24px; overflow:hidden"><p class="p-17">primeira linha<br>segunda linha<br>terceira linha</p></div>'),
    expect: { slide: 3, measure: /cuts its content: \d+x\d+ in a box of 300x24/ },
  }),
  ...rulerCase({
    ruler: 'out-of-frame',
    output: 'failures',
    defect: 'an SVG text on slide 4 is set below its own svg',
    plant: (source) => plantInSlide(source, 4, '<svg width="300" height="60" viewBox="0 0 300 60"><text x="0" y="110" font-size="20" fill="currentColor">vazou do svg</text></svg>'),
    expect: { slide: 4, measure: /ink \d+(\.\d)? px past its svg/ },
  }),
  ...quietCase({
    ruler: 'out-of-frame',
    defect: 'a 72 px figure at the top of an svg on slide 6, its line box above the svg and its ink inside',
    plant: (source) => plantInSlide(source, 6, '<svg width="400" height="120" viewBox="0 0 400 120"><text x="4" y="56" font-size="72" font-weight="600" fill="currentColor">125k</text></svg>'),
    slide: 6,
  }),
];
conclude('out-of-frame', failures);
