// The proof of the text-overlap ruler (#286, #313): two lines of text laid one over the
// other are a failure that names the slide and both lines, and what only comes close is not.
//
// THE FIRST CASE (#286): two lines on slide 7 set 8 px apart, so their ink overlaps by about
// two thirds of a line -- the four assertions of every ruler proof.
//
// THE CROWD (#313, C-017, C-018 and C-036): one deck carries a plant per slide, rendered
// once. Overlap the eye sees and a third-of-a-line threshold let through: two 32 px lines
// 20 px apart (the former near miss of this proof, glyphs cut by glyphs), 16 px apart, and
// two paragraphs pulled together by a negative margin. Lines that were exempt for sharing
// an element: one paragraph whose line-height is smaller than its letters, and a label
// inside a big number pulled over it. And an svg that does not draw at the scale of the
// slide: two labels laid over each other in a viewBox that magnifies three times, and the
// same two in one that shrinks to half (the measure must not go quiet with the scale, nor
// accuse more than it sees). After them, slides that must stay quiet, so no threshold
// tightens past what the kit itself sets: two lines at the kit's own 0.875 line-height, a
// big number and a cover title that wrap onto a second line (0.86 and 0.9), two words
// that overlap by 2 px, and labels apart in a shrunk and in a magnified svg whose line
// boxes touch while their ink does not.
//
// Text the stylesheet writes (#314) is text too, and the crowd carries it: a ::before number
// of 64 px set over a line and a ::after label set over one are accused like two lines of the
// page, and a ::before that sits inline in front of its own line, which is not on top of it,
// stays quiet.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { rulerCase, conclude, plantInSlide, changeSlide, reporter, renderCheck, entriesOf, gist, SKILL, SMOKE } = require('../proof_driver.cjs');

const RULER = 'text-overlap';
const pseudo = (which, top, text, size) => `<style>.pl-${which}::${which}{content:"${text}";position:absolute;left:64px;top:${top}px;font-size:${size}px;line-height:1;white-space:nowrap}</style><div class="pl-${which}"></div>`;
const line = (top, text) => `<div class="planted" style="position:absolute;left:64px;top:${top}px;font-size:32px;line-height:40px">${text}</div>`;

// One slide of the crowd deck: slide n of the smoke deck with its body replaced by `html`
// (its opening tag, so its ground, stays), or, past the last one, a slide added at the end.
function crowdSlide(source, n, html) {
  const body = `\n${html}\n<aside class="notes">Fala de teste.</aside>\n</section>`;
  const count = (source.match(/<section class="slide/g) || []).length;
  if (n > count) return `${source}\n<section class="slide" data-head="Planta ${n}">${body}\n`;
  return changeSlide(source, n, (slide) => slide.replace(/(<section[^>]*>)[\s\S]*<\/section>$/, (_, open) => `${open}${body}`));
}

const svgText = (viewBox, size, gap, x = 20) => `<svg viewBox="${viewBox}" style="width:1152px;height:300px"><text x="${x}" y="${size * 3}" font-size="${size}" fill="currentColor">Planted upper label</text><text x="${x}" y="${size * 3 + gap}" font-size="${size}" fill="currentColor">Planted lower label</text></svg>`;
const WORDS = '<div class="planted" style="position:absolute;left:64px;top:140px;display:flex;font-size:32px;line-height:40px"><span>Planted</span><span style="margin-left:-2px">touching</span></div>';

// One plant per slide, in slide order. `measure` is what the entry must say; a plant with
// `quiet` must draw no entry from the ruler at all.
const MEASURE = /^overlap \d+×\d+ px, \d+% of the smaller line$/;
const CROWD = [
  { slide: 2, defect: 'two 32 px lines 20 px apart, the near miss this proof used to keep quiet: glyphs cut glyphs',
    html: line(140, 'Planted upper line') + line(160, 'Planted lower line'), measure: MEASURE },
  { slide: 3, defect: 'two 32 px lines 16 px apart (32% of the line, under the old third)',
    html: line(140, 'Planted upper line') + line(156, 'Planted lower line'), measure: MEASURE },
  { slide: 4, defect: 'two p-17 paragraphs pulled 14 px together by a negative margin',
    html: '<h2 class="title">Planted heading.</h2><div class="body"><p class="p-17">First planted paragraph, one line of running text.</p><p class="p-17" style="margin-top:-14px">Second planted paragraph, pulled up by a negative margin.</p></div>',
    measure: MEASURE },
  { slide: 5, defect: 'one paragraph of three lines whose line-height (0.55) is smaller than its letters',
    html: '<h2 class="title">Planted heading.</h2><div class="body"><p class="p-22" style="width:420px;line-height:0.55">A planted paragraph of three lines with its line-height written by hand, smaller than the height of the letters.</p></div>',
    measure: MEASURE },
  { slide: 6, defect: 'a label inside a big number, pulled 100 px up over the figure',
    html: '<h2 class="title">Planted heading.</h2><div class="body center"><div class="t-num-xl">208<div class="label-caps" style="margin-top:-100px">units a day</div></div></div>',
    measure: MEASURE },
  { slide: 7, defect: 'two svg labels of 10 units 4 apart, in a viewBox that magnifies three times',
    html: `<h2 class="title">Planted heading.</h2><div class="body center">${svgText('0 0 384 100', 10, 4, 6.67)}</div>`, measure: MEASURE },
  { slide: 8, defect: 'two svg labels of 60 units 20 apart, in a viewBox that shrinks to half',
    html: `<h2 class="title">Planted heading.</h2><div class="body center">${svgText('0 0 2304 600', 60, 20, 40)}</div>`, measure: MEASURE },
  { slide: 9, quiet: true, defect: 'two 32 px lines 28 px apart, the 0.875 line-height the kit itself sets: the ink is apart',
    html: line(140, 'Planted upper line') + line(168, 'Planted lower line') },
  { slide: 10, quiet: true, defect: 'a big number that wraps onto a second line, at the kit line-height of 0.9',
    html: '<h2 class="title">Planted heading.</h2><div class="body center"><div class="t-num-xl" style="font-size:96px">12<br>34</div></div>' },
  { slide: 11, quiet: true, defect: 'two words that overlap by 2 px',
    html: WORDS },
  { slide: 12, quiet: true, defect: 'two svg labels of 60 units 60 apart, in a viewBox that shrinks to half: their line boxes touch, their ink is apart',
    html: `<h2 class="title">Planted heading.</h2><div class="body center">${svgText('0 0 2304 600', 60, 60, 40)}</div>` },
  { slide: 13, quiet: true, defect: 'two svg labels of 10 units 12 apart, in a viewBox that magnifies three times: 36 px of the screen',
    html: `<h2 class="title">Planted heading.</h2><div class="body center">${svgText('0 0 384 100', 10, 12, 6.67)}</div>` },
  { slide: 14, quiet: true, defect: 'a cover title that wraps onto a second line, at the kit line-height of 0.86',
    html: '<div class="body bare center"><h1 class="t-cover">Planted two<br>line cover</h1></div>' },
  { slide: 15, defect: 'a ::before number of 64 px set over a line of 32 px: the number is generated text, no text node',
    html: pseudo('before', 150, '01', 64) + line(170, 'Text under the generated number'), measure: MEASURE },
  { slide: 16, defect: 'a ::after label set over a line of 32 px',
    html: pseudo('after', 170, 'Generated label over it', 32) + line(172, 'Text under the generated label'), measure: MEASURE },
  { slide: 17, quiet: true, defect: 'a ::before number inline in front of its own line: generated text that sits beside the text, not on it',
    html: '<style>.pl-lead::before{content:"01 ";font-weight:600}</style><div class="planted pl-lead" style="position:absolute;left:64px;top:100px;font-size:32px;line-height:40px">Text after the generated number</div>' },
];

// All the plants in one deck, rendered once; each slide is held to its own plant.
function crowdCase() {
  const { failures, check } = reporter();
  const dir = fs.mkdtempSync(path.join(process.env.OUTPUT_DIR || os.tmpdir(), `${RULER}-crowd-`));
  let source = fs.readFileSync(SMOKE, 'utf8');
  for (const plant of CROWD) source = crowdSlide(source, plant.slide, plant.html);
  console.log(`   planting ${CROWD.filter((p) => !p.quiet).length} defects and ${CROWD.filter((p) => p.quiet).length} cases that stay quiet, on slides ${CROWD[0].slide} to ${CROWD[CROWD.length - 1].slide}`);
  const run = renderCheck(SKILL, dir, source);
  if (!check(Boolean(run.result), 'rendered: the crowd deck is assembled and checked', `make check.cjs finish and write photos/check.json: ${gist(run.out)}`)) return failures;
  const mine = entriesOf(run.result, 'failures').filter((e) => e.ruler === RULER);
  for (const plant of CROWD) {
    const here = mine.filter((e) => e.slide === plant.slide);
    if (plant.quiet) {
      check(!here.length, `quiet, slide ${plant.slide}: ${plant.defect}`,
        `recalibrate rulers/${RULER}.cjs: it accused ${here.slice(0, 2).map((e) => `${e.place} ${e.measure}`).join('; ')}, ink the kit itself sets apart`);
    } else {
      check(here.some((e) => plant.measure.test(String(e.measure))), `accused, slide ${plant.slide}: ${plant.defect}`,
        `make rulers/${RULER}.cjs fail this slide with a measure matching ${plant.measure}: measure the ink of every line, wherever it sits (it said: ${JSON.stringify(here.slice(0, 2).map((e) => e.measure))})`);
    }
  }
  check(run.code === 1, `the check exits ${run.code} (expected 1: the plants are failures)`, `make check.cjs exit 1 when ${RULER} fails a slide`);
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
  ...crowdCase(),
];
conclude(RULER, failures);
